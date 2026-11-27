-- 앨범 이벤트: 받은 추천 티켓 규칙 바꾸기 (2026-11-27 운영자 요청). 0055·0059 다음, 여러 번 실행해도 안전합니다.
-- 11/14~11/26 에 받은 추천: 지금처럼 5개마다 1장, 최대 10장 (이미 받은 티켓 그대로)
-- 11/27~12/13: 하루에 받은 추천 5개마다 1장, 하루 최대 2장 (총 상한 없음) → 매일 글 쓰는 사람에게 유리
-- my_referral_status 에 today_received(오늘 받은 추천 수) 추가. 나머지는 0059 버전 그대로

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
    -- 받은 추천 (0066): 11/14~11/26 은 추천 5개마다 1장(최대 10장, 누적),
    -- 11/27~12/13 은 하루에 받은 추천 5개마다 1장, 하루 최대 2장 (총 상한 없음)
    select x.uid, sum(x.n)::integer as n from (
      select po.user_id as uid, least(count(*) / 5, 10)::integer as n
      from public.post_votes v join public.posts po on po.id = v.post_id
      where v.value = 1 and v.user_id <> po.user_id
        and (v.created_at at time zone 'Asia/Seoul')::date between date '2026-11-14' and date '2026-11-26'
      group by po.user_id
      union all
      select po.user_id, least(count(*) / 5, 2)::integer
      from public.post_votes v join public.posts po on po.id = v.post_id
      where v.value = 1 and v.user_id <> po.user_id
        and (v.created_at at time zone 'Asia/Seoul')::date between date '2026-11-27' and date '2026-12-13'
      group by po.user_id, (v.created_at at time zone 'Asia/Seoul')::date
    ) x group by x.uid
  ),
  sn as (
    -- 리센느 수능 (0059): 1등급 5장 · 2등급 3장 · 3등급 1장 (지금 순위 기준, 12/13 마감 때 확정)
    select s.user_id as uid, case s.grade when 1 then 5 when 2 then 3 when 3 then 1 end as n
    from public.suneung_standings() s where s.grade is not null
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
    union all
    select uid, n, 0 from sn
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
  -- 받은 추천 티켓 (0066): 11/26 까지는 5개마다 1장(최대 10장), 11/27 부터는 하루 5개마다 1장 · 하루 최대 2장
  rvo as (
    select count(*)::integer as n
    from public.post_votes v join public.posts po on po.id = v.post_id, me
    where po.user_id = me.uid and v.value = 1 and v.user_id <> me.uid
      and (v.created_at at time zone 'Asia/Seoul')::date between date '2026-11-14' and date '2026-11-26'
  ),
  rvd as (
    select (v.created_at at time zone 'Asia/Seoul')::date as d, count(*)::integer as n
    from public.post_votes v join public.posts po on po.id = v.post_id, me
    where po.user_id = me.uid and v.value = 1 and v.user_id <> me.uid
      and (v.created_at at time zone 'Asia/Seoul')::date between date '2026-11-27' and date '2026-12-13'
    group by 1
  ),
  rvt as (
    select (least((select n from rvo) / 5, 10) + coalesce((select sum(least(n / 5, 2)) from rvd), 0))::integer as n
  ),
  sh as (
    select s.rejected from public.event_shares s, me where s.user_id = me.uid
  ),
  sn as (
    select case s.grade when 1 then 5 when 2 then 3 when 3 then 1 else 0 end as n
    from public.suneung_standings() s, me where s.user_id = me.uid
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
    'recv_tickets', (select n from rvt),
    'today_received', coalesce((select n from rvd where d = (now() at time zone 'Asia/Seoul')::date), 0),
    'suneung_tickets', coalesce((select n from sn), 0),
    'shared', exists (select 1 from sh),
    'share_ok', exists (select 1 from sh where not rejected),
    'tickets', least((select count(*) from mine where days >= 1), 10) * 2
               + coalesce((select case when days >= 1 then 1 else 0 end from up), 0)
               + (select d / 3 from ev)
               + (select count(*) from sh where not rejected)
               + (select count(*) from vq where n >= 5)
               + (select n from rvt)
               + coalesce((select n from sn), 0),
    'can_claim', not exists (select 1 from up)
      and now() < timestamptz '2026-12-14 00:00:00+09'
      and coalesce((select u.created_at >= timestamptz '2026-11-14 00:00:00+09'
                      and u.created_at >= now() - interval '7 days'
                    from auth.users u, me where u.id = me.uid), false)
  )
  from me where me.uid is not null;
$function$;
