-- 오늘의 투표 체크리스트: 매일 투표했다고 체크 → 경험치 + "투표 n일 연속"
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0034 를 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 실제로 투표했는지는 알 수 없어서 본인이 체크하는 방식. 투표 id 는 화면 코드(src/data/votes.ts)의 id.
--   투표 하나 체크 +5 (하루 5개까지) · 투표 7일 연속마다 보너스 +30
-- 하루는 한국 시간 기준. 체크한 날이 하루라도 비면 연속 기록은 1부터 다시.

create table if not exists public.vote_checks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  vote_id text not null check (vote_id ~ '^[a-z0-9-]{1,60}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, day, vote_id)
);
alter table public.vote_checks enable row level security;
drop policy if exists "own vote checks" on public.vote_checks;
create policy "own vote checks" on public.vote_checks
  for select to authenticated using (auth.uid() = user_id);

create table if not exists public.vote_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  streak integer not null default 1,
  primary key (user_id, day)
);
alter table public.vote_days enable row level security;
drop policy if exists "own vote days" on public.vote_days;
create policy "own vote days" on public.vote_days
  for select to authenticated using (auth.uid() = user_id);

alter table public.exp_events drop constraint if exists exp_events_kind_check;
alter table public.exp_events add constraint exp_events_kind_check
  check (kind in ('attend', 'streak', 'liked', 'post', 'quiz', 'admin', 'proof', 'pioneer', 'vote', 'vote_streak'));

-- 투표했다고 체크. 이미 체크했으면 already = true
create or replace function public.check_vote(p_vote text)
returns table (already boolean, streak integer, gained integer)
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  d date := (now() at time zone 'Asia/Seoul')::date;
  s integer;
  g integer := 0;
  n integer;
begin
  if me is null then
    raise exception 'login required';
  end if;
  if public.is_banned() then
    raise exception 'banned';
  end if;
  insert into public.vote_checks (user_id, day, vote_id) values (me, d, p_vote) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then
    return query select true, coalesce((select v.streak from public.vote_days v where v.user_id = me and v.day = d), 0), 0;
    return;
  end if;

  -- 오늘 첫 체크면 연속 기록
  select v.streak into s from public.vote_days v where v.user_id = me and v.day = d;
  if not found then
    s := coalesce((select v.streak from public.vote_days v where v.user_id = me and v.day = d - 1), 0) + 1;
    insert into public.vote_days (user_id, day, streak) values (me, d, s) on conflict do nothing;
    if s % 7 = 0 and public.add_exp(me, 'vote_streak', 30, me::text || ':' || d::text, d) then
      g := g + 30;
    end if;
  end if;

  if (select count(*) from public.exp_events e where e.user_id = me and e.kind = 'vote' and e.day = d) < 5
     and public.add_exp(me, 'vote', 5, me::text || ':' || d::text || ':' || p_vote, d) then
    g := g + 5;
  end if;
  insert into public.member_visit_days (user_id, day) values (me, d) on conflict do nothing;
  return query select false, s, g;
end;
$$;
revoke execute on function public.check_vote(text) from public, anon;
grant execute on function public.check_vote(text) to authenticated;
