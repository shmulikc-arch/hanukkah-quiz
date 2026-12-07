-- =============================================================
-- Hanukkah Quiz – Supabase schema (final, M1+)
-- Run once in Supabase → SQL Editor. Then run seed.sql.
-- Before: Authentication → Sign In / Providers → enable "Anonymous sign-ins".
-- =============================================================

-- ---------- Tables ----------
create table if not exists public.rooms (
  code             text primary key,                 -- 5 chars, no I/O/0/1
  host_id          uuid not null,
  status           text not null default 'lobby'
                   check (status in ('lobby','question','reveal','finished')),
  q_index          int  not null default -1,
  q_started_at     timestamptz,                      -- set server-side only
  q_seconds        int  not null default 20 check (q_seconds between 5 and 120),
  question_ids     int[] not null default '{}',
  revealed_correct int,                              -- filled only at reveal
  locked           boolean not null default false,
  created_at       timestamptz not null default now()
);

create table if not exists public.players (
  id         uuid primary key default gen_random_uuid(),
  room_code  text not null references public.rooms(code) on delete cascade,
  user_id    uuid not null,
  name       text not null check (char_length(name) between 1 and 16),
  score      int  not null default 0,
  joined_at  timestamptz not null default now(),
  unique (room_code, user_id),
  unique (room_code, name)
);
create index if not exists players_room_idx on public.players(room_code);

create table if not exists public.answers (
  id          bigint generated always as identity primary key,
  room_code   text not null references public.rooms(code) on delete cascade,
  player_id   uuid not null references public.players(id) on delete cascade,
  q_index     int  not null,
  choice      int  not null check (choice between 0 and 3),
  ms_taken    int  not null,
  points      int  not null default 0,
  answered_at timestamptz not null default now(),
  unique (player_id, q_index)                        -- one answer per question
);
create index if not exists answers_room_q_idx on public.answers(room_code, q_index);

create table if not exists public.questions (        -- readable by everyone
  id      int primary key,
  level   int not null check (level between 1 and 3),
  topic   text,
  text    text not null,
  options jsonb not null
);

create table if not exists public.question_keys (    -- hidden from clients
  id      int primary key references public.questions(id) on delete cascade,
  correct int not null check (correct between 0 and 3)
);

-- ---------- RLS ----------
alter table public.rooms         enable row level security;
alter table public.players       enable row level security;
alter table public.answers       enable row level security;
alter table public.questions     enable row level security;
alter table public.question_keys enable row level security;

-- All writes go through the RPCs below (security definer). Clients only read.
drop policy if exists rooms_select on public.rooms;
create policy rooms_select on public.rooms for select using (true);

drop policy if exists players_select on public.players;
create policy players_select on public.players for select using (true);
-- Note: players.score is updated only at reveal, so it never leaks the answer early.

drop policy if exists questions_select on public.questions;
create policy questions_select on public.questions for select using (true);

-- answers: a player sees his own answers; the host sees all (for "answered X of Y");
-- everyone sees answers of questions that were already revealed.
drop policy if exists answers_select on public.answers;
create policy answers_select on public.answers for select using (
  exists (select 1 from public.players p
          where p.id = answers.player_id and p.user_id = auth.uid())
  or exists (select 1 from public.rooms r
             where r.code = answers.room_code
               and (r.host_id = auth.uid()
                    or answers.q_index < r.q_index
                    or (answers.q_index = r.q_index and r.status in ('reveal','finished'))))
);

-- Newer Supabase projects don't auto-grant SQL-created tables to the Data API
grant usage on schema public to anon, authenticated;
grant select on public.rooms, public.players, public.answers, public.questions to anon, authenticated;

-- question_keys: no policies at all + no grants
revoke all on public.question_keys from anon, authenticated;

-- ---------- Helpers ----------
create or replace function public.server_now()
returns timestamptz language sql stable as $$ select now() $$;

-- ---------- RPCs ----------

-- Host creates a room. p_level: 1/2/3, 0 = mixed (easy→hard).
create or replace function public.create_room(p_level int default 0, p_count int default 10, p_seconds int default 20)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_ids int[];
  v_code text;
  v_alpha constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i int;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  p_count   := greatest(1, least(coalesce(p_count, 10), 30));
  p_seconds := greatest(5, least(coalesce(p_seconds, 20), 120));

  if p_level between 1 and 3 then
    select array_agg(id) into v_ids
    from (select id from questions where level = p_level order by random() limit p_count) s;
  else
    select array_agg(id order by level, rnd) into v_ids
    from (select id, level, random() as rnd from questions order by random() limit p_count) s;
  end if;
  if v_ids is null then raise exception 'no_questions'; end if;

  loop
    v_code := '';
    for i in 1..5 loop
      v_code := v_code || substr(v_alpha, 1 + floor(random() * length(v_alpha))::int, 1);
    end loop;
    exit when not exists (select 1 from rooms where code = v_code);
  end loop;

  insert into rooms(code, host_id, question_ids, q_seconds)
  values (v_code, v_uid, v_ids, p_seconds);
  return v_code;
end $$;

