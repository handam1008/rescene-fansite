-- 방문 한 번에 머문 시간(세션 시간) 기록 + 운영자 통계에 평균·중간값 추가
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0025 를 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 탭마다 무작위 번호 하나로 "화면을 보고 있던 시간(초)"만 저장 (누구인지·IP·페이지는 저장하지 않음).
-- 다른 탭으로 가 있던 시간은 빼고, 30분 넘게 안 보다 돌아오면 새 방문으로 셈. 한 방문은 최대 3시간까지만.
-- 400일 지난 기록은 새 기록이 들어올 때 지움.

create table if not exists public.site_sessions (
  id uuid primary key,
  day date not null,
  seconds integer not null check (seconds between 0 and 10800),
  updated_at timestamptz not null default now()
);
create index if not exists site_sessions_day_idx on public.site_sessions (day);

alter table public.site_sessions enable row level security;

create or replace function public.record_session(p_id uuid, p_seconds integer)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  d date := (now() at time zone 'Asia/Seoul')::date;
  s integer;
begin
  if p_id is null or p_seconds is null or p_seconds < 1 then
    return;
  end if;
  s := least(p_seconds, 10800);
  insert into public.site_sessions as t (id, day, seconds) values (p_id, d, s)
  on conflict (id) do update set seconds = greatest(t.seconds, excluded.seconds), updated_at = now()
    -- 하루가 넘게 지난 번호는 더 늘리지 않음 (같은 번호로 계속 쌓는 것 방지)
    where t.day >= d - 1;
  -- 가끔(약 1%) 오래된 기록 정리
  if random() < 0.01 then
    delete from public.site_sessions where day < d - 400;
  end if;
end;
$$;
revoke execute on function public.record_session(uuid, integer) from public;
grant execute on function public.record_session(uuid, integer) to anon, authenticated;

-- 운영자 통계: 날짜별 방문자·최대 동접 + 세션 수·평균·중간값(초)
drop function if exists public.admin_site_stats(integer);
create or replace function public.admin_site_stats(p_days integer default 400)
returns table (day date, visitors integer, peak integer, peak_at timestamptz, sessions integer, avg_seconds integer, median_seconds integer)
language plpgsql
stable
security definer set search_path = ''
as $$
declare
  since date := (now() at time zone 'Asia/Seoul')::date - greatest(least(coalesce(p_days, 400), 3650), 1);
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return query
    with s as (
      select x.day, count(*)::integer as n, round(avg(x.seconds))::integer as a,
             round(percentile_cont(0.5) within group (order by x.seconds))::integer as m
      from public.site_sessions x where x.day > since group by x.day
    ),
    days as (
      select v.day from public.site_visits v where v.day > since
      union select p.day from public.site_online_peaks p where p.day > since
      union select s.day from s
    )
    select d.day, coalesce(v.visitors, 0), coalesce(p.peak, 0), p.peak_at, coalesce(s.n, 0), s.a, s.m
    from days d
    left join public.site_visits v on v.day = d.day
    left join public.site_online_peaks p on p.day = d.day
    left join s on s.day = d.day
    order by 1 desc;
end;
$$;
revoke execute on function public.admin_site_stats(integer) from public, anon;
grant execute on function public.admin_site_stats(integer) to authenticated;
