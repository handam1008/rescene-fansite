-- 친구 초대 이벤트에 '출석 티켓' 추가 (0049·0050 다음에 실행). 여러 번 실행해도 안전합니다.
-- 이벤트 기간(11/14~11/29)에 3일 출석할 때마다 티켓 1장. 모든 회원이 받을 수 있음 (운영자·이용 제한 중 제외)
-- 초대 티켓(초대한 사람 2장, 초대받아 가입한 사람 1장)은 그대로.

create or replace function public.referral_tickets()
returns table (user_id uuid, nickname text, tickets integer, invited integer)
language sql
stable
security definer set search_path = ''
as $$
  with conf as (
    select r.referred, r.referrer
    from public.referrals r
    where (select count(*) from public.attendance a where a.user_id = r.referred and a.day <= date '2026-11-29') >= 3
  ),
  inv as (
    select referrer as uid, least(count(*), 10)::integer as n from conf group by referrer
  ),
  att as (
    select a.user_id as uid, (count(*) / 3)::integer as n
    from public.attendance a
    where a.day between date '2026-11-14' and date '2026-11-29'
    group by a.user_id
    having count(*) >= 3
  ),
  t as (
    select uid, n * 2 as tk, n as invited from inv
    union all
    select referred, 1, 0 from conf
    union all
    select uid, n, 0 from att
  )
  select p.id, p.nickname, sum(t.tk)::integer, sum(t.invited)::integer
  from t join public.profiles p on p.id = t.uid
  where not p.is_admin and not coalesce(p.banned_until > now(), false)
  group by p.id, p.nickname;
$$;
revoke execute on function public.referral_tickets() from public, anon, authenticated;

-- 내 이벤트 현황: 출석 티켓 칸 추가 (event_days: 이벤트 기간 출석 일수, attend_tickets: 그걸로 받은 티켓)
create or replace function public.my_referral_status()
returns json
language sql
stable
security definer set search_path = ''
as $$
  with me as (select auth.uid() as uid),
  mine as (
    select r.referred,
      (select count(*) from public.attendance a where a.user_id = r.referred and a.day <= date '2026-11-29') as days
    from public.referrals r, me where r.referrer = me.uid
  ),
  up as (
    select r.referrer, p.nickname,
      (select count(*) from public.attendance a, me where a.user_id = me.uid and a.day <= date '2026-11-29') as days
    from public.referrals r join public.profiles p on p.id = r.referrer, me
    where r.referred = me.uid
  ),
  ev as (
    select count(*)::integer as d from public.attendance a, me
    where a.user_id = me.uid and a.day between date '2026-11-14' and date '2026-11-29'
  )
  select json_build_object(
    'invited', (select count(*) from mine),
    'confirmed', (select count(*) from mine where days >= 3),
    'referred_by', (select nickname from up),
    'my_days', coalesce((select days from up), 0),
    'event_days', (select d from ev),
    'attend_tickets', (select d / 3 from ev),
    'tickets', least((select count(*) from mine where days >= 3), 10) * 2
               + coalesce((select case when days >= 3 then 1 else 0 end from up), 0)
               + (select d / 3 from ev),
    'can_claim', not exists (select 1 from up)
      and now() < timestamptz '2026-11-30 00:00:00+09'
      and coalesce((select u.created_at >= timestamptz '2026-11-14 00:00:00+09'
                      and u.created_at >= now() - interval '7 days'
                    from auth.users u, me where u.id = me.uid), false)
  )
  from me where me.uid is not null;
$$;
revoke execute on function public.my_referral_status() from public, anon;
grant execute on function public.my_referral_status() to authenticated;
