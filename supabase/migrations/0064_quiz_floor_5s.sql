-- 퀴즈 랭킹 기록 기준 완화 (2026-11-26 운영자 요청)
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다. 0038 다음, 여러 번 실행해도 안전합니다.
--
-- 사람 최고 기록이 6초 안쪽(10/10 · 5.4초)까지 내려와서 0038 기준(맞힌 문제당 0.6초)에 진짜 기록이 막힘:
--   1) 기준을 맞힌 문제당 0.6초 → 0.5초로 (10문제면 5초. 11/3 매크로는 1~5초)
--   2) "1분에 3판" 제한 없앰 (하루 50판 제한은 그대로)
--   3) 그동안 0.6초 기준에 막혔던 오늘도난까엉이 님 11/25 기록 5개를 quiz_games 기록에서 되살림
--      (같은 구간의 11/3 기록은 매크로라 되살리지 않음)

create or replace function public.submit_quiz_score(p_score int, p_ms int, p_mode text, p_won boolean default null)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  nick text;
begin
  if me is null then
    raise exception 'login required';
  end if;
  if public.is_banned() then
    raise exception 'banned';
  end if;
  if p_ms is null or p_score is null or p_ms < 500 * greatest(p_score, 1) then
    raise exception 'too fast';
  end if;
  if (select count(*) from public.quiz_scores q where q.user_id = me and q.created_at > now() - interval '1 day') >= 50 then
    raise exception 'quiz score limit';
  end if;
  select coalesce(nullif(btrim(p.nickname), ''), '리마인') into nick from public.profiles p where p.id = me;
  insert into public.quiz_scores (user_id, name, score, ms, mode, won)
  values (me, left(coalesce(nick, '리마인'), 12), p_score, p_ms, p_mode, case when p_mode = 'duel' then p_won end);
end;
$$;
revoke execute on function public.submit_quiz_score(int, int, text, boolean) from public, anon;
grant execute on function public.submit_quiz_score(int, int, text, boolean) to authenticated;

-- 막혔던 기록 되살리기 (quiz_games id 로 콕 집어서, 이미 있으면 건너뜀)
insert into public.quiz_scores (user_id, name, score, ms, mode, created_at)
select g.user_id, g.name, g.score, g.ms, g.mode, g.created_at
from public.quiz_games g
where g.id in (3384, 3388, 3391, 3393, 3394)
  and g.user_id is not null
  and g.ms >= 500 * g.score
  and not exists (
    select 1 from public.quiz_scores s
    where s.user_id = g.user_id and s.ms = g.ms and s.score = g.score and s.created_at = g.created_at
  );
