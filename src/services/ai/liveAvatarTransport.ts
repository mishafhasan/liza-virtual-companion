import type { Room } from 'livekit-client';

export function preferAvatarTlsRelay(room: Room): RTCConfiguration {
  const rtcConfig: RTCConfiguration = {};
  // LiveKit delivers its short-lived TURN credentials with signaling, before it creates the peer.
  let engine = room.engine;

  function selectRelay(servers: Awaited<ReturnType<Room['engine']['client']['join']>>['iceServers']) {
    const tlsServers = servers.flatMap(({ urls, username, credential }) => {
      const tlsUrls = urls.filter(url => /^turns:/i.test(url));
      return tlsUrls.length ? [{ urls: tlsUrls, username, credential }] : [];
    });
    if (tlsServers.length) {
      rtcConfig.iceServers = tlsServers;
      rtcConfig.iceTransportPolicy = 'relay';
    } else {
      delete rtcConfig.iceServers;
      delete rtcConfig.iceTransportPolicy;
    }
  }

  function useRelayOn(target: Room['engine']) {
    const signal = target.client;
    const join = signal.join.bind(signal);
    const reconnect = signal.reconnect.bind(signal);
    signal.join = async (...args) => {
      const response = await join(...args);
      if (engine === target) selectRelay(response.iceServers);
      return response;
    };
    signal.reconnect = async (...args) => {
      const response = await reconnect(...args);
      if (engine === target && response?.iceServers.length) selectRelay(response.iceServers);
      return response;
    };
  }

  useRelayOn(engine);
  // A region retry can replace the internal engine before the room connects.
  Object.defineProperty(room, 'engine', {
    configurable: true,
    enumerable: true,
    get: () => engine,
    set(replacement: Room['engine']) {
      if (engine === replacement) return;
      engine = replacement;
      useRelayOn(engine);
    },
  });

  return rtcConfig;
}