-- Player joins (or re-joins after refresh: same auth user → same row).
create or replace function public.join_room(p_code text, p_name text)
returns public.players language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  r      rooms;
  pl     players;
  v_name text;
  v_base text;
  n      int := 1;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  select * into r from rooms where code = upper(trim(p_code));
  if not found or r.status = 'finished' then raise exception 'room_not_found'; end if;

  select * into pl from players where room_code = r.code and user_id = v_uid;
  if found then return pl; end if;

  if r.locked then raise exception 'room_locked'; end if;

  v_name := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  if char_length(v_name) < 1 or char_length(v_name) > 16 then raise exception 'invalid_name'; end if;

  v_base := v_name;
  while exists (select 1 from players where room_code = r.code and name = v_name) loop
    n := n + 1;
    v_name := rtrim(left(v_base, 16 - char_length(' ' || n))) || ' ' || n;
  end loop;

  insert into players(room_code, user_id, name) values (r.code, v_uid, v_name)
  returning * into pl;
  return pl;
end $$;

-- Host: next question (or finish when out of questions).
create or replace function public.start_question(p_code text)
returns void language plpgsql security definer set search_path = public as $$
declare r rooms;
begin
  select * into r from rooms where code = upper(p_code) for update;
  if not found then raise exception 'room_not_found'; end if;
  if r.host_id is distinct from auth.uid() then raise exception 'not_host'; end if;
  if r.status not in ('lobby', 'reveal') then raise exception 'bad_state'; end if;

  if r.q_index + 1 >= coalesce(array_length(r.question_ids, 1), 0) then
    update rooms set status = 'finished' where code = r.code;
    return;
  end if;

  update rooms
     set status = 'question', q_index = r.q_index + 1,
         q_started_at = now(), revealed_correct = null
   where code = r.code;
end $$;

-- Player answers. Scoring is computed here, never in the browser.
-- Returns true if the answer was accepted (does NOT say if it was correct).
create or replace function public.submit_answer(p_player uuid, p_q int, p_choice int)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  r      rooms;
  v_join timestamptz;
  v_ms   int;
  v_ok   boolean;
  v_pts  int := 0;
begin
  if p_choice is null or p_choice not between 0 and 3 then return false; end if;

  select pl.joined_at into v_join from players pl
  where pl.id = p_player and pl.user_id = auth.uid();
  if not found then return false; end if;
  select rooms.* into r from rooms join players pl on pl.room_code = rooms.code
  where pl.id = p_player;
  if r.status <> 'question' or r.q_index <> p_q then return false; end if;
  if v_join > r.q_started_at then return false; end if;      -- joined mid-question: spectator

  v_ms := greatest(0, floor(extract(epoch from (now() - r.q_started_at)) * 1000))::int;
  if v_ms > r.q_seconds * 1000 + 1500 then return false; end if;  -- 1.5s network grace

  select (correct = p_choice) into v_ok from question_keys where id = r.question_ids[p_q + 1];
  if v_ok then
    v_pts := round(1000 * (1 - 0.5 * least(v_ms, r.q_seconds * 1000)::numeric / (r.q_seconds * 1000)));
  end if;

  insert into answers(room_code, player_id, q_index, choice, ms_taken, points)
  values (r.code, p_player, p_q, p_choice, v_ms, v_pts)
  on conflict (player_id, q_index) do nothing;
  return found;
end $$;

-- Host: reveal current question. Scores are added to players only now.
create or replace function public.reveal(p_code text)
returns void language plpgsql security definer set search_path = public as $$
declare r rooms; v_correct int;
begin
  select * into r from rooms where code = upper(p_code) for update;
  if not found then raise exception 'room_not_found'; end if;
  if r.host_id is distinct from auth.uid() then raise exception 'not_host'; end if;
  if r.status <> 'question' then return; end if;   -- idempotent

  select correct into v_correct from question_keys where id = r.question_ids[r.q_index + 1];

  update players p set score = p.score + a.points
    from answers a
   where a.player_id = p.id and a.room_code = r.code and a.q_index = r.q_index;

  update rooms set status = 'reveal', revealed_correct = v_correct where code = r.code;
end $$;

-- Host: end game for everyone.
create or replace function public.finish(p_code text)
returns void language plpgsql security definer set search_path = public as $$
declare r rooms;
begin
  select * into r from rooms where code = upper(p_code) for update;
  if not found then raise exception 'room_not_found'; end if;
  if r.host_id is distinct from auth.uid() then raise exception 'not_host'; end if;
  update rooms set status = 'finished' where code = r.code;
end $$;

-- ---------- Grants: only signed-in (incl. anonymous) users may call RPCs ----------
revoke all on function public.create_room(int, int, int)       from public, anon;
revoke all on function public.join_room(text, text)            from public, anon;
revoke all on function public.start_question(text)             from public, anon;
revoke all on function public.submit_answer(uuid, int, int)    from public, anon;
revoke all on function public.reveal(text)                     from public, anon;
revoke all on function public.finish(text)                     from public, anon;
grant execute on function public.create_room(int, int, int)    to authenticated;
grant execute on function public.join_room(text, text)         to authenticated;
grant execute on function public.start_question(text)          to authenticated;
grant execute on function public.submit_answer(uuid, int, int) to authenticated;
grant execute on function public.reveal(text)                  to authenticated;
grant execute on function public.finish(text)                  to authenticated;
grant execute on function public.server_now()                  to anon, authenticated;

-- ---------- Realtime ----------
do $$
begin
  begin alter publication supabase_realtime add table public.rooms;   exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.players; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.answers; exception when duplicate_object then null; end;
end $$;
