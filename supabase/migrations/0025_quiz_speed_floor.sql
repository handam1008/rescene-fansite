-- 퀴즈 랭킹 "너무 빠른 기록" 기준 낮추기 + 그 기준 때문에 빠진 기록 되살리기
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0024 를 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 처음엔 "10문제를 8초 안에는 못 푼다"고 봤는데, 실제로 7초대에 푸는 회원이 나와서 기록이 저장되지 않았음.
-- 이제는 맞힌 문제 하나에 0.5초(10문제면 5초)보다 빠를 때만 막음.

alter table public.quiz_scores drop constraint if exists quiz_scores_ms_check;
alter table public.quiz_scores add constraint quiz_scores_ms_check check (ms between 0 and 150000);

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

-- 예전 기준(8초) 때문에 빠진 회원 기록을 대전 기록(0021)에서 되살림 (같은 기록이 이미 있으면 건너뜀)
insert into public.quiz_scores (user_id, name, score, ms, mode, won, created_at)
select g.user_id, left(coalesce(nullif(btrim(p.nickname), ''), '리마인'), 12), g.score, g.ms, g.mode,
       case when g.mode = 'duel' and g.opponent is distinct from '🤖 AI' and g.result in ('win', 'lose', 'draw', 'forfeit') then g.result in ('win', 'forfeit') end,
       g.created_at
from public.quiz_games g
join public.profiles p on p.id = g.user_id
where g.ms < 8000
  and g.score > 0
  and g.ms >= 500 * g.score
  and not exists (
    select 1 from public.quiz_scores q
    where q.user_id = g.user_id and q.score = g.score and q.ms = g.ms
      and q.created_at between g.created_at - interval '1 minute' and g.created_at + interval '1 minute'
  );
