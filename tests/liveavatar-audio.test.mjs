import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAvatarAudio } from '../src/services/ai/liveAvatarAudio.ts';

test('streams PCM as one utterance and interrupts without committing stale audio', () => {
  const frames = [];
  const audio = createAvatarAudio(frame => { frames.push(frame); return true; });
  assert.equal(audio.append('AAAA'), true);
  assert.equal(audio.append('BBBB'), true);
  audio.interrupt();
  audio.finish();
  assert.equal(audio.append('CCCC'), true);
  audio.finish();

  assert.deepEqual(frames.map(frame => frame.type), [
    'agent.speak', 'agent.speak', 'agent.interrupt', 'agent.speak', 'agent.speak_end',
  ]);
  assert.equal(frames[0].event_id, frames[1].event_id);
  assert.notEqual(frames[0].event_id, frames[3].event_id);
  assert.equal(frames[3].event_id, frames[4].event_id);
  assert.deepEqual(frames.filter(frame => frame.audio).map(frame => frame.audio), ['AAAA', 'BBBB', 'CCCC']);
});
