-- 2027학년도 리센느 수능 (/suneung): 팬이 만든 20문항(50점) 모의고사. 한 사람 한 번, 점수 순위·등급
-- 등급은 참여 600명 기준 수능 비율로 순위를 나눔: 1등급 상위 24명(4%), 2등급 25~66위(11%), 3등급 67~138위(23%).
-- 같은 점수면 먼저 낸 사람이 위. 보상: 1등급 티켓 5장 + 500 EXP, 2등급 3장 + 300, 3등급 1장 + 100.
-- 티켓은 앨범 이벤트 티켓 계산(referral_tickets·my_referral_status)에 지금 순위로 바로 반영되고 12/13 마감 때 확정.
-- EXP 는 마감 뒤 운영자가 admin_award_suneung_exp() 한 번 실행해서 줌 (여러 번 눌러도 한 번만).
-- 정답은 suneung_key 테이블에만 있고 아무도 읽을 수 없음(채점은 함수 안에서). 여러 번 실행해도 안전합니다.

create table if not exists public.suneung_key (
  q smallint primary key check (q between 1 and 20),
  answer smallint not null check (answer between 1 and 5),
  points smallint not null check (points in (2, 3))
);
alter table public.suneung_key enable row level security;
revoke all on public.suneung_key from anon, authenticated;

insert into public.suneung_key (q, answer, points) values
  (1, 4, 2), (2, 4, 3), (3, 2, 2), (4, 3, 2), (5, 2, 3),
  (6, 4, 2), (7, 4, 2), (8, 5, 3), (9, 2, 3), (10, 3, 2),
  (11, 2, 2), (12, 5, 3), (13, 1, 2), (14, 2, 3), (15, 4, 3),
  (16, 1, 3), (17, 2, 3), (18, 4, 3), (19, 1, 2), (20, 2, 2)
on conflict (q) do update set answer = excluded.answer, points = excluded.points;

create table if not exists public.suneung_submissions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  answers text not null check (answers ~ '^[1-5]{20}$'),
  score smallint not null,
  correct smallint not null,
  created_at timestamptz not null default now()
);
create index if not exists suneung_submissions_rank_idx on public.suneung_submissions (score desc, created_at);
alter table public.suneung_submissions enable row level security;
drop policy if exists "read own suneung" on public.suneung_submissions;
create policy "read own suneung" on public.suneung_submissions for select to authenticated using (auth.uid() = user_id);
revoke insert, update, delete, truncate, references, trigger on public.suneung_submissions from anon, authenticated;
revoke select on public.suneung_submissions from anon;

-- 순위·등급 (운영자·이용 제한 중인 회원 제외)
create or replace function public.suneung_standings()
returns table (user_id uuid, nickname text, country text, score smallint, pos integer, grade integer, created_at timestamptz)
language sql
stable
security definer set search_path = ''
as $$
  select x.user_id, x.nickname, x.country, x.score, x.pos,
    case when x.pos <= 24 then 1 when x.pos <= 66 then 2 when x.pos <= 138 then 3 end,
    x.created_at
  from (
    select s.user_id, p.nickname, p.country, s.score, s.created_at,
      (row_number() over (order by s.score desc, s.created_at))::integer as pos
    from public.suneung_submissions s join public.profiles p on p.id = s.user_id
    where not p.is_admin and not coalesce(p.banned_until > now(), false)
  ) x;
$$;
revoke execute on function public.suneung_standings() from public, anon, authenticated;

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
  if now() >= timestamptz '2026-12-14 00:00:00+09' then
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

-- 내 성적: 점수·맞은 개수·순위·등급·응시자 수 (안 봤으면 응시자 수만)
create or replace function public.my_suneung()
returns json
language sql
stable
security definer set search_path = ''
as $$
  select json_build_object(
    'score', s.score, 'correct', s.correct, 'pos', st.pos, 'grade', st.grade,
    'total', (select count(*) from public.suneung_standings())
  )
  from public.suneung_submissions s
  left join public.suneung_standings() st on st.user_id = s.user_id
  where s.user_id = auth.uid()
  union all
  select json_build_object('total', (select count(*) from public.suneung_standings()))
  where not exists (select 1 from public.suneung_submissions s where s.user_id = auth.uid())
  limit 1;
