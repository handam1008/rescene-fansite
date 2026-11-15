-- 운영자 화면 '이벤트' 탭: 친구 초대 기록 전체와 이벤트 숫자 (0049 다음에 실행). 여러 번 실행해도 안전합니다.

-- 초대 기록: 누가 누구를 초대했는지, 초대받은 회원의 출석 일수(11/29까지)와 확정 여부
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
    select r.referrer, a.nickname, r.referred, b.nickname, u.created_at, r.created_at, d.n, d.n >= 3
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

-- 이벤트 숫자: 초대 링크를 만든 회원 수, 이벤트 기간 새 가입자 수
create or replace function public.admin_referral_stats()
returns json
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception '운영자만 볼 수 있어요.';
  end if;
  return json_build_object(
    'codes', (select count(*) from public.referral_codes),
    'new_users', (select count(*) from auth.users where created_at >= timestamptz '2026-11-14 00:00:00+09')
  );
end;
$$;
revoke execute on function public.admin_referral_stats() from public, anon;
grant execute on function public.admin_referral_stats() to authenticated;

-- 운영자용 전체 티켓 목록 (추첨 대상 확인)
create or replace function public.admin_referral_tickets()
returns table (user_id uuid, nickname text, tickets integer, invited integer)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception '운영자만 볼 수 있어요.';
  end if;
  return query select * from public.referral_tickets() t order by t.tickets desc, t.invited desc;
end;
$$;
revoke execute on function public.admin_referral_tickets() from public, anon;
grant execute on function public.admin_referral_tickets() to authenticated;
