import type { LiveSendClientContentParameters, LiveServerMessage, Part } from '@google/genai';

const failureMessages = {
  auth: 'Sign in again to start a call.',
  quota: 'Gemini has reached its call limit. Try again later.',
  expired: 'The call authorization expired. Start a new call.',
  resumption: 'Gemini could not restore the call.',
  network: 'The voice connection was lost. Try starting the call again.',
  microphone: 'Allow microphone access to start a voice call.',
  playback: 'Audio could not start. Tap Start Call again to enable playback.',
  unavailable: 'The voice service is unavailable. Try again later.',
};

type FailureKind = keyof typeof failureMessages;

export class LiveCallError extends Error {
  readonly kind: FailureKind;

  constructor(kind: FailureKind) {
    super(failureMessages[kind]);
    this.kind = kind;
  }
}

export function liveFailure(code: number, reason = ''): LiveCallError {
  if (code === 429 || /resource.exhausted|quota|rate.limit|\b429\b/i.test(reason)) return new LiveCallError('quota');
  if (/token.+(expir|invalid|used)|credential.+expir/i.test(reason)) return new LiveCallError('expired');
  if (/session (handle|resumption)|resum(e|ption)/i.test(reason)) return new LiveCallError('resumption');
  if (code === 401 || code === 403) return new LiveCallError('auth');
  if (/api.key|model.+not (found|supported)|setup.+invalid/i.test(reason)) return new LiveCallError('unavailable');
  return new LiveCallError('network');
}

export function liveAudioParts(parts: Part[] = []): string[] {
  return parts.flatMap(({ inlineData, thought }) => (
    !thought && inlineData?.data && /^audio\/pcm(?:\s*;\s*rate=24000)?$/i.test(inlineData.mimeType ?? '')
      ? [inlineData.data]
      : []
  ));
}

export function liveUserVoiceActivity(message: LiveServerMessage): boolean | undefined {
  const apiMessage = message as LiveServerMessage & { voiceActivity?: { type?: string } };
  const activity = apiMessage.voiceActivity?.type;
  const signal = message.voiceActivityDetectionSignal?.vadSignalType;
  if (activity === 'ACTIVITY_START' || signal === 'VAD_SIGNAL_TYPE_SOS') return true;
  if (activity === 'ACTIVITY_END' || signal === 'VAD_SIGNAL_TYPE_EOS') return false;
}

export function callContextContent(context: string): LiveSendClientContentParameters {
  return {
    turns: [{
      role: 'user',
      parts: [{ text: `App context for the next reply. Use it quietly and never read the context aloud.\n${context}` }],
    }],
    turnComplete: false,
  };
}
