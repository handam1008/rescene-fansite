-- 하루 최대 동시 접속자 기록 + 운영자용 날짜별 통계(방문자·최대 동접)
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0023 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 접속자 채널(Realtime presence)에 있는 방문자 중 한 명(대표)이 "지금 n명"을 알려 주면,
-- 오늘(한국 시간) 기록보다 클 때만 바꿈. 누가 왔는지는 저장하지 않고 날짜별 숫자·시각만 저장.
-- 오늘 방문자 수보다 큰 숫자는 말이 안 되므로 그 이상은 잘라서 저장 (가짜 큰 숫자 방지).

create table if not exists public.site_online_peaks (
  day date primary key,
  peak integer not null,
  peak_at timestamptz not null default now()
);

-- 표를 직접 읽고 쓰지 못하게 막고, 아래 함수로만 씀
alter table public.site_online_peaks enable row level security;

create or replace function public.record_online_peak(p_n integer)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  d date := (now() at time zone 'Asia/Seoul')::date;
  cap integer;
  n integer;
begin
  if p_n is null or p_n < 1 then
    return;
  end if;
  -- 탭마다 1명으로 세서 방문자 수보다 조금 많을 수는 있음 → 여유 5 + 1.5배
  select coalesce(max(v.visitors), 0) into cap from public.site_visits v where v.day = d;
  n := least(p_n, 1000, ceil(cap * 1.5)::integer + 5);
  insert into public.site_online_peaks as p (day, peak, peak_at) values (d, n, now())
  on conflict (day) do update set peak = excluded.peak, peak_at = excluded.peak_at
    where excluded.peak > p.peak;
end;
$$;
revoke execute on function public.record_online_peak(integer) from public;
grant execute on function public.record_online_peak(integer) to anon, authenticated;

-- 운영자: 날짜별 방문자 수·최대 동접 (최근 p_days 일)
create or replace function public.admin_site_stats(p_days integer default 400)
returns table (day date, visitors integer, peak integer, peak_at timestamptz)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return query
    select coalesce(v.day, p.day) as day, coalesce(v.visitors, 0), coalesce(p.peak, 0), p.peak_at
    from public.site_visits v
    full outer join public.site_online_peaks p on p.day = v.day
    where coalesce(v.day, p.day) > (now() at time zone 'Asia/Seoul')::date - greatest(least(coalesce(p_days, 400), 3650), 1)
    order by 1 desc;
end;
$$;
revoke execute on function public.admin_site_stats(integer) from public, anon;
grant execute on function public.admin_site_stats(integer) to authenticated;
