import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isConfigured = Boolean(url && key);

export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing', {
  auth: { persistSession: true, autoRefreshToken: true },
});

let userPromise: Promise<string> | null = null;

/** Returns the anonymous user id, signing in once if needed (kept in localStorage). */
export function ensureUserId(): Promise<string> {
  userPromise ??= (async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) return data.session.user.id;
    const res = await supabase.auth.signInAnonymously();
    if (res.error || !res.data.user) throw res.error ?? new Error('auth_failed');
    return res.data.user.id;
  })().catch((e: unknown) => {
    userPromise = null;
    throw e;
  });
  return userPromise;
}
