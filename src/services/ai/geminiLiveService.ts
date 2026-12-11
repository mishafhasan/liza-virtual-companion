import { ActivityHandling, GoogleGenAI, Modality, type LiveServerMessage, type Session } from '@google/genai';
import { getSupabaseClient } from '@/services/supabase/supabaseClient';
import { VOICE_MODEL } from './geminiClient';
import { LiveCallError, liveFailure } from './liveProtocol';

export interface LiveToken {
  token: string;
  expiresAt: number;
}

export async function requestLiveToken(signal: AbortSignal): Promise<LiveToken> {
  const supabase = await getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new LiveCallError('auth');

  const { data, error } = await supabase.functions.invoke<LiveToken>('live-token', { signal });
  if (error) {
    const status = error.context instanceof Response ? error.context.status : 0;
    if (!status) throw new LiveCallError('network');
    if (status === 401 || status === 403 || status === 429) throw liveFailure(status);
    throw new LiveCallError('unavailable');
  }
  if (!data?.token || !Number.isFinite(data.expiresAt)) throw new LiveCallError('unavailable');
  return data;
}

interface LiveSocketOptions {
  token: string;
  handle?: string;
  systemInstruction: string;
  voiceName: string;
  signal: AbortSignal;
  onMessage: (message: LiveServerMessage) => void;
  onDisconnect: (error: LiveCallError) => void;
}

export function openGeminiLive(options: LiveSocketOptions): Promise<Session> {
  const { token, handle, systemInstruction, voiceName, signal, onMessage, onDisconnect } = options;
  const client = new GoogleGenAI({ apiKey: token, httpOptions: { apiVersion: 'v1beta' } });

  return new Promise((resolve, reject) => {
    let socket: Session | undefined;
    let setupComplete = false;
    let stopped = false;

    function finishSetup() {
      if (!socket || !setupComplete || stopped) return;
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      resolve(socket);
    }

    function fail(error: LiveCallError) {
      if (stopped) return;
      stopped = true;
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      reject(error);
      socket?.close();
    }

    const abort = () => fail(new LiveCallError('network'));
    const timeout = window.setTimeout(() => fail(new LiveCallError('network')), 12_000);
    if (signal.aborted) {
      abort();
      return;
    }
    signal.addEventListener('abort', abort, { once: true });

    void client.live.connect({
      model: VOICE_MODEL,
      config: {
        systemInstruction,
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
        realtimeInputConfig: { activityHandling: ActivityHandling.START_OF_ACTIVITY_INTERRUPTS },
        contextWindowCompression: { slidingWindow: {} },
        sessionResumption: handle ? { handle } : {},
      },
      callbacks: {
        onmessage(message) {
          if (stopped || signal.aborted) return;
          if (message.setupComplete) {
            setupComplete = true;
            finishSetup();
          }
          onMessage(message);
        },
        onclose(event) {
          if (stopped || signal.aborted) return;
          const error = liveFailure(event.code, event.reason);
          if (setupComplete && socket) onDisconnect(error);
          else fail(error);
        },
        onerror: () => { /* Use the close status, or the setup timeout if no status arrives. */ },
      },
    }).then(session => {
      socket = session;
      if (stopped || signal.aborted) socket.close();
      else finishSetup();
    }).catch(() => fail(new LiveCallError('network')));
  });
}
