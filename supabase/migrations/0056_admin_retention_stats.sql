-- 운영자 재방문 지표: 누적 대신 "최근 7일" 기준으로 바꿈 (member_visit_days, 0030)
-- 여러 번 실행해도 안전합니다. 새로 저장하는 데이터는 없고 기존 방문 기록으로 계산만 함.
--
-- members        운영자를 뺀 회원 수
-- wau            최근 7일(오늘 포함) 안에 한 번이라도 온 회원
-- w2 / w3        최근 7일 중 2일 이상 / 3일 이상 온 회원
-- cohort / d7    7~28일 전에 가입한 회원 / 그중 가입 다음 날부터 7일 안에 다시 온 회원
-- lifetime2      (예전 방식) 지금까지 2일 이상 온 회원

create or replace function public.admin_retention_stats()
returns json
language plpgsql
stable
security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  r json;
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  with p as (
    select id, created_at, (created_at at time zone 'Asia/Seoul')::date as jd
    from public.profiles where not is_admin
  ),
  v as (
    select d.user_id, d.day from public.member_visit_days d join p on p.id = d.user_id
  ),
  wk as (
    select user_id, count(*) as n from v where day > today - 7 group by user_id
  ),
  coh as (
    select p.id, exists (
      select 1 from v where v.user_id = p.id and v.day > p.jd and v.day <= p.jd + 7
    ) as back
    from p
    where p.created_at >= now() - interval '28 days' and p.created_at < now() - interval '7 days'
  )
  select json_build_object(
    'members', (select count(*) from p),
    'today', (select count(*) from v where day = today),
    'wau', (select count(*) from wk),
    'w2', (select count(*) from wk where n >= 2),
    'w3', (select count(*) from wk where n >= 3),
    'cohort', (select count(*) from coh),
    'd7', (select count(*) from coh where back),
    'lifetime2', (select count(*) from (select user_id from v group by user_id having count(*) >= 2) x)
  ) into r;
  return r;
end;
$$;
revoke execute on function public.admin_retention_stats() from public, anon;
grant execute on function public.admin_retention_stats() to authenticated;
