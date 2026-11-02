-- 출석 체크 + 리마인 경험치(EXP)
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0030 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 경험치는 DB 가 직접 줌 (화면에서 보내는 숫자는 믿지 않음). 같은 일로 두 번 받지 않게 (kind, ref) 는 하나뿐.
--   출석 +10 (하루 한 번) · 7일 연속마다 보너스 +50
--   내 글이 추천받음 +5 (추천 하나마다)
--   글쓰기 +5 (하루 3개까지)
--   퀴즈 끝까지 풀기 +2 (하루 5판까지, 회원 기록이 남는 판)
-- 레벨·칭호 이름은 화면 코드(src/data/levels.ts)가 경험치로 정함.

alter table public.profiles add column if not exists exp integer not null default 0;
grant select (exp) on public.profiles to anon, authenticated;

-- ───────────────────────── 경험치 기록 ─────────────────────────
create table if not exists public.exp_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('attend', 'streak', 'liked', 'post', 'quiz', 'admin')),
  amount integer not null,
  ref text not null,
  day date not null default (now() at time zone 'Asia/Seoul')::date,
  created_at timestamptz not null default now(),
  unique (kind, ref)
);
create index if not exists exp_events_user_idx on public.exp_events (user_id, created_at desc);
create index if not exists exp_events_user_day_idx on public.exp_events (user_id, kind, day);

alter table public.exp_events enable row level security;
drop policy if exists "own exp events" on public.exp_events;
create policy "own exp events" on public.exp_events
  for select to authenticated using (auth.uid() = user_id);

-- 경험치 주기 (DB 안에서만 부름). 이미 받은 일이면 false
create or replace function public.add_exp(p_user uuid, p_kind text, p_amount integer, p_ref text, p_day date default null)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
declare
  n integer;
begin
  if p_user is null or p_amount = 0 then
    return false;
  end if;
  insert into public.exp_events (user_id, kind, amount, ref, day)
  values (p_user, p_kind, p_amount, p_ref, coalesce(p_day, (now() at time zone 'Asia/Seoul')::date))
  on conflict (kind, ref) do nothing;
  get diagnostics n = row_count;
  if n = 0 then
    return false;
  end if;
  update public.profiles set exp = greatest(0, exp + p_amount) where id = p_user;
  return true;
end;
$$;
revoke execute on function public.add_exp(uuid, text, integer, text, date) from public, anon, authenticated;

