export interface AvatarCommand {
  type: 'agent.speak' | 'agent.speak_end' | 'agent.interrupt'
    | 'agent.start_listening' | 'agent.stop_listening' | 'session.keep_alive';
  event_id?: string;
  audio?: string;
}

// Mono PCM16 at 24 kHz. Prime LiveAvatar with 600 ms, then send one-second batches.
const FIRST_CHUNK_BYTES = 28_800;
const CHUNK_BYTES = 48_000;

export function createAvatarAudio(send: (command: AvatarCommand) => boolean) {
  let utteranceId: string | undefined;
  let latestSentId: string | undefined;
  let pending = '';

  function flush() {
    if (!pending) return true;
    const event_id = utteranceId ?? crypto.randomUUID();
    if (!send({ type: 'agent.speak', event_id, audio: btoa(pending) })) return false;
    pending = '';
    utteranceId = event_id;
    latestSentId = event_id;
    return true;
  }

  return {
    isCurrentPlayback(sourceEventId?: string | null) {
      return latestSentId !== undefined && (sourceEventId == null || sourceEventId === latestSentId);
    },
    append(audio: string) {
      pending += atob(audio);
      if (pending.length >= (utteranceId ? CHUNK_BYTES : FIRST_CHUNK_BYTES)) return flush();
      return true;
    },
    finish() {
      if (flush() && utteranceId) send({ type: 'agent.speak_end', event_id: utteranceId });
      utteranceId = undefined;
      pending = '';
    },
    interrupt() {
      utteranceId = undefined;
      latestSentId = undefined;
      pending = '';
      send({ type: 'agent.interrupt' });
    },
  };
}
