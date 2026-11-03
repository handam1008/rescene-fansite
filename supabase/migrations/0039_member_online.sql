-- 운영자: 지금 접속 중인 회원과 접속한 지 얼마나 됐는지
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0038 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 로그인한 회원 화면이 1분마다 "아직 보고 있어요"를 알림. 5분 넘게 끊겼다가 다시 오면 새 접속으로 셈.
-- 회원마다 한 줄(시작 시각·마지막 시각)만 덮어써서 기록이 쌓이지 않음. 운영자만 볼 수 있음.

create table if not exists public.member_online (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
alter table public.member_online enable row level security;

create or replace function public.touch_online()
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  insert into public.member_online as o (user_id, started_at, last_seen)
  values (auth.uid(), now(), now())
  on conflict (user_id) do update
    set started_at = case when o.last_seen < now() - interval '5 minutes' then now() else o.started_at end,
        last_seen = now();
end;
$$;
revoke execute on function public.touch_online() from public, anon;
grant execute on function public.touch_online() to authenticated;

create or replace function public.admin_online_members()
returns table (nickname text, started_at timestamptz, last_seen timestamptz)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return query
    select p.nickname, o.started_at, o.last_seen
    from public.member_online o join public.profiles p on p.id = o.user_id
    where o.last_seen > now() - interval '3 minutes'
    order by o.started_at;
end;
$$;
revoke execute on function public.admin_online_members() from public, anon;
grant execute on function public.admin_online_members() to authenticated;
