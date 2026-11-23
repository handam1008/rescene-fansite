-- 오늘의 투표: 실수로 누른 "했어요" 체크 되돌리기
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0035 를 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 오늘(한국 시간) 체크한 것만 되돌릴 수 있음. 그 체크로 받은 경험치(+5)는 회수.
-- 오늘 체크가 하나도 안 남으면 오늘 연속 기록과 7일 보너스(+30)도 회수 → 다시 체크하면 그대로 다시 받음.

create or replace function public.uncheck_vote(p_vote text)
returns table (streak integer, lost integer)
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  d date := (now() at time zone 'Asia/Seoul')::date;
  n integer;
  amt integer;
  l integer := 0;
begin
  if me is null then
    raise exception 'login required';
  end if;
  delete from public.vote_checks c where c.user_id = me and c.day = d and c.vote_id = p_vote;
  get diagnostics n = row_count;
  if n = 0 then
    return query select coalesce(
      (select v.streak from public.vote_days v where v.user_id = me and v.day = d),
      (select v.streak from public.vote_days v where v.user_id = me and v.day = d - 1),
      0), 0;
    return;
  end if;

  -- 이 체크로 받은 경험치 회수
  delete from public.exp_events e
   where e.kind = 'vote' and e.ref = me::text || ':' || d::text || ':' || p_vote and e.user_id = me
  returning e.amount into amt;
  if amt is not null then
    l := l + amt;
  end if;

  -- 오늘 체크가 하나도 안 남으면 오늘 연속 기록·보너스도 회수
  if not exists (select 1 from public.vote_checks c where c.user_id = me and c.day = d) then
    delete from public.vote_days v where v.user_id = me and v.day = d;
    amt := null;
    delete from public.exp_events e
     where e.kind = 'vote_streak' and e.ref = me::text || ':' || d::text and e.user_id = me
    returning e.amount into amt;
    if amt is not null then
      l := l + amt;
    end if;
  end if;

  if l > 0 then
    update public.profiles p set exp = greatest(0, p.exp - l) where p.id = me;
  end if;
  return query select coalesce(
    (select v.streak from public.vote_days v where v.user_id = me and v.day = d),
    (select v.streak from public.vote_days v where v.user_id = me and v.day = d - 1),
    0), l;
end;
$$;
revoke execute on function public.uncheck_vote(text) from public, anon;
grant execute on function public.uncheck_vote(text) to authenticated;
