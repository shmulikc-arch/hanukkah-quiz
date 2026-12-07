import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, ensureUserId } from './supabase';
import { getServerOffset } from './roomApi';
import type { Answer, Player, Question, Room } from './types';

export interface RoomState {
  uid: string | null;
  room: Room | null;
  players: Player[];
  answers: Answer[];
  questions: Map<number, Question>;
  offset: number;
  loading: boolean;
  notFound: boolean;
  error: string | null;
}

/** Loads a room and keeps it live via Realtime. Subscribe first, then (re)load on SUBSCRIBED, so no event is missed. */
export function useRoom(code: string): RoomState {
  const [uid, setUid] = useState<string | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [questions, setQuestions] = useState<Map<number, Question>>(new Map());
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const qLoaded = useRef<string>('');

  const loadAll = useCallback(async () => {
    const [r, p, a] = await Promise.all([
      supabase.from('rooms').select('*').eq('code', code).maybeSingle(),
      supabase.from('players').select('*').eq('room_code', code),
      supabase.from('answers').select('*').eq('room_code', code),
    ]);
    if (r.error || p.error || a.error) {
      setError('שגיאה בטעינת החדר');
      return;
    }
    if (!r.data) setNotFound(true);
    setRoom(r.data as Room | null);
    setPlayers((p.data ?? []) as Player[]);
    setAnswers((a.data ?? []) as Answer[]);
    setLoading(false);
  }, [code]);

  // auth + realtime
  useEffect(() => {
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      try {
        const id = await ensureUserId();
        if (cancelled) return;
        setUid(id);
        getServerOffset().then((o) => !cancelled && setOffset(o));

        channel = supabase
          .channel(`db:${code}:${Math.random().toString(36).slice(2, 8)}`) // unique per mount (StrictMode-safe)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter: `code=eq.${code}` }, (pl) => {
            if (pl.eventType !== 'DELETE') setRoom(pl.new as Room);
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'players', filter: `room_code=eq.${code}` }, (pl) => {
            if (pl.eventType === 'DELETE') return;
            const np = pl.new as Player;
            setPlayers((prev) => [...prev.filter((x) => x.id !== np.id), np]);
          })
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'answers', filter: `room_code=eq.${code}` }, (pl) => {
            const na = pl.new as Answer;
            setAnswers((prev) => (prev.some((x) => x.id === na.id) ? prev : [...prev, na]));
          })
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') void loadAll();
          });
      } catch {
        if (!cancelled) setError('בעיית התחברות. ודאו ש־Anonymous sign-ins מופעל ב־Supabase.');
      }
    })();

    return () => {
      cancelled = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [code, loadAll]);

  // when the stage changes, refresh players/answers (RLS may have revealed new rows)
  const stageKey = room ? `${room.status}:${room.q_index}` : '';
  useEffect(() => {
    if (stageKey) void loadAll();
  }, [stageKey, loadAll]);

  // load the room's questions once
  useEffect(() => {
    if (!room || room.question_ids.length === 0) return;
    const key = room.question_ids.join(',');
    if (qLoaded.current === key) return;
    qLoaded.current = key;
    supabase
      .from('questions')
      .select('id, level, topic, text, options')
      .in('id', room.question_ids)
      .then(({ data }) => {
        setQuestions(new Map(((data ?? []) as Question[]).map((q) => [q.id, q])));
      });
  }, [room]);

  return { uid, room, players, answers, questions, offset, loading, notFound, error };
}

export function currentQuestion(s: RoomState): Question | undefined {
  if (!s.room || s.room.q_index < 0) return undefined;
  return s.questions.get(s.room.question_ids[s.room.q_index]);
}

export const sortByScore = (ps: Player[]) =>
  [...ps].sort((a, b) => b.score - a.score || a.joined_at.localeCompare(b.joined_at));
