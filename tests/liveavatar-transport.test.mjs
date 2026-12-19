import assert from 'node:assert/strict';
import { test } from 'node:test';
import { preferAvatarTlsRelay } from '../src/services/ai/liveAvatarTransport.ts';

test('uses the avatar room TLS relay and refreshes its credentials when rejoining', async () => {
  const original = {
    urls: ['turn:example.test:3478?transport=udp', 'turns:example.test:443?transport=tcp'],
    username: 'test-user',
    credential: 'initial-fixture',
  };
  const joinResponse = { iceServers: [original] };
  const client = {
    async join() { return joinResponse; },
    async reconnect() {
      return { iceServers: [{ ...original, credential: 'refreshed-fixture' }] };
    },
  };

  const room = { engine: { client } };
  const rtcConfig = preferAvatarTlsRelay(room);
  assert.equal(await client.join(), joinResponse);
  assert.deepEqual(rtcConfig, {
    iceTransportPolicy: 'relay',
    iceServers: [{ ...original, urls: [original.urls[1]] }],
  });

  await client.reconnect();
  assert.equal(rtcConfig.iceServers[0].credential, 'refreshed-fixture');
  assert.equal(original.urls.length, 2);

  room.engine = {
    client: {
      async join() {
        return { iceServers: [{ ...original, credential: 'new-region-fixture' }] };
      },
      async reconnect() { return undefined; },
    },
  };
  await room.engine.client.join();
  assert.equal(rtcConfig.iceServers[0].credential, 'new-region-fixture');
  await client.reconnect();
  assert.equal(rtcConfig.iceServers[0].credential, 'new-region-fixture');
});

test('keeps the provider defaults when it does not offer a TLS relay', async () => {
  const client = {
    async join() { return { iceServers: [{ urls: ['turn:example.test:3478'] }] }; },
    async reconnect() { return undefined; },
  };
  const rtcConfig = preferAvatarTlsRelay({ engine: { client } });
  await client.join();
  await client.reconnect();
  assert.deepEqual(rtcConfig, {});
});
