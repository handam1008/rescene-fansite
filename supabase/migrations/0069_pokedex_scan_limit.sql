-- 포카 도감: AI 사진 찾기 하루 사용 횟수 제한 (2026-12-08)
-- 사진을 올리면 AI 가 도감에서 비슷한 카드를 찾아 줌. API 비용 때문에 회원당 하루 20번까지.
-- 사진 자체는 저장하지 않고, 사용 시각만 남김 (30일 지나면 지워도 됨). 여러 번 실행해도 안전합니다.

create table if not exists public.pokedex_scans (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists pokedex_scans_user_time on public.pokedex_scans (user_id, created_at);
alter table public.pokedex_scans enable row level security;
revoke all on public.pokedex_scans from public, anon, authenticated;

-- 한 번 쓰기: 오늘(KST) 20번 미만이면 기록하고 남은 횟수, 넘었으면 -1
create or replace function public.use_pokedex_scan()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  used integer;
  day_start timestamptz := date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
begin
  if auth.uid() is null or public.is_banned() then
    return -1;
  end if;
  select count(*) into used from public.pokedex_scans where user_id = auth.uid() and created_at >= day_start;
  if used >= 20 then
    return -1;
  end if;
  insert into public.pokedex_scans (user_id) values (auth.uid());
  return 20 - used - 1;
end;
$$;
revoke all on function public.use_pokedex_scan() from public, anon;
grant execute on function public.use_pokedex_scan() to authenticated;
