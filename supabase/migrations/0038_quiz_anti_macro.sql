-- 퀴즈 매크로(자동 프로그램) 막기
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0037 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 2026-11-03 10문제를 1~5초에 15초 간격으로 수십 판 푼 기록이 나와서:
--   1) 랭킹 기록 기준을 맞힌 문제당 0.5초 → 0.6초로 (10문제면 6초. 사람 최고 기록은 7초대)
--   2) 한 사람이 1분에 랭킹 기록을 3판까지만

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
  if p_ms is null or p_score is null or p_ms < 600 * greatest(p_score, 1) then
    raise exception 'too fast';
  end if;
  if (select count(*) from public.quiz_scores q where q.user_id = me and q.created_at > now() - interval '1 minute') >= 3 then
    raise exception 'too many';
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
