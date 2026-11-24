-- 리센느 수능 조기 마감: 운영자 요청으로 2026-11-24 14:00(한국 시간)에 응시 마감 (원래 12/13 23:59)
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다. 0059·0060 다음, 여러 번 실행해도 안전합니다.
-- 1) submit_suneung 마감 시각만 바꿈 (나머지는 0059 와 같음)
-- 2) 마감 뒤에만 정답을 누구나 볼 수 있는 suneung_answer_key() (마감 전에는 빈 결과)
-- 등급 티켓은 suneung_standings 로 계속 자동 계산, EXP 는 admin_award_suneung_exp() 로 지급 (0059)

create or replace function public.submit_suneung(p_answers text)
returns json
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  a text := btrim(coalesce(p_answers, ''));
  sc integer;
  ok integer;
begin
  if me is null then
    raise exception 'login required';
  end if;
  if public.is_banned() then
    raise exception 'banned';
  end if;
  if now() >= timestamptz '2026-11-24 14:00:00+09' then
    raise exception 'closed';
  end if;
  if exists (select 1 from public.suneung_submissions s where s.user_id = me) then
    raise exception 'already';
  end if;
  if a !~ '^[1-5]{20}$' then
    raise exception 'bad answers';
  end if;
  select coalesce(sum(k.points) filter (where substr(a, k.q, 1)::smallint = k.answer), 0),
         count(*) filter (where substr(a, k.q, 1)::smallint = k.answer)
    into sc, ok
  from public.suneung_key k;
  insert into public.suneung_submissions (user_id, answers, score, correct) values (me, a, sc, ok);
  return json_build_object('score', sc, 'correct', ok);
end;
$$;
revoke execute on function public.submit_suneung(text) from public, anon;
grant execute on function public.submit_suneung(text) to authenticated;

create or replace function public.suneung_answer_key()
returns table (q smallint, answer smallint, points smallint)
language sql
stable
security definer set search_path = ''
as $$
  select k.q, k.answer, k.points
  from public.suneung_key k
  where now() >= timestamptz '2026-11-24 14:00:00+09'
  order by k.q;
$$;
revoke execute on function public.suneung_answer_key() from public;
grant execute on function public.suneung_answer_key() to anon, authenticated;
