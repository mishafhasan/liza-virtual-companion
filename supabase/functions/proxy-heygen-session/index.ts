import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const endpoint = 'https://api.liveavatar.com/v1/sessions';
const sandboxAvatarId = 'dd73ea75-1218-4ef3-92ce-606d5f7fbc0a';
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function json(body: Record<string, unknown>, status = 200) {
  return Response.json(body, { status, headers: { ...corsHeaders, 'Cache-Control': 'no-store' } });
}

function stop(sessionId: string, apiKey: string) {
  return fetch(`${endpoint}/stop`, {
    method: 'POST',
    headers: { 'X-API-KEY': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId, reason: 'USER_DISCONNECTED' }),
    signal: AbortSignal.timeout(6_000),
  });
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const jwt = /^Bearer\s+(\S+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
  if (!jwt) return json({ error: 'Sign in again to use the video avatar.' }, 401);

  let minted: { sessionId: string; apiKey: string } | undefined;
  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!);
    const { data: { user }, error } = await supabase.auth.getUser(jwt);
    if (error || !user) return json({ error: 'Sign in again to use the video avatar.' }, 401);

    const body = await request.json();
    if (typeof body.apiKey !== 'string' || !body.apiKey.trim() || body.apiKey.length > 512) {
      return json({ error: 'Enter a LiveAvatar key in Settings.' }, 400);
    }
    const apiKey = body.apiKey.trim();
    if (body.action === 'stop') {
      if (typeof body.sessionId !== 'string' || !uuid.test(body.sessionId)) {
        return json({ error: 'Invalid session' }, 400);
      }
      const response = await stop(body.sessionId, apiKey);
      return response.ok || response.status === 404 ? json({ ok: true }) : json({ error: 'Avatar could not be stopped' }, 502);
    }
    const sandbox = body.avatarId === 'sandbox';
    if (body.action !== 'start' || typeof body.avatarId !== 'string' || (!sandbox && !uuid.test(body.avatarId))) {
      return json({ error: 'Enter a LiveAvatar ID or sandbox in Settings.' }, 400);
    }
    const tokenResponse = await fetch(`${endpoint}/token`, {
      method: 'POST',
      headers: { 'X-API-KEY': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'LITE', avatar_id: sandbox ? sandboxAvatarId : body.avatarId, is_sandbox: sandbox }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!tokenResponse.ok) {
      const status = tokenResponse.status;
      if (status === 401 || status === 403) return json({ error: 'LiveAvatar rejected the key or avatar ID.' }, 403);
      if (status === 429) return json({ error: 'LiveAvatar has reached its call limit.' }, 429);
      return json({ error: 'LiveAvatar could not create a session.' }, 502);
    }
    const { data } = await tokenResponse.json();
    if (typeof data?.session_id !== 'string' || typeof data?.session_token !== 'string') {
      return json({ error: 'LiveAvatar did not return a session.' }, 502);
    }
    minted = { sessionId: data.session_id, apiKey };
    const started = await fetch(`${endpoint}/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${data.session_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: data.session_id }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!started.ok) throw new Error('Avatar did not start');
    const { data: room } = await started.json();
    if (!room?.livekit_url || !room.livekit_client_token || !room.ws_url) throw new Error('Missing avatar streams');

    return json({
      sessionId: room.session_id || data.session_id,
      livekitUrl: room.livekit_url,
      livekitToken: room.livekit_client_token,
      websocketUrl: room.ws_url,
    });
  } catch {
    if (minted) await stop(minted.sessionId, minted.apiKey).catch(() => {});
    return json({ error: 'LiveAvatar is unavailable.' }, 502);
  }
});