$$;
revoke execute on function public.my_suneung() from public, anon;
grant execute on function public.my_suneung() to authenticated;

-- 공개 순위표
create or replace function public.suneung_ranking(p_limit integer default 50)
returns table (pos integer, nickname text, country text, score smallint, grade integer, total integer)
language sql
stable
security definer set search_path = ''
as $$
  select s.pos, s.nickname, s.country, s.score, s.grade, (count(*) over ())::integer
  from public.suneung_standings() s
  order by s.pos
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;
revoke execute on function public.suneung_ranking(integer) from public;
grant execute on function public.suneung_ranking(integer) to anon, authenticated;

-- EXP 종류에 수능 추가
alter table public.exp_events drop constraint if exists exp_events_kind_check;
alter table public.exp_events add constraint exp_events_kind_check
  check (kind = any (array['attend','streak','liked','post','quiz','admin','proof','pioneer','vote','vote_streak','suneung']));

-- 마감 뒤 운영자가 한 번: 1~3등급에게 EXP (같은 사람에게 두 번 안 줌)
create or replace function public.admin_award_suneung_exp()
returns integer
language plpgsql
security definer set search_path = ''
as $$
declare
  r record;
  n integer := 0;
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  for r in select s.user_id, s.grade from public.suneung_standings() s where s.grade is not null loop
    perform public.add_exp(r.user_id, 'suneung', case r.grade when 1 then 500 when 2 then 300 else 100 end,
      'suneung-2027:' || r.user_id::text, (now() at time zone 'Asia/Seoul')::date);
    n := n + 1;
  end loop;
  return n;
end;
$$;
revoke execute on function public.admin_award_suneung_exp() from public, anon;
grant execute on function public.admin_award_suneung_exp() to authenticated;

