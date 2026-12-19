import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

function json(body: Record<string, unknown>, status = 200) {
  return Response.json(body, { status, headers: { ...corsHeaders, 'Cache-Control': 'no-store' } });
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const jwt = /^Bearer\s+(\S+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
  if (!jwt) return json({ error: 'Sign in again to start a call.' }, 401);

  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!);
    const { data: { user }, error } = await supabase.auth.getUser(jwt);
    if (error || !user) return json({ error: 'Sign in again to start a call.' }, 401);

    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) return json({ error: 'Voice service is unavailable.' }, 503);

    const now = Date.now();
    const expiresAt = now + 30 * 60_000;
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        uses: 1,
        expireTime: new Date(expiresAt).toISOString(),
        newSessionExpireTime: new Date(now + 60_000).toISOString(),
        // Keep the model and response modality fixed while letting the app provide the
        // current persona, voice, memories, and session-resumption handle in its WebSocket setup.
        fieldMask: 'model,generationConfig.responseModalities',
        bidiGenerateContentSetup: {
          model: 'models/gemini-3.8-live',
          generationConfig: { responseModalities: ['AUDIO'] },
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (response.status === 429) return json({ error: 'Gemini has reached its call limit.' }, 429);
    if (!response.ok) return json({ error: 'Voice service is unavailable.' }, 502);

    const { name: token } = await response.json();
    if (typeof token !== 'string' || !token.startsWith('auth_tokens/')) {
      return json({ error: 'Voice service is unavailable.' }, 502);
    }
    return json({ token, expiresAt });
  } catch {
    return json({ error: 'Voice service is unavailable.' }, 503);
  }
});
