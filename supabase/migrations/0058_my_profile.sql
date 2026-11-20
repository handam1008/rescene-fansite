-- 로그인한 회원 본인 정보 한 번에: 공개 프로필 칸 + 이용 제한(기간·사유)
-- 서버가 페이지마다 profiles 조회와 my_ban 을 따로 부르던 것을 한 번으로 줄임 (getCurrentUser).
-- 여러 번 실행해도 안전합니다.

create or replace function public.my_profile()
returns json
language sql
stable
security definer set search_path = ''
as $$
  select json_build_object(
    'id', p.id,
    'nickname', p.nickname,
    'created_at', p.created_at,
    'is_admin', p.is_admin,
    'collected_count', p.collected_count,
    'contributed_count', p.contributed_count,
    'contributor_rank', p.contributor_rank,
    'nickname_set', p.nickname_set,
    'quiz_rank', p.quiz_rank,
    'quiz_rank_week', p.quiz_rank_week,
    'quiz_fame', p.quiz_fame,
    'exp', p.exp,
    'country', p.country,
    'banned_until', p.banned_until,
    'ban_reason', p.ban_reason
  )
  from public.profiles p
  where p.id = auth.uid();
$$;
revoke execute on function public.my_profile() from public, anon;
grant execute on function public.my_profile() to authenticated;