-- 앨범 이벤트 티켓 계산에 수능 등급 티켓 더하기
CREATE OR REPLACE FUNCTION public.referral_tickets()
 RETURNS TABLE(user_id uuid, nickname text, tickets integer, invited integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with conf as (
    select r.referred, r.referrer
    from public.referrals r
    where exists (select 1 from public.attendance a where a.user_id = r.referred and a.day <= date '2026-12-13')
  ),
  inv as (
    select referrer as uid, least(count(*), 10)::integer as n from conf group by referrer
  ),
  att as (
    select a.user_id as uid, (count(*) / 3)::integer as n
    from public.attendance a
    where a.day between date '2026-11-14' and date '2026-12-13'
    group by a.user_id
    having count(*) >= 3
  ),
  vq as (
    -- 갤러리 일일 퀘스트: 하루(한국 시간)에 다른 사람 글 5개를 추천하면 그날 1장
    select x.uid, count(*)::integer as n from (
      select v.user_id as uid, (v.created_at at time zone 'Asia/Seoul')::date as d
      from public.post_votes v join public.posts po on po.id = v.post_id
      where v.value = 1 and po.user_id <> v.user_id
        and (v.created_at at time zone 'Asia/Seoul')::date between date '2026-11-14' and date '2026-12-13'
      group by 1, 2
      having count(distinct v.post_id) >= 5
    ) x group by x.uid
  ),
  rv as (
    -- 받은 추천: 11/14~12/13 에 다른 사람이 내 글에 누른 추천 5개마다 1장 (최대 10장, 누적)
    select po.user_id as uid, least(count(*) / 5, 10)::integer as n
    from public.post_votes v join public.posts po on po.id = v.post_id
    where v.value = 1 and v.user_id <> po.user_id
      and (v.created_at at time zone 'Asia/Seoul')::date between date '2026-11-14' and date '2026-12-13'
    group by po.user_id
  ),
  sn as (
    -- 리센느 수능 (0059): 1등급 5장 · 2등급 3장 · 3등급 1장 (지금 순위 기준, 12/13 마감 때 확정)
    select s.user_id as uid, case s.grade when 1 then 5 when 2 then 3 when 3 then 1 end as n
    from public.suneung_standings() s where s.grade is not null
  ),
  t as (
    select uid, n * 2 as tk, n as invited from inv
    union all
    select referred, 1, 0 from conf
    union all
    select uid, n, 0 from att
    union all
    select s.user_id, 1, 0 from public.event_shares s where not s.rejected
    union all
    select uid, n, 0 from vq
    union all
    select uid, n, 0 from rv where n > 0
    union all
    select uid, n, 0 from sn
  )
  select p.id, p.nickname, sum(t.tk)::integer, sum(t.invited)::integer
  from t join public.profiles p on p.id = t.uid
  where not p.is_admin and not coalesce(p.banned_until > now(), false)
  group by p.id, p.nickname;
$function$;

CREATE OR REPLACE FUNCTION public.my_referral_status()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with me as (select auth.uid() as uid),
  mine as (
    select r.referred,
      (select count(*) from public.attendance a where a.user_id = r.referred and a.day <= date '2026-12-13') as days
    from public.referrals r, me where r.referrer = me.uid
  ),
  up as (
    select r.referrer, p.nickname,
      (select count(*) from public.attendance a, me where a.user_id = me.uid and a.day <= date '2026-12-13') as days
    from public.referrals r join public.profiles p on p.id = r.referrer, me
    where r.referred = me.uid
  ),
  ev as (
    select count(*)::integer as d from public.attendance a, me
    where a.user_id = me.uid and a.day between date '2026-11-14' and date '2026-12-13'
  ),
  vq as (
    select (v.created_at at time zone 'Asia/Seoul')::date as d, count(distinct v.post_id)::integer as n
    from public.post_votes v join public.posts po on po.id = v.post_id, me
    where v.user_id = me.uid and v.value = 1 and po.user_id <> me.uid
      and (v.created_at at time zone 'Asia/Seoul')::date between date '2026-11-14' and date '2026-12-13'
    group by 1
  ),
  rv as (
    select count(*)::integer as n
    from public.post_votes v join public.posts po on po.id = v.post_id, me
    where po.user_id = me.uid and v.value = 1 and v.user_id <> me.uid
      and (v.created_at at time zone 'Asia/Seoul')::date between date '2026-11-14' and date '2026-12-13'
  ),
  sh as (
    select s.rejected from public.event_shares s, me where s.user_id = me.uid
  ),
  sn as (
    select case s.grade when 1 then 5 when 2 then 3 when 3 then 1 else 0 end as n
    from public.suneung_standings() s, me where s.user_id = me.uid
  )
  select json_build_object(
    'invited', (select count(*) from mine),
    'confirmed', (select count(*) from mine where days >= 1),
    'referred_by', (select nickname from up),
    'my_days', coalesce((select days from up), 0),
    'event_days', (select d from ev),
    'attend_tickets', (select d / 3 from ev),
    'vote_tickets', (select count(*)::integer from vq where n >= 5),
    'today_votes', coalesce((select n from vq where d = (now() at time zone 'Asia/Seoul')::date), 0),
    'received_votes', (select n from rv),
    'recv_tickets', least((select n from rv) / 5, 10),
    'suneung_tickets', coalesce((select n from sn), 0),
    'shared', exists (select 1 from sh),
    'share_ok', exists (select 1 from sh where not rejected),
    'tickets', least((select count(*) from mine where days >= 1), 10) * 2
               + coalesce((select case when days >= 1 then 1 else 0 end from up), 0)
               + (select d / 3 from ev)
               + (select count(*) from sh where not rejected)
               + (select count(*) from vq where n >= 5)
               + least((select n from rv) / 5, 10)
               + coalesce((select n from sn), 0),
    'can_claim', not exists (select 1 from up)
      and now() < timestamptz '2026-12-14 00:00:00+09'
      and coalesce((select u.created_at >= timestamptz '2026-11-14 00:00:00+09'
                      and u.created_at >= now() - interval '7 days'
                    from auth.users u, me where u.id = me.uid), false)
  )
  from me where me.uid is not null;
$function$;
