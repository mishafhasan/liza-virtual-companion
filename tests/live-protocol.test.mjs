import assert from 'node:assert/strict';
import { test } from 'node:test';
import { liveAudioParts, liveFailure, LiveCallError, liveUserVoiceActivity } from '../src/services/ai/liveProtocol.ts';
import { selectCallMemoryFacts } from '../src/services/prompts/voiceMemories.ts';
import { callContextContent } from '../src/services/ai/liveProtocol.ts';

test('reads every playable PCM part in order and skips reasoning and text', () => {
  const parts = [
    { inlineData: { mimeType: 'audio/pcm;rate=24000', data: 'AAA=' } },
    { thought: true, inlineData: { mimeType: 'audio/pcm;rate=24000', data: 'BBB=' } },
    { text: 'transcription belongs in its own event' },
    { inlineData: { mimeType: 'image/png', data: 'CCC=' } },
    { inlineData: { mimeType: 'audio/pcm;rate=24000', data: 'DDD=' } },
  ];
  assert.deepEqual(liveAudioParts(parts), ['AAA=', 'DDD=']);
});

test('keeps quota and sign-in failures actionable', () => {
  assert.equal(liveFailure(1011, 'RESOURCE_EXHAUSTED: quota').kind, 'quota');
  assert.equal(liveFailure(1008, 'Ephemeral token expired').kind, 'expired');
  assert.equal(liveFailure(1008, 'Cannot resume because the ephemeral token expired').kind, 'expired');
  assert.equal(liveFailure(1008, 'Session closed due to client inactivity.').kind, 'network');
  assert.equal(new LiveCallError('auth').message, 'Sign in again to start a call.');
});

test('recognizes user speech boundaries without treating output or text as voice activity', () => {
  assert.equal(liveUserVoiceActivity({ voiceActivity: { type: 'ACTIVITY_START' } }), true);
  assert.equal(liveUserVoiceActivity({ voiceActivity: { type: 'ACTIVITY_END' } }), false);
  assert.equal(liveUserVoiceActivity({ voiceActivityDetectionSignal: { vadSignalType: 'VAD_SIGNAL_TYPE_SOS' } }), true);
  assert.equal(liveUserVoiceActivity({ voiceActivityDetectionSignal: { vadSignalType: 'VAD_SIGNAL_TYPE_EOS' } }), false);
  assert.equal(liveUserVoiceActivity({ serverContent: { outputTranscription: { text: 'hi' } } }), undefined);
});

test('bounds the facts sent to Gemini and avoids repeating saved facts', () => {
  const saved = ['  User likes jasmine tea.  '];
  const recalled = [
    'user likes jasmine tea.',
    '',
    'User has a dog called Maple.',
    ...Array.from({ length: 9 }, (_, index) => `Fact ${index}: ` + 'a'.repeat(400)),
  ];
  const facts = selectCallMemoryFacts(recalled, saved);
  assert.equal(facts[0], 'User has a dog called Maple.');
  assert.equal(facts.length, 6);
  assert.ok(facts.every(fact => fact.length <= 200));
});

test('passes delivery updates as silent context instead of another user turn', () => {
  const update = callContextContent('Speak a little more softly.');
  assert.equal(update.turnComplete, false);
  assert.deepEqual(update.turns, [{
    role: 'user',
    parts: [{ text: 'App context for the next reply. Use it quietly and never read the context aloud.\nSpeak a little more softly.' }],
  }]);
});
