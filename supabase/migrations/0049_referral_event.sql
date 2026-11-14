-- 추천인 티켓 이벤트 (제나·미나미 생일 기념 앨범 추첨, 2026-11-14 ~ 11-29)
-- 회원마다 추천 코드(6자리)를 만들고, 새로 가입한 회원이 그 코드를 넣으면 누가 초대했는지 기록해요.
-- 티켓: 초대받은 회원이 11/29까지 출석 3일을 채우면 확정. 초대한 사람 2장, 초대받은 사람 1장.
-- 티켓이 많을수록 추첨 확률이 올라가요. 한 사람이 받을 수 있는 초대 티켓은 10명분까지.
-- 여러 번 실행해도 안전합니다.

create table if not exists public.referral_codes (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  code text not null unique check (code ~ '^[0-9a-f]{6}$'),
  created_at timestamptz not null default now()
);
alter table public.referral_codes enable row level security;
revoke all on public.referral_codes from anon, authenticated;

create table if not exists public.referrals (
  referred uuid primary key references public.profiles (id) on delete cascade,
  referrer uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (referred <> referrer)
);
create index if not exists referrals_referrer_idx on public.referrals (referrer);
alter table public.referrals enable row level security;
revoke all on public.referrals from anon, authenticated;

-- 내 추천 코드 (없으면 새로 만듦)
create or replace function public.my_referral_code()
returns text
language plpgsql
security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  c text;
begin
  if uid is null then
    raise exception '로그인이 필요해요.';
  end if;
  select code into c from public.referral_codes where user_id = uid;
  while c is null loop
    c := substr(md5(random()::text || clock_timestamp()::text || uid::text), 1, 6);
    insert into public.referral_codes (user_id, code) values (uid, c) on conflict do nothing;
    select code into c from public.referral_codes where user_id = uid;
  end loop;
  return c;
end;
$$;
revoke execute on function public.my_referral_code() from public, anon;
grant execute on function public.my_referral_code() to authenticated;

-- 추천 코드 넣기: 이벤트 기간에 새로 가입한 회원만, 가입 후 7일 안에, 한 번만
-- 결과: ok / already / self / invalid / not_new / closed
create or replace function public.claim_referral(p_code text)
returns text
language plpgsql
security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  joined timestamptz;
  ref uuid;
begin
  if uid is null then
    raise exception '로그인이 필요해요.';
  end if;
  if now() >= timestamptz '2026-11-30 00:00:00+09' then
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
$$;
revoke execute on function public.claim_referral(text) from public, anon;
grant execute on function public.claim_referral(text) to authenticated;

-- 회원별 티켓 (확정분만). 초대받은 회원이 11/29까지 출석 3일 이상이면 확정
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
  t as (
    select uid, n * 2 as tk, n as invited from inv
    union all
    select referred, 1, 0 from conf
  )
  select p.id, p.nickname, sum(t.tk)::integer, sum(t.invited)::integer
  from t join public.profiles p on p.id = t.uid
  where not p.is_admin and not coalesce(p.banned_until > now(), false)
  group by p.id, p.nickname;
$$;
revoke execute on function public.referral_tickets() from public, anon, authenticated;

-- 공개 순위 (닉네임·티켓·초대 수)
create or replace function public.referral_board(p_limit integer default 10)
returns table (user_id uuid, nickname text, tickets integer, invited integer)
language sql
stable
security definer set search_path = ''
as $$
  select * from public.referral_tickets()
  order by tickets desc, invited desc, nickname
  limit least(greatest(coalesce(p_limit, 10), 1), 50);
$$;
revoke execute on function public.referral_board(integer) from public;
grant execute on function public.referral_board(integer) to anon, authenticated;

-- 내 이벤트 현황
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
  )
  select json_build_object(
    'invited', (select count(*) from mine),
    'confirmed', (select count(*) from mine where days >= 3),
    'referred_by', (select nickname from up),
    'my_days', coalesce((select days from up), 0),
    'tickets', least((select count(*) from mine where days >= 3), 10) * 2
               + coalesce((select case when days >= 3 then 1 else 0 end from up), 0),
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

-- 운영자 추첨: 티켓 수만큼 확률이 올라가는 가중 추첨 (Efraimidis–Spirakis)
create or replace function public.admin_referral_draw(p_winners integer default 2)
returns table (user_id uuid, nickname text, tickets integer)
language plpgsql
volatile
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception '운영자만 추첨할 수 있어요.';
  end if;
  return query
    select t.user_id, t.nickname, t.tickets
    from public.referral_tickets() t
    where t.tickets > 0
    order by power(random(), 1.0 / t.tickets) desc
    limit least(greatest(coalesce(p_winners, 2), 1), 10);
end;
$$;
revoke execute on function public.admin_referral_draw(integer) from public, anon;
grant execute on function public.admin_referral_draw(integer) to authenticated;
