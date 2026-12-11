import { GoogleGenAI, Modality } from '@google/genai';
import { setTimeout as delay } from 'node:timers/promises';
import { liveAudioParts } from '../src/services/ai/liveProtocol.ts';
import { createAvatarAudio } from '../src/services/ai/liveAvatarAudio.ts';

const endpoint = 'https://api.liveavatar.com/v1/sessions';
const sandboxAvatar = 'dd73ea75-1218-4ef3-92ce-606d5f7fbc0a';
const geminiKey = process.env.GEMINI_API_KEY?.trim();
const avatarKey = process.env.LIVEAVATAR_API_KEY?.trim();
const geminiOnly = process.argv.includes('--gemini-only');

class ProbeError extends Error {}

async function getSpeech() {
  const client = new GoogleGenAI({ apiKey: geminiKey, httpOptions: { apiVersion: 'v1beta' } });
  const chunks = [];
  let session;
  let setupComplete = false;
  let asked = false;
  let done = false;
  let finish;
  const completed = new Promise(resolve => { finish = resolve; });
  const timeout = setTimeout(() => finish(false), 15_000);

  const ask = () => {
    if (!session || !setupComplete || asked) return;
    asked = true;
    session.sendRealtimeInput({
      text: 'Say only this test sentence: The blue train makes a quiet stop near the lake at sunrise.',
    });
  };

  try {
    void client.live.connect({
      model: 'gemini-3.8-live',
      config: { responseModalities: [Modality.AUDIO] },
      callbacks: {
        onmessage(message) {
          if (message.setupComplete) {
            setupComplete = true;
            ask();
          }
          const content = message.serverContent;
          chunks.push(...liveAudioParts(content?.modelTurn?.parts));
          if (content?.turnComplete) finish(true);
        },
        onerror: () => finish(false),
        onclose: () => finish(false),
      },
    }).then(result => {
      if (done) {
        result.close();
        return;
      }
      session = result;
      ask();
    }).catch(() => finish(false));

    if (!await completed || !chunks.length) throw new ProbeError('Gemini did not return a complete PCM utterance.');
    return chunks;
  } finally {
    done = true;
    clearTimeout(timeout);
    session?.close();
  }
}

async function avatarRequest(action, headers, body) {
  let response;
  try {
    response = await fetch(`${endpoint}/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw new ProbeError(`LiveAvatar ${action} request did not connect.`);
  }
  if (!response.ok) throw new ProbeError(`LiveAvatar ${action} returned HTTP ${response.status}.`);
  if (action !== 'stop') return (await response.json()).data;
}

async function checkSandbox(chunks) {
  const apiHeaders = { 'X-API-KEY': avatarKey };
  const minted = await avatarRequest('token', apiHeaders, {
    mode: 'LITE', avatar_id: sandboxAvatar, is_sandbox: true,
  });
  const sessionId = minted?.session_id;
  if (!sessionId || !minted?.session_token) throw new ProbeError('LiveAvatar did not issue a sandbox session token.');

  let socket;
  try {
    const started = await avatarRequest('start', { Authorization: `Bearer ${minted.session_token}` }, {
      session_id: sessionId,
    });
    if (!started?.ws_url?.startsWith('wss://') || !started?.livekit_url || !started?.livekit_client_token) {
      throw new ProbeError('LiveAvatar did not return WebSocket and LiveKit connection details.');
    }
    socket = new WebSocket(started.ws_url);
    const events = [];
    socket.addEventListener('message', ({ data }) => {
      try {
        const event = JSON.parse(data);
        if (event?.type) events.push(event);
      } catch {
        events.push({ type: 'error' });
      }
    });

    async function expectEvent(label, matches, timeout = 10_000) {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        const event = events.find(matches);
        if (event) return event;
        if (socket.readyState === WebSocket.CLOSED || events.some(item => item.type === 'error')) break;
        await delay(50);
      }
      throw new ProbeError(`LiveAvatar did not confirm ${label}.`);
    }

    await expectEvent('WebSocket readiness', event => event.type === 'session.state_updated' && event.state === 'connected');
    let firstCommand;
    const audio = createAvatarAudio(command => {
      if (socket.readyState !== WebSocket.OPEN) return false;
      socket.send(JSON.stringify(command));
      if (command.type === 'agent.speak') firstCommand ??= command.event_id;
      return true;
    });

    const startUtterance = (pcm) => {
      firstCommand = undefined;
      for (const chunk of pcm) {
        if (!audio.append(chunk)) throw new ProbeError('LiveAvatar disconnected while streaming audio.');
      }
      return firstCommand;
    };

    const first = startUtterance(chunks);
    audio.finish();
    await expectEvent('speech start', event => event.type === 'agent.speak_started' && event.source_event_id === first);
    await expectEvent('speech completion', event => event.type === 'agent.speak_ended' && event.source_event_id === first);

    const second = startUtterance([...chunks, ...chunks, ...chunks]);
    await expectEvent('second speech start', event => event.type === 'agent.speak_started' && event.source_event_id === second);
    audio.interrupt();
    await expectEvent('barge-in', event => event.type === 'agent.speak_interrupted' && event.source_event_id === second);
    console.log('LiveAvatar sandbox confirmed speech start, completion, and interruption for Gemini PCM.');
  } finally {
    socket?.close();
    await avatarRequest('stop', apiHeaders, { session_id: sessionId, reason: 'USER_CLOSED' });
  }
}

if (!geminiKey || (!geminiOnly && !avatarKey)) {
  console.error('Set GEMINI_API_KEY and LIVEAVATAR_API_KEY to run the sandbox probe.');
  process.exitCode = 2;
} else {
  try {
    const chunks = await getSpeech();
    console.log(`Gemini 3.8 Live returned ${chunks.length} playable PCM chunks at 24 kHz.`);
    if (!geminiOnly) await checkSandbox(chunks);
  } catch (error) {
    console.error(error instanceof ProbeError ? error.message : 'The provider probe failed.');
    process.exitCode = 1;
  }
}
