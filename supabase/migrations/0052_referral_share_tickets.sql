-- 친구 초대 이벤트 보강 (0049·0050·0051 다음에 실행). 여러 번 실행해도 안전합니다.
-- 1) X(트위터) 공유 인증 티켓: 이벤트 글을 X 에 올리고 그 글 주소를 넣으면 티켓 1장 (1인 1회).
--    운영자가 확인해서 가짜·삭제된 글이면 무효 처리할 수 있어요 (무효면 티켓 빠짐).
-- 2) 초대 확정 조건 완화: 초대받은 회원이 11/29까지 출석 3일 → 출석 1일이면 확정.

create table if not exists public.event_shares (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  url text not null,
  status_id text not null unique check (status_id ~ '^[0-9]{5,25}$'),
  rejected boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.event_shares enable row level security;
revoke all on public.event_shares from anon, authenticated;

-- 공유 인증 넣기. 결과: ok / already / invalid / duplicate / closed / banned
create or replace function public.submit_event_share(p_url text)
returns text
language plpgsql
security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  u text := btrim(coalesce(p_url, ''));
  m text[];
begin
  if uid is null then
    raise exception '로그인이 필요해요.';
  end if;
  if now() >= timestamptz '2026-11-30 00:00:00+09' then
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
$$;
revoke execute on function public.submit_event_share(text) from public, anon;
grant execute on function public.submit_event_share(text) to authenticated;

-- 운영자: 공유 인증 목록
create or replace function public.admin_event_shares()
returns table (user_id uuid, nickname text, url text, rejected boolean, created_at timestamptz)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception '운영자만 볼 수 있어요.';
  end if;
  return query
    select s.user_id, p.nickname, s.url, s.rejected, s.created_at
    from public.event_shares s join public.profiles p on p.id = s.user_id
    order by s.created_at desc;
end;
$$;
revoke execute on function public.admin_event_shares() from public, anon;
grant execute on function public.admin_event_shares() to authenticated;

-- 운영자: 공유 인증 무효/되살리기
create or replace function public.admin_set_share_rejected(p_user uuid, p_rejected boolean)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception '운영자만 할 수 있어요.';
  end if;
  update public.event_shares set rejected = coalesce(p_rejected, true) where user_id = p_user;
end;
$$;
revoke execute on function public.admin_set_share_rejected(uuid, boolean) from public, anon;
grant execute on function public.admin_set_share_rejected(uuid, boolean) to authenticated;

-- 회원별 티켓: 초대 확정 1일, 공유 티켓 추가
create or replace function public.referral_tickets()
returns table (user_id uuid, nickname text, tickets integer, invited integer)
language sql
stable
security definer set search_path = ''
as $$
  with conf as (
    select r.referred, r.referrer
    from public.referrals r
    where exists (select 1 from public.attendance a where a.user_id = r.referred and a.day <= date '2026-11-29')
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
    union all
    select s.user_id, 1, 0 from public.event_shares s where not s.rejected
  )
  select p.id, p.nickname, sum(t.tk)::integer, sum(t.invited)::integer
  from t join public.profiles p on p.id = t.uid
  where not p.is_admin and not coalesce(p.banned_until > now(), false)
  group by p.id, p.nickname;
$$;
revoke execute on function public.referral_tickets() from public, anon, authenticated;

-- 내 이벤트 현황: 확정 1일, 공유 칸 추가 (shared: 인증 넣었는지, share_ok: 무효 아닌지)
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
    'shared', exists (select 1 from sh),
    'share_ok', exists (select 1 from sh where not rejected),
    'tickets', least((select count(*) from mine where days >= 1), 10) * 2
               + coalesce((select case when days >= 1 then 1 else 0 end from up), 0)
               + (select d / 3 from ev)
               + (select count(*) from sh where not rejected),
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

-- 운영자 초대 기록: 확정 기준 1일
create or replace function public.admin_referral_list()
returns table (
  referrer_id uuid, referrer text, referred_id uuid, referred text,
  joined_at timestamptz, claimed_at timestamptz, days integer, confirmed boolean
)
language plpgsql
stable
security definer set search_path = ''
as $$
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
      select count(*)::integer as n from public.attendance x where x.user_id = r.referred and x.day <= date '2026-11-29'
    ) d
    order by r.created_at desc;
end;
$$;
revoke execute on function public.admin_referral_list() from public, anon;
grant execute on function public.admin_referral_list() to authenticated;
