import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAvatarAudio } from '../src/services/ai/liveAvatarAudio.ts';

test('batches LiveAvatar PCM and interrupts without sending the queued tail', () => {
  const frames = [];
  const audio = createAvatarAudio(frame => { frames.push(frame); return true; });
  const first = '\x01'.repeat(14_400);
  const second = '\x02'.repeat(14_400);
  const steady = '\x03'.repeat(48_000);
  const discarded = '\x04'.repeat(10);
  const short = '\x05'.repeat(20);

  assert.equal(audio.append(btoa(first)), true);
  assert.equal(frames.length, 0);
  assert.equal(audio.append(btoa(second)), true);
  const firstId = frames[0].event_id;
  assert.equal(audio.isCurrentPlayback(firstId), true);
  assert.equal(audio.append(btoa(steady)), true);
  assert.equal(audio.append(btoa(discarded)), true);
  audio.interrupt();
  assert.equal(audio.isCurrentPlayback(firstId), false);
  audio.finish();
  assert.equal(audio.append(btoa(short)), true);
  assert.equal(frames.length, 3);
  audio.finish();

  assert.deepEqual(frames.map(frame => frame.type), [
    'agent.speak', 'agent.speak', 'agent.interrupt', 'agent.speak', 'agent.speak_end',
  ]);
  assert.equal(frames[0].event_id, frames[1].event_id);
  assert.notEqual(frames[0].event_id, frames[3].event_id);
  assert.equal(frames[3].event_id, frames[4].event_id);
  assert.equal(audio.isCurrentPlayback(firstId), false);
  assert.equal(audio.isCurrentPlayback(frames[3].event_id), true);
  assert.deepEqual(frames.filter(frame => frame.audio).map(frame => atob(frame.audio)), [first + second, steady, short]);
});

test('flushes the final partial chunk before ending the utterance', () => {
  const frames = [];
  const audio = createAvatarAudio(frame => { frames.push(frame); return true; });
  const initial = btoa('\x01'.repeat(28_800));
  const tail = btoa('\x02\x03');
  audio.append(initial);
  audio.append(tail);
  assert.equal(frames.length, 1);
  audio.finish();
  assert.deepEqual(frames.map(frame => frame.type), ['agent.speak', 'agent.speak', 'agent.speak_end']);
  assert.deepEqual(frames.slice(0, 2).map(frame => frame.audio), [initial, tail]);
  assert.equal(new Set(frames.map(frame => frame.event_id)).size, 1);
});
