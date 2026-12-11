export interface AvatarCommand {
  type: 'agent.speak' | 'agent.speak_end' | 'agent.interrupt'
    | 'agent.start_listening' | 'agent.stop_listening' | 'session.keep_alive';
  event_id?: string;
  audio?: string;
}

export function createAvatarAudio(send: (command: AvatarCommand) => boolean) {
  let utteranceId: string | undefined;

  return {
    append(audio: string) {
      const event_id = utteranceId ?? crypto.randomUUID();
      if (!send({ type: 'agent.speak', event_id, audio })) return false;
      utteranceId = event_id;
      return true;
    },
    finish() {
      if (!utteranceId) return;
      send({ type: 'agent.speak_end', event_id: utteranceId });
      utteranceId = undefined;
    },
    interrupt() {
      utteranceId = undefined;
      send({ type: 'agent.interrupt' });
    },
  };
}
