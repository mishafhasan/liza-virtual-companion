import { useState, useRef, useCallback, useEffect } from 'react';
import type { RemoteAudioTrack, RemoteVideoTrack, Room } from 'livekit-client';
import { createAvatarAudio, type AvatarCommand } from '@/services/ai/liveAvatarAudio';
import { isLiveAvatarSelection, startLiveAvatar, stopLiveAvatar, type AvatarConnection } from '@/services/ai/liveAvatarService';
import { preferAvatarTlsRelay } from '@/services/ai/liveAvatarTransport';

type SessionState = 'idle' | 'connecting' | 'connected' | 'error' | 'closed';

interface UseHeyGenSessionProps {
  apiKey: string;
  avatarId: string;
  onError: (error: Error, unheardAudio: string[]) => void;
}

export interface AvatarTracks {
  audio: RemoteAudioTrack;
  video: RemoteVideoTrack;
}

interface AvatarSession {
  apiKey: string;
  remote?: AvatarConnection;
  room?: Room;
  socket?: WebSocket;
  tracks: Partial<AvatarTracks>;
  audio: ReturnType<typeof createAvatarAudio>;
  send: (event: AvatarCommand) => boolean;
  roomConnected: boolean;
  connected: boolean;
  listening: boolean;
  playing: boolean;
  unheardAudio: string[];
  playbackTimeout?: number;
  timeout?: number;
  heartbeat?: number;
}

function setRemoteListening(avatar: AvatarSession, value: boolean) {
  if (avatar.listening === value) return;
  if (avatar.send({ type: value ? 'agent.start_listening' : 'agent.stop_listening' })) {
    avatar.listening = value;
  }
}

