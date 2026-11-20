-- 리센느 수능 등급 기준 조정: 1등급을 10위까지로 (참여 250명 기준 수능 비율)
-- 1등급 1~10위(4%), 2등급 11~27위(11%), 3등급 28~57위(23%). 같은 점수면 먼저 낸 사람이 위 (0059 와 같음)
-- 티켓 계산(referral_tickets·my_referral_status)·EXP 지급은 이 함수를 그대로 쓰니 같이 바뀜. 여러 번 실행해도 안전합니다.

create or replace function public.suneung_standings()
returns table (user_id uuid, nickname text, country text, score smallint, pos integer, grade integer, created_at timestamptz)
language sql
stable
security definer set search_path = ''
as $$
  select x.user_id, x.nickname, x.country, x.score, x.pos,
    case when x.pos <= 10 then 1 when x.pos <= 27 then 2 when x.pos <= 57 then 3 end,
    x.created_at
  from (
    select s.user_id, p.nickname, p.country, s.score, s.created_at,
      (row_number() over (order by s.score desc, s.created_at))::integer as pos
    from public.suneung_submissions s join public.profiles p on p.id = s.user_id
    where not p.is_admin and not coalesce(p.banned_until > now(), false)
  ) x;
$$;
revoke execute on function public.suneung_standings() from public, anon, authenticated;
