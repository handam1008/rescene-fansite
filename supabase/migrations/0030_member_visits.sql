-- 회원 재방문: 로그인한 회원이 사이트에 온 날(한국 시간)을 하루 한 줄씩 기록
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0029 를 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 날짜만 저장 (몇 시에 무슨 페이지를 봤는지는 저장하지 않음). 탈퇴하면 같이 지워짐.
-- 이 기능 전의 날짜는 남아 있는 활동 기록(글·댓글·추천·퀴즈·포카 인증·문의)으로 채움.

create table if not exists public.member_visit_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
create index if not exists member_visit_days_day_idx on public.member_visit_days (day);

alter table public.member_visit_days enable row level security;

-- 오늘 왔다고 기록 (로그인 안 했으면 아무것도 안 함)
create or replace function public.record_member_visit()
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  insert into public.member_visit_days (user_id, day)
  values (auth.uid(), (now() at time zone 'Asia/Seoul')::date)
  on conflict do nothing;
end;
$$;
revoke execute on function public.record_member_visit() from public, anon;
grant execute on function public.record_member_visit() to authenticated;

-- 지난 활동 기록으로 채우기 (가입한 날 포함)
insert into public.member_visit_days (user_id, day)
select distinct a.user_id, (a.created_at at time zone 'Asia/Seoul')::date
from (
  select id as user_id, created_at from public.profiles
  union all select user_id, created_at from public.posts
  union all select user_id, created_at from public.comments
  union all select user_id, created_at from public.post_votes
  union all select user_id, created_at from public.post_reports
  union all select user_id, created_at from public.quiz_scores
  union all select user_id, created_at from public.quiz_games where user_id is not null
  union all select user_id, created_at from public.photocard_collections
  union all select user_id, created_at from public.inquiries
) a
join public.profiles p on p.id = a.user_id
on conflict do nothing;

-- 운영자: 회원별 방문한 날 수
create or replace function public.admin_member_visits(p_limit integer default 100)
returns table (user_id uuid, nickname text, days integer, first_day date, last_day date, joined_at timestamptz)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return query
    select p.id, p.nickname, count(v.day)::integer, min(v.day), max(v.day), p.created_at
    from public.profiles p
    left join public.member_visit_days v on v.user_id = p.id
    group by p.id
    order by 3 desc, 5 desc nulls last
    limit least(greatest(coalesce(p_limit, 100), 1), 1000);
end;
$$;
revoke execute on function public.admin_member_visits(integer) from public, anon;
grant execute on function public.admin_member_visits(integer) to authenticated;