export function useHeyGenSession({ apiKey, avatarId, onError }: UseHeyGenSessionProps) {
  const [sessionState, setSessionState] = useState<SessionState>('idle');
  const [isAvatarSpeaking, setIsAvatarSpeaking] = useState(false);
  const [avatarTracks, setAvatarTracks] = useState<AvatarTracks | null>(null);
  const active = useRef<AvatarSession | null>(null);
  const listening = useRef(false);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const stopSession = useCallback((state: SessionState = 'closed') => {
    const avatar = active.current;
    active.current = null;
    setSessionState(state);
    setIsAvatarSpeaking(false);
    setAvatarTracks(null);
    if (!avatar) return;
    window.clearTimeout(avatar.timeout);
    window.clearTimeout(avatar.playbackTimeout);
    window.clearInterval(avatar.heartbeat);
    avatar.socket?.close();
    if (avatar.tracks.audio) avatar.tracks.audio.mediaStreamTrack.enabled = false;
    void avatar.room?.disconnect();
    if (avatar.remote) void stopLiveAvatar(avatar.remote, avatar.apiKey).catch(error => console.warn(error.message));
  }, []);

  const fail = useCallback((error: Error) => {
    const unheardAudio = active.current?.unheardAudio ?? [];
    stopSession('error');
    onErrorRef.current(error, unheardAudio);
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
      apiKey, send, audio: createAvatarAudio(send), tracks: {},
      roomConnected: false, connected: false, listening: false, playing: false, unheardAudio: [],
    };
    active.current = avatar;
    setSessionState('connecting');
    const isCurrent = () => avatar === active.current;
    const failed = (message: string) => {
      if (isCurrent()) fail(new Error(message));
    };
    // Leave time for LiveKit's alternate media connection attempt after the first join stalls.
    avatar.timeout = window.setTimeout(() => {
      if (!avatar.roomConnected) {
        failed('LiveAvatar did not join the media room.');
      } else if (!avatar.tracks.audio || !avatar.tracks.video) {
        failed('LiveAvatar connected but its audio and video tracks did not arrive.');
      } else if (!avatar.connected) {
        failed('The LiveAvatar control connection did not become ready.');
      } else {
        failed('LiveAvatar connected but no playable video frame arrived.');
      }
    }, 35_000);

    try {
      const { Room, RoomEvent, RemoteAudioTrack, RemoteVideoTrack, supportsAdaptiveStream } = await import('livekit-client');
      if (!isCurrent()) return;
      const remote = await startLiveAvatar(apiKey, avatarId.trim());
      if (!isCurrent()) {
        void stopLiveAvatar(remote, apiKey).catch(error => console.warn(error.message));
        return;
      }
      avatar.remote = remote;
      const showTracks = () => {
        const { audio, video } = avatar.tracks;
        if (avatar.roomConnected && audio && video) setAvatarTracks({ audio, video });
      };
      const joinMedia = async (preferTls: boolean) => {
        const room = new Room({
          adaptiveStream: supportsAdaptiveStream() && { pauseVideoInBackground: false },
          singlePeerConnection: preferTls,
        });
        avatar.room = room;
        const isCurrentRoom = () => isCurrent() && avatar.room === room;
        room.on(RoomEvent.TrackSubscribed, track => {
          if (!isCurrentRoom()) return;
          if (track instanceof RemoteAudioTrack) avatar.tracks.audio = track;
          if (track instanceof RemoteVideoTrack) avatar.tracks.video = track;
          showTracks();
        });
        room.on(RoomEvent.TrackUnsubscribed, track => {
          if (!isCurrentRoom()) return;
          const isAudio = track === avatar.tracks.audio;
          const isVideo = track === avatar.tracks.video;
          if (isAudio) delete avatar.tracks.audio;
          if (isVideo) delete avatar.tracks.video;
          if (avatar.roomConnected && (isAudio || isVideo)) failed('The LiveAvatar media stream ended.');
        });
        room.on(RoomEvent.Disconnected, () => {
          if (isCurrentRoom() && avatar.roomConnected) failed('The LiveAvatar media connection closed.');
        });
        const rtcConfig = preferTls ? preferAvatarTlsRelay(room) : undefined;
        try {
          await room.connect(remote.livekitUrl, remote.livekitToken, preferTls
            ? { rtcConfig, peerConnectionTimeout: 8_000, websocketTimeout: 8_000 }
            : undefined);
        } catch (error) {
          if (isCurrentRoom()) {
            avatar.room = undefined;
            avatar.tracks = {};
          }
          await room.disconnect();
          throw error;
        }
        if (!isCurrentRoom()) {
          void room.disconnect();
          return;
        }
        avatar.roomConnected = true;
        showTracks();
      };

      // Join media before opening control, as the provider does in its web SDK.
      try {
        await joinMedia(true);
      } catch {
        if (!isCurrent()) return;
        // Rejoin the same avatar session if the browser can't establish the preferred transport.
        await joinMedia(false);
      }
      if (!isCurrent()) return;
      const socket = new WebSocket(remote.websocketUrl);
      avatar.socket = socket;
      socket.onclose = () => failed('The LiveAvatar control connection closed.');
      socket.onerror = () => failed('The LiveAvatar control connection reported an error.');
      socket.onmessage = ({ data }) => {
        if (!isCurrent() || typeof data !== 'string') return;
        let message: { type: string; state?: string; source_event_id?: string | null };
        try { message = JSON.parse(data); } catch { return; }
        if (!message || typeof message.type !== 'string') return;
        switch (message.type) {
          case 'session.state_updated':
            if (message.state === 'connected' && !avatar.connected) {
              avatar.connected = true;
              setRemoteListening(avatar, listening.current);
              avatar.heartbeat = window.setInterval(() => send({ type: 'session.keep_alive' }), 60_000);
              updateReady(avatar);
            } else if (message.state === 'disconnected') {
              failed('LiveAvatar ended the video session.');
            }
            break;
          case 'agent.speak_started':
            if (avatar.audio.isCurrentPlayback(message.source_event_id)) setIsAvatarSpeaking(true);
            break;
          case 'agent.speak_ended':
          case 'agent.speak_interrupted':
            if (avatar.audio.isCurrentPlayback(message.source_event_id)) setIsAvatarSpeaking(false);
            break;
          case 'error':
            failed('LiveAvatar reported an error while streaming the avatar.');
            break;
        }
      };
    } catch (error) {
      if (isCurrent()) fail(error instanceof Error ? error : new Error('The video avatar could not connect.'));
    }
  }, [apiKey, avatarId, fail, updateReady]);

  const onVideoPlaying = useCallback(() => {
    const avatar = active.current;
    if (!avatar || avatar.playing) return;
    avatar.playing = true;
    avatar.unheardAudio = [];
    window.clearTimeout(avatar.playbackTimeout);
    updateReady(avatar);
  }, [updateReady]);
  const onVideoError = useCallback(() => {
    if (active.current) fail(new Error('Video playback is unavailable.'));
  }, [fail]);
  const appendAudio = useCallback((chunk: string) => {
    const avatar = active.current;
    if (!avatar?.tracks.audio || !avatar.tracks.video || !avatar.connected ||
      avatar.socket?.readyState !== WebSocket.OPEN) return false;
    setRemoteListening(avatar, false);
    if (!avatar.audio.append(chunk)) return false;
    if (!avatar.playing) {
      // The renderer can wait for speech before sending its first frame. Keep
      // the muted reply available for voice playback until video is playing.
      avatar.unheardAudio.push(chunk);
      avatar.playbackTimeout ??= window.setTimeout(() => {
        if (active.current === avatar) fail(new Error('LiveAvatar connected but no playable video frame arrived.'));
      }, 5_000);
    }
    return true;
  }, [fail]);
  const finishAudio = useCallback(() => active.current?.audio.finish(), []);
  const interrupt = useCallback(() => {
    const avatar = active.current;
    if (avatar) {
      avatar.audio.interrupt();
      avatar.unheardAudio = [];
      window.clearTimeout(avatar.playbackTimeout);
      avatar.playbackTimeout = undefined;
    }
    setIsAvatarSpeaking(false);
  }, []);
  const setListening = useCallback((value: boolean) => {
    listening.current = value;
    if (active.current) setRemoteListening(active.current, value);
  }, []);

  useEffect(() => () => stopSession(), [stopSession]);

  return { sessionState, isAvatarSpeaking, avatarTracks, startSession, stopSession, appendAudio, finishAudio,
    interrupt, setListening, onVideoPlaying, onVideoError };
}
