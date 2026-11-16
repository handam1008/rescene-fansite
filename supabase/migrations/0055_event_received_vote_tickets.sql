-- 친구 초대 이벤트: 받은 추천 티켓 추가 (0054 다음에 실행). 여러 번 실행해도 안전합니다.
-- 11/14~12/13 에 다른 사람이 내 글에 누른 추천 5개마다 티켓 1장 (누적, 1인 최대 10장 = 추천 50개).
-- 내 글에 내가 누른 추천은 세지 않음. 부계정 몰아주기를 막으려고 상한을 둠

CREATE OR REPLACE FUNCTION public.referral_tickets()
 RETURNS TABLE(user_id uuid, nickname text, tickets integer, invited integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with conf as (
    select r.referred, r.referrer
    from public.referrals r
    where exists (select 1 from public.attendance a where a.user_id = r.referred and a.day <= date '2026-12-13')
  ),
  inv as (
    select referrer as uid, least(count(*), 10)::integer as n from conf group by referrer
  ),
  att as (
    select a.user_id as uid, (count(*) / 3)::integer as n
    from public.attendance a
    where a.day between date '2026-11-14' and date '2026-12-13'
    group by a.user_id
    having count(*) >= 3
  ),
  vq as (
    -- 갤러리 일일 퀘스트: 하루(한국 시간)에 다른 사람 글 5개를 추천하면 그날 1장
    select x.uid, count(*)::integer as n from (
      select v.user_id as uid, (v.created_at at time zone 'Asia/Seoul')::date as d
      from public.post_votes v join public.posts po on po.id = v.post_id
      where v.value = 1 and po.user_id <> v.user_id
        and (v.created_at at time zone 'Asia/Seoul')::date between date '2026-11-14' and date '2026-12-13'
      group by 1, 2
      having count(distinct v.post_id) >= 5
    ) x group by x.uid
  ),
  rv as (
    -- 받은 추천: 11/14~12/13 에 다른 사람이 내 글에 누른 추천 5개마다 1장 (최대 10장, 누적)
    select po.user_id as uid, least(count(*) / 5, 10)::integer as n
    from public.post_votes v join public.posts po on po.id = v.post_id
    where v.value = 1 and v.user_id <> po.user_id
      and (v.created_at at time zone 'Asia/Seoul')::date between date '2026-11-14' and date '2026-12-13'
    group by po.user_id
  ),
  t as (
    select uid, n * 2 as tk, n as invited from inv
    union all
    select referred, 1, 0 from conf
    union all
    select uid, n, 0 from att
    union all
    select s.user_id, 1, 0 from public.event_shares s where not s.rejected
    union all
    select uid, n, 0 from vq
    union all
    select uid, n, 0 from rv where n > 0
  )
  select p.id, p.nickname, sum(t.tk)::integer, sum(t.invited)::integer
  from t join public.profiles p on p.id = t.uid
  where not p.is_admin and not coalesce(p.banned_until > now(), false)
  group by p.id, p.nickname;
$function$;

CREATE OR REPLACE FUNCTION public.my_referral_status()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with me as (select auth.uid() as uid),
  mine as (
    select r.referred,
      (select count(*) from public.attendance a where a.user_id = r.referred and a.day <= date '2026-12-13') as days
    from public.referrals r, me where r.referrer = me.uid
  ),
  up as (
    select r.referrer, p.nickname,
      (select count(*) from public.attendance a, me where a.user_id = me.uid and a.day <= date '2026-12-13') as days
    from public.referrals r join public.profiles p on p.id = r.referrer, me
    where r.referred = me.uid
  ),
  ev as (
    select count(*)::integer as d from public.attendance a, me
    where a.user_id = me.uid and a.day between date '2026-11-14' and date '2026-12-13'
  ),
  vq as (
    select (v.created_at at time zone 'Asia/Seoul')::date as d, count(distinct v.post_id)::integer as n
    from public.post_votes v join public.posts po on po.id = v.post_id, me
    where v.user_id = me.uid and v.value = 1 and po.user_id <> me.uid
      and (v.created_at at time zone 'Asia/Seoul')::date between date '2026-11-14' and date '2026-12-13'
    group by 1
  ),
  rv as (
    select count(*)::integer as n
    from public.post_votes v join public.posts po on po.id = v.post_id, me
    where po.user_id = me.uid and v.value = 1 and v.user_id <> me.uid
      and (v.created_at at time zone 'Asia/Seoul')::date between date '2026-11-14' and date '2026-12-13'
  ),
  sh as (
    select s.rejected from public.event_shares s, me where s.user_id = me.uid
  )
  select json_build_object(
    'invited', (select count(*) from mine),
    'confirmed', (select count(*) from mine where days >= 1),
    'referred_by', (select nickname from up),
    'my_days', coalesce((select days from up), 0),
    'event_days', (select d from ev),
    'attend_tickets', (select d / 3 from ev),
    'vote_tickets', (select count(*)::integer from vq where n >= 5),
    'today_votes', coalesce((select n from vq where d = (now() at time zone 'Asia/Seoul')::date), 0),
    'received_votes', (select n from rv),
    'recv_tickets', least((select n from rv) / 5, 10),
    'shared', exists (select 1 from sh),
    'share_ok', exists (select 1 from sh where not rejected),
    'tickets', least((select count(*) from mine where days >= 1), 10) * 2
               + coalesce((select case when days >= 1 then 1 else 0 end from up), 0)
               + (select d / 3 from ev)
               + (select count(*) from sh where not rejected)
               + (select count(*) from vq where n >= 5)
               + least((select n from rv) / 5, 10),
    'can_claim', not exists (select 1 from up)
      and now() < timestamptz '2026-12-14 00:00:00+09'
      and coalesce((select u.created_at >= timestamptz '2026-11-14 00:00:00+09'
                      and u.created_at >= now() - interval '7 days'
                    from auth.users u, me where u.id = me.uid), false)
  )
  from me where me.uid is not null;
$function$;
