-- 조회수·체류시간 부풀리기 막기 (0052 다음에 실행). 여러 번 실행해도 안전합니다.
--
-- 1) 글 조회수(increment_post_view): 같은 곳(IP)에서 같은 글은 하루 한 번만 +1, 한 곳에서 하루 300번까지만.
--    누가 봤는지는 남기지 않고, IP 를 알아볼 수 없게 바꾼 값(해시)만 이틀 동안 들고 있다가 지움.
-- 2) 체류시간(record_session): 같은 곳(IP)에서 하루에 새 방문 번호는 50개까지만 (가짜 기록을 무한정 쌓는 것 방지).
--    해시는 다음 날이 지나면 지움 (통계용 시간·날짜만 400일 보관).
-- IP 해시는 원클릭 투표·퀴즈 배틀과 같은 비밀 소금(quick_poll_salt)을 씀.

-- ── 1) 글 조회수 ──
create table if not exists public.post_view_hits (
  post_id bigint not null,
  ip_hash text not null,
  day date not null,
  primary key (post_id, ip_hash, day)
);
create index if not exists post_view_hits_ip_day_idx on public.post_view_hits (ip_hash, day);
alter table public.post_view_hits enable row level security;
revoke all on public.post_view_hits from anon, authenticated;

create or replace function public.increment_post_view(p_post_id bigint)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  headers json := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
  ip text := coalesce(headers ->> 'cf-connecting-ip', btrim(split_part(headers ->> 'x-forwarded-for', ',', 1)), 'unknown');
  d date := (now() at time zone 'Asia/Seoul')::date;
  h text;
  n integer;
begin
  if p_post_id is null then
    return;
  end if;
  select encode(extensions.digest(s.salt || '|view|' || ip, 'sha256'), 'hex') into h from public.quick_poll_salt s;
  -- 한 곳에서 하루 300개 글까지만 셈
  if (select count(*) from public.post_view_hits v where v.ip_hash = h and v.day = d) >= 300 then
    return;
  end if;
  insert into public.post_view_hits (post_id, ip_hash, day) values (p_post_id, h, d) on conflict do nothing;
  get diagnostics n = row_count;
  -- 오늘 이 글을 처음 본 곳일 때만 +1
  if n > 0 then
    update public.posts set view_count = view_count + 1 where id = p_post_id;
  end if;
  -- 가끔(약 2%) 이틀 지난 기록 정리
  if random() < 0.02 then
    delete from public.post_view_hits where day < d - 1;
  end if;
end;
$$;
revoke all on function public.increment_post_view(bigint) from public;
grant execute on function public.increment_post_view(bigint) to anon, authenticated;

-- ── 2) 체류시간 ──
alter table public.site_sessions add column if not exists ip_hash text;
create index if not exists site_sessions_ip_day_idx on public.site_sessions (day, ip_hash);

create or replace function public.record_session(p_id uuid, p_seconds integer)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  headers json := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
  ip text := coalesce(headers ->> 'cf-connecting-ip', btrim(split_part(headers ->> 'x-forwarded-for', ',', 1)), 'unknown');
  d date := (now() at time zone 'Asia/Seoul')::date;
  s integer;
  h text;
begin
  if p_id is null or p_seconds is null or p_seconds < 1 then
    return;
  end if;
  s := least(p_seconds, 10800);
  -- 이미 있는 번호면 시간만 늘림 (하루가 넘게 지난 번호는 그대로)
  update public.site_sessions t set seconds = greatest(t.seconds, s), updated_at = now()
    where t.id = p_id and t.day >= d - 1;
  if found or exists (select 1 from public.site_sessions t where t.id = p_id) then
    return;
  end if;
  -- 새 번호: 한 곳에서 하루 50개까지만
  select encode(extensions.digest(x.salt || '|session|' || ip, 'sha256'), 'hex') into h from public.quick_poll_salt x;
  if (select count(*) from public.site_sessions t where t.day = d and t.ip_hash = h) >= 50 then
    return;
  end if;
  insert into public.site_sessions (id, day, seconds, ip_hash) values (p_id, d, s, h) on conflict (id) do nothing;
  -- 가끔(약 1%) 정리: 지난 해시 지우기, 400일 지난 기록 지우기
  if random() < 0.01 then
    update public.site_sessions set ip_hash = null where day < d - 1 and ip_hash is not null;
    delete from public.site_sessions where day < d - 400;
  end if;
end;
$$;
revoke execute on function public.record_session(uuid, integer) from public;
grant execute on function public.record_session(uuid, integer) to anon, authenticated;
