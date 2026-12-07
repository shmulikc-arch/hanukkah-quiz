import { supabase, ensureUserId } from './supabase';
import type { Player } from './types';

const MESSAGES: Record<string, string> = {
  room_not_found: 'החדר לא נמצא',
  room_locked: 'החדר נעול להצטרפות',
  invalid_name: 'השם צריך להיות באורך 1–16 תווים',
  not_host: 'רק המארח יכול לעשות את זה',
  bad_state: 'אי אפשר לבצע את זה בשלב הנוכחי',
  no_questions: 'לא נמצאו שאלות במאגר',
  not_authenticated: 'בעיית התחברות, רעננו את הדף',
};

export function heError(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : '';
  for (const k of Object.keys(MESSAGES)) if (msg.includes(k)) return MESSAGES[k];
  if (msg.includes('Anonymous sign-ins are disabled')) return 'צריך להפעיל Anonymous sign-ins ב־Supabase';
  return 'משהו השתבש, נסו שוב';
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  await ensureUserId();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return data as T;
}

export const createRoom = (level = 0, count = 10, seconds = 20) =>
  rpc<string>('create_room', { p_level: level, p_count: count, p_seconds: seconds });

export const joinRoom = (code: string, name: string) =>
  rpc<Player>('join_room', { p_code: code, p_name: name });

export const startQuestion = (code: string) => rpc<null>('start_question', { p_code: code });
export const reveal = (code: string) => rpc<null>('reveal', { p_code: code });
export const finish = (code: string) => rpc<null>('finish', { p_code: code });

export const submitAnswer = (playerId: string, qIndex: number, choice: number) =>
  rpc<boolean>('submit_answer', { p_player: playerId, p_q: qIndex, p_choice: choice });

/** Server clock minus local clock, in ms (so timers match the server). */
export async function getServerOffset(): Promise<number> {
  const t0 = Date.now();
  const { data, error } = await supabase.rpc('server_now');
  const t1 = Date.now();
  if (error || typeof data !== 'string') return 0;
  return new Date(data).getTime() - (t0 + t1) / 2;
}

/** Room code alphabet: no I, O, 0, 1 */
export const normalizeCode = (s: string) =>
  s.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 5);