-- ───────────────────────── 출석 ─────────────────────────
create table if not exists public.attendance (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  streak integer not null default 1,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.attendance enable row level security;
drop policy if exists "own attendance" on public.attendance;
create policy "own attendance" on public.attendance
  for select to authenticated using (auth.uid() = user_id);

-- 출석하기: 오늘 처음이면 기록하고 경험치. 이미 했으면 already = true
create or replace function public.check_in()
returns table (already boolean, streak integer, gained integer, exp integer)
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  d date := (now() at time zone 'Asia/Seoul')::date;
  s integer;
  g integer := 0;
begin
  if me is null then
    raise exception 'login required';
  end if;
  if public.is_banned() then
    raise exception 'banned';
  end if;
  select a.streak into s from public.attendance a where a.user_id = me and a.day = d;
  if found then
    return query select true, s, 0, (select p.exp from public.profiles p where p.id = me);
    return;
  end if;
  s := coalesce((select a.streak from public.attendance a where a.user_id = me and a.day = d - 1), 0) + 1;
  insert into public.attendance (user_id, day, streak) values (me, d, s) on conflict do nothing;
  if public.add_exp(me, 'attend', 10, me::text || ':' || d::text, d) then
    g := g + 10;
  end if;
  if s % 7 = 0 and public.add_exp(me, 'streak', 50, me::text || ':' || d::text, d) then
    g := g + 50;
  end if;
  -- 재방문 기록(0030)도 같이
  insert into public.member_visit_days (user_id, day) values (me, d) on conflict do nothing;
  return query select false, s, g, (select p.exp from public.profiles p where p.id = me);
end;
$$;
revoke execute on function public.check_in() from public, anon;
grant execute on function public.check_in() to authenticated;

-- ───────────────────────── 활동 경험치 (트리거) ─────────────────────────
-- 내 글이 추천받으면 글쓴이에게 +5
create or replace function public.exp_on_like()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if new.value = 1 then
    perform public.add_exp((select p.user_id from public.posts p where p.id = new.post_id), 'liked', 5, 'vote:' || new.id);
  end if;
  return null;
end;
$$;
drop trigger if exists post_votes_exp on public.post_votes;
create trigger post_votes_exp after insert on public.post_votes for each row execute function public.exp_on_like();

-- 글쓰기 +5, 하루 3개까지
create or replace function public.exp_on_post()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if (select count(*) from public.exp_events e
      where e.user_id = new.user_id and e.kind = 'post' and e.day = (now() at time zone 'Asia/Seoul')::date) < 3 then
    perform public.add_exp(new.user_id, 'post', 5, 'post:' || new.id);
  end if;
  return null;
end;
$$;
drop trigger if exists posts_exp on public.posts;
create trigger posts_exp after insert on public.posts for each row execute function public.exp_on_post();

-- 퀴즈 끝까지 풀기 +2, 하루 5판까지
create or replace function public.exp_on_quiz()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if (select count(*) from public.exp_events e
      where e.user_id = new.user_id and e.kind = 'quiz' and e.day = (now() at time zone 'Asia/Seoul')::date) < 5 then
    perform public.add_exp(new.user_id, 'quiz', 2, 'quiz:' || new.id);
  end if;
  return null;
end;
$$;
drop trigger if exists quiz_scores_exp on public.quiz_scores;
create trigger quiz_scores_exp after insert on public.quiz_scores for each row execute function public.exp_on_quiz();

revoke execute on function public.exp_on_like() from public, anon, authenticated;
revoke execute on function public.exp_on_post() from public, anon, authenticated;
revoke execute on function public.exp_on_quiz() from public, anon, authenticated;

-- ───────────────────────── 지금까지 활동으로 경험치 채우기 ─────────────────────────
insert into public.exp_events (user_id, kind, amount, ref, day, created_at)
select p.user_id, 'liked', 5, 'vote:' || v.id, (v.created_at at time zone 'Asia/Seoul')::date, v.created_at
from public.post_votes v join public.posts p on p.id = v.post_id
where v.value = 1
on conflict (kind, ref) do nothing;

insert into public.exp_events (user_id, kind, amount, ref, day, created_at)
select user_id, 'post', 5, 'post:' || id, d, created_at
from (
  select p.*, (p.created_at at time zone 'Asia/Seoul')::date as d,
         row_number() over (partition by p.user_id, (p.created_at at time zone 'Asia/Seoul')::date order by p.created_at) as rn
  from public.posts p
) x
where rn <= 3
on conflict (kind, ref) do nothing;

insert into public.exp_events (user_id, kind, amount, ref, day, created_at)
select user_id, 'quiz', 2, 'quiz:' || id, d, created_at
from (
  select q.*, (q.created_at at time zone 'Asia/Seoul')::date as d,
         row_number() over (partition by q.user_id, (q.created_at at time zone 'Asia/Seoul')::date order by q.created_at) as rn
  from public.quiz_scores q
) x
where rn <= 5
on conflict (kind, ref) do nothing;

update public.profiles p
set exp = coalesce((select sum(e.amount) from public.exp_events e where e.user_id = p.id), 0);

-- ───────────────────────── 경험치 순위 ─────────────────────────
create or replace function public.exp_ranking(p_limit integer default 20)
returns table (user_id uuid, nickname text, exp integer)
language sql
stable
security definer set search_path = ''
as $$
  select p.id, p.nickname, p.exp
  from public.profiles p
  where p.exp > 0 and not p.is_admin
  order by p.exp desc, p.created_at asc
  limit least(greatest(coalesce(p_limit, 20), 1), 100);
$$;
revoke execute on function public.exp_ranking(integer) from public;
grant execute on function public.exp_ranking(integer) to anon, authenticated;
