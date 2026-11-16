-- 친구 초대 이벤트 연장(~12/13) + 갤러리 일일 퀘스트 티켓 (0053 다음에 실행). 여러 번 실행해도 안전합니다.
-- - 마감: 11/29 → 12/13 (코드 넣기·X 공유 인증·출석 티켓·초대 확정 모두)
-- - 일일 퀘스트: 하루(한국 시간)에 다른 사람 글 5개를 추천하면 그날 티켓 1장 (11/14~12/13, 하루 최대 1장)
--   내 글에 누른 추천·비추천은 세지 않음. 추천은 취소할 수 없어서(0002) 얻은 티켓이 사라지지 않음
-- 운영 DB 의 현재 함수(0051·0052 이후)를 바탕으로 날짜와 퀘스트만 바꿈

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
    'shared', exists (select 1 from sh),
    'share_ok', exists (select 1 from sh where not rejected),
    'tickets', least((select count(*) from mine where days >= 1), 10) * 2
               + coalesce((select case when days >= 1 then 1 else 0 end from up), 0)
               + (select d / 3 from ev)
               + (select count(*) from sh where not rejected)
               + (select count(*) from vq where n >= 5),
    'can_claim', not exists (select 1 from up)
      and now() < timestamptz '2026-12-14 00:00:00+09'
      and coalesce((select u.created_at >= timestamptz '2026-11-14 00:00:00+09'
                      and u.created_at >= now() - interval '7 days'
                    from auth.users u, me where u.id = me.uid), false)
  )
  from me where me.uid is not null;
$function$;

CREATE OR REPLACE FUNCTION public.claim_referral(p_code text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  uid uuid := auth.uid();
  joined timestamptz;
  ref uuid;
begin
  if uid is null then
    raise exception '로그인이 필요해요.';
  end if;
  if now() >= timestamptz '2026-12-14 00:00:00+09' then
    return 'closed';
  end if;
  if exists (select 1 from public.referrals where referred = uid) then
    return 'already';
  end if;
  select created_at into joined from auth.users where id = uid;
  if joined is null or joined < timestamptz '2026-11-14 00:00:00+09' or joined < now() - interval '7 days' then
    return 'not_new';
  end if;
  select user_id into ref from public.referral_codes where code = lower(btrim(coalesce(p_code, '')));
  if ref is null then
    return 'invalid';
  end if;
  if ref = uid then
    return 'self';
  end if;
  insert into public.referrals (referred, referrer) values (uid, ref) on conflict do nothing;
  return 'ok';
end;
$function$;

CREATE OR REPLACE FUNCTION public.submit_event_share(p_url text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  uid uuid := auth.uid();
  u text := btrim(coalesce(p_url, ''));
  m text[];
begin
  if uid is null then
    raise exception '로그인이 필요해요.';
  end if;
  if now() >= timestamptz '2026-12-14 00:00:00+09' then
    return 'closed';
  end if;
  if public.is_banned() then
    return 'banned';
  end if;
  if exists (select 1 from public.event_shares where user_id = uid) then
    return 'already';
  end if;
  m := regexp_match(u, '^https?://(?:www\.|mobile\.)?(?:x|twitter)\.com/([A-Za-z0-9_]{1,15})/status/([0-9]{5,25})(?:[/?#].*)?$');
  if m is null or length(u) > 300 then
    return 'invalid';
  end if;
  if exists (select 1 from public.event_shares where status_id = m[2]) then
    return 'duplicate';
  end if;
  insert into public.event_shares (user_id, url, status_id)
  values (uid, 'https://x.com/' || m[1] || '/status/' || m[2], m[2])
  on conflict do nothing;
  return 'ok';
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_referral_list()
 RETURNS TABLE(referrer_id uuid, referrer text, referred_id uuid, referred text, joined_at timestamp with time zone, claimed_at timestamp with time zone, days integer, confirmed boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_admin() then
    raise exception '운영자만 볼 수 있어요.';
  end if;
  return query
    select r.referrer, a.nickname, r.referred, b.nickname, u.created_at, r.created_at, d.n, d.n >= 1
    from public.referrals r
    join public.profiles a on a.id = r.referrer
    join public.profiles b on b.id = r.referred
    left join auth.users u on u.id = r.referred
    cross join lateral (
      select count(*)::integer as n from public.attendance x where x.user_id = r.referred and x.day <= date '2026-12-13'
    ) d
    order by r.created_at desc;
end;
$function$;
