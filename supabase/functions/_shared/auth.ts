import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders } from './cors.ts';

export async function rejectUnauthenticated(request: Request): Promise<Response | undefined> {
  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
  if (token) {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!);
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (!error && user) return;
  }

  return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
}
