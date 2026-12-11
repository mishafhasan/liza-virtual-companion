import { getSupabaseClient } from '@/services/supabase/supabaseClient';

export interface AvatarConnection {
  sessionId: string;
  livekitUrl: string;
  livekitToken: string;
  websocketUrl: string;
}

export const isLiveAvatarSelection = (value: string) =>
  value === 'sandbox' || /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

export async function startLiveAvatar(apiKey: string, avatarId: string): Promise<AvatarConnection> {
  const supabase = await getSupabaseClient();
  const { data, error } = await supabase.functions.invoke<AvatarConnection>('proxy-heygen-session', {
    body: { action: 'start', apiKey, avatarId },
  });
  if (error || !data) {
    const status = error?.context instanceof Response ? error.context.status : 0;
    if (status === 401) throw new Error('Sign in again to use LiveAvatar.');
    if (status === 403) throw new Error('Check your LiveAvatar key and avatar ID.');
    if (status === 429) throw new Error('LiveAvatar has reached its call limit.');
    throw new Error('The video avatar could not connect.');
  }
  return data;
}

export async function stopLiveAvatar({ sessionId }: AvatarConnection, apiKey: string) {
  const supabase = await getSupabaseClient();
  const { error } = await supabase.functions.invoke('proxy-heygen-session', { body: { action: 'stop', sessionId, apiKey } });
  if (error) throw new Error('LiveAvatar could not release the session.');
}
