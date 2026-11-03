-- 운영자 요약: 투표 알림 켠 회원 수(오늘 새로 켠 수 포함), 오늘 투표 체크한 회원 수
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0036 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.

create or replace function public.admin_engagement()
returns table (push_members bigint, push_devices bigint, push_new_today bigint, voters_today bigint, vote_checks_today bigint)
language plpgsql
stable
security definer set search_path = ''
as $$
declare
  d date := (now() at time zone 'Asia/Seoul')::date;
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return query select
    (select count(distinct s.user_id) from public.push_subscriptions s),
    (select count(*) from public.push_subscriptions s),
    (select count(distinct s.user_id) from public.push_subscriptions s where (s.created_at at time zone 'Asia/Seoul')::date = d),
    (select count(distinct v.user_id) from public.vote_checks v where v.day = d),
    (select count(*) from public.vote_checks v where v.day = d);
end;
$$;
revoke execute on function public.admin_engagement() from public, anon;
grant execute on function public.admin_engagement() to authenticated;
