import { useState, useRef, useCallback, useEffect } from 'react';
import type { Room } from 'livekit-client';
import { createAvatarAudio, type AvatarCommand } from '@/services/ai/liveAvatarAudio';
import { isLiveAvatarSelection, startLiveAvatar, stopLiveAvatar, type AvatarConnection } from '@/services/ai/liveAvatarService';

type SessionState = 'idle' | 'connecting' | 'connected' | 'error' | 'closed';

interface UseHeyGenSessionProps {
  apiKey: string;
  avatarId: string;
  onError: (error: Error) => void;
}

interface AvatarSession {
  apiKey: string;
  remote?: AvatarConnection;
  room?: Room;
  socket?: WebSocket;
  stream: MediaStream;
  audio: ReturnType<typeof createAvatarAudio>;
  send: (event: AvatarCommand) => boolean;
  connected: boolean;
  playing: boolean;
  timeout?: number;
  heartbeat?: number;
}

export function useHeyGenSession({ apiKey, avatarId, onError }: UseHeyGenSessionProps) {
  const [sessionState, setSessionState] = useState<SessionState>('idle');
  const [isAvatarSpeaking, setIsAvatarSpeaking] = useState(false);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const active = useRef<AvatarSession | null>(null);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const stopSession = useCallback((state: SessionState = 'closed') => {
    const avatar = active.current;
    active.current = null;
    setSessionState(state);
    setIsAvatarSpeaking(false);
    setVideoStream(null);
    if (!avatar) return;
    window.clearTimeout(avatar.timeout);
    window.clearInterval(avatar.heartbeat);
    avatar.socket?.close();
    avatar.stream.getAudioTracks().forEach(track => { track.enabled = false; });
    void avatar.room?.disconnect();
    if (avatar.remote) void stopLiveAvatar(avatar.remote, avatar.apiKey).catch(error => console.warn(error.message));
  }, []);

  const fail = useCallback((error: Error) => {
    stopSession('error');
    onErrorRef.current(error);
  }, [stopSession]);

  const updateReady = useCallback((avatar: AvatarSession) => {
    if (avatar !== active.current || !avatar.connected || !avatar.playing) return;
    window.clearTimeout(avatar.timeout);
    setSessionState('connected');
  }, []);

  const startSession = useCallback(async () => {
    if (active.current || !apiKey.trim()) return;
    if (!isLiveAvatarSelection(avatarId.trim())) {
      fail(new Error('Enter a LiveAvatar ID or sandbox in Settings.'));
      return;
    }
    const send = (event: AvatarCommand) => {
      if (!avatar.connected || avatar.socket?.readyState !== WebSocket.OPEN) return false;
      avatar.socket.send(JSON.stringify(event));
      return true;
    };
    const avatar: AvatarSession = {
      apiKey, send, audio: createAvatarAudio(send), stream: new MediaStream(), connected: false, playing: false,
    };
    active.current = avatar;
    setSessionState('connecting');
    const isCurrent = () => avatar === active.current;
    const failed = () => {
      if (isCurrent()) fail(new Error('The video avatar lost its connection.'));
    };
    avatar.timeout = window.setTimeout(failed, 20_000);

    try {
      const { Room, RoomEvent, Track } = await import('livekit-client');
      if (!isCurrent()) return;
      const remote = await startLiveAvatar(apiKey, avatarId.trim());
      if (!isCurrent()) {
        void stopLiveAvatar(remote, apiKey).catch(error => console.warn(error.message));
        return;
      }
      avatar.remote = remote;
      const room = new Room();
      avatar.room = room;
      room.on(RoomEvent.TrackSubscribed, track => {
        if (!isCurrent() || (track.kind !== Track.Kind.Video && track.kind !== Track.Kind.Audio)) return;
        avatar.stream.addTrack(track.mediaStreamTrack);
        if (avatar.stream.getVideoTracks().length && avatar.stream.getAudioTracks().length) setVideoStream(avatar.stream);
      });
      room.on(RoomEvent.TrackUnsubscribed, failed);
      room.on(RoomEvent.Disconnected, failed);
      const socket = new WebSocket(remote.websocketUrl);
      avatar.socket = socket;
      socket.onclose = failed;
      socket.onerror = failed;
      socket.onmessage = ({ data }) => {
        if (!isCurrent() || typeof data !== 'string') return;
        let message: { type: string; state?: string };
        try { message = JSON.parse(data); } catch { return; }
        if (!message || typeof message.type !== 'string') return;
        switch (message.type) {
          case 'session.state_updated':
            if (message.state === 'connected' && !avatar.connected) {
              avatar.connected = true;
              avatar.heartbeat = window.setInterval(() => send({ type: 'session.keep_alive' }), 60_000);
              updateReady(avatar);
            } else if (message.state === 'disconnected') {
              failed();
            }
            break;
          case 'agent.speak_started':
            setIsAvatarSpeaking(true);
            break;
          case 'agent.speak_ended':
          case 'agent.speak_interrupted':
            setIsAvatarSpeaking(false);
            break;
          case 'error':
            failed();
            break;
        }
      };
      await room.connect(remote.livekitUrl, remote.livekitToken);
      if (!isCurrent()) void room.disconnect();
    } catch (error) {
      if (isCurrent()) fail(error instanceof Error ? error : new Error('The video avatar could not connect.'));
    }
  }, [apiKey, avatarId, fail, updateReady]);

  const onVideoPlaying = useCallback(() => {
    if (!active.current) return;
    active.current.playing = true;
    updateReady(active.current);
  }, [updateReady]);
  const onVideoError = useCallback(() => {
    if (active.current) fail(new Error('Video playback is unavailable.'));
  }, [fail]);
  const appendAudio = useCallback((chunk: string) => {
    const avatar = active.current;
    return !!avatar?.playing && avatar.audio.append(chunk);
  }, []);
  const finishAudio = useCallback(() => active.current?.audio.finish(), []);
  const interrupt = useCallback(() => {
    active.current?.audio.interrupt();
    setIsAvatarSpeaking(false);
  }, []);
  const setListening = useCallback((listening: boolean) => {
    active.current?.send({ type: listening ? 'agent.start_listening' : 'agent.stop_listening' });
  }, []);

  useEffect(() => () => stopSession(), [stopSession]);

  return { sessionState, isAvatarSpeaking, videoStream, startSession, stopSession, appendAudio, finishAudio,
    interrupt, setListening, onVideoPlaying, onVideoError };
}
