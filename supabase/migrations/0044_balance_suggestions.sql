-- 밸런스 게임 질문 추천: 회원이 "A vs B" 질문을 추천하면 본인과 운영자만 볼 수 있고,
-- 운영자가 채택하면 추천한 회원에게 경험치(50)를 줍니다.
-- 0043 까지 실행한 상태에서 실행하세요. 여러 번 실행해도 안전합니다.

create table if not exists public.balance_suggestions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  option_a text not null check (char_length(btrim(option_a)) between 1 and 60),
  option_b text not null check (char_length(btrim(option_b)) between 1 and 60),
  note text check (note is null or char_length(btrim(note)) between 1 and 200),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists balance_suggestions_user_idx on public.balance_suggestions (user_id, created_at desc);
create index if not exists balance_suggestions_pending_idx on public.balance_suggestions (created_at desc) where status = 'pending';

alter table public.balance_suggestions enable row level security;

-- 본인과 운영자만 읽기. 쓰기는 아래 함수로만
drop policy if exists "see own balance suggestions" on public.balance_suggestions;
create policy "see own balance suggestions" on public.balance_suggestions
  for select to authenticated using (auth.uid() = user_id or public.is_admin());

revoke all on public.balance_suggestions from anon;
revoke insert, update, delete on public.balance_suggestions from authenticated;

-- 경험치 종류에 'balance_pick'(밸런스 질문 채택) 추가
alter table public.exp_events drop constraint if exists exp_events_kind_check;
alter table public.exp_events add constraint exp_events_kind_check
  check (kind in ('attend', 'streak', 'liked', 'post', 'quiz', 'admin', 'proof', 'pioneer', 'vote', 'vote_streak', 'balance_pick'));

-- 추천하기: 로그인 회원만, 이용 제한 중이면 안 됨, 하루(24시간)에 5개까지
create or replace function public.suggest_balance(p_a text, p_b text, p_note text default null)
returns bigint
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  new_id bigint;
begin
  if me is null then
    raise exception 'login required';
  end if;
  if public.is_banned() then
    raise exception 'banned';
  end if;
  if (select count(*) from public.balance_suggestions s where s.user_id = me and s.created_at > now() - interval '1 day') >= 5 then
    raise exception 'too many';
  end if;
  insert into public.balance_suggestions (user_id, option_a, option_b, note)
  values (me, btrim(p_a), btrim(p_b), nullif(btrim(coalesce(p_note, '')), ''))
  returning id into new_id;
  return new_id;
end;
$$;
revoke execute on function public.suggest_balance(text, text, text) from public, anon;
grant execute on function public.suggest_balance(text, text, text) to authenticated;

-- 운영자: 채택(경험치 50) 또는 반려. 이미 처리한 추천은 바꾸지 않음
create or replace function public.review_balance_suggestion(p_id bigint, p_accept boolean)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
declare
  owner uuid;
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  update public.balance_suggestions
     set status = case when p_accept then 'accepted' else 'rejected' end,
         reviewed_at = now()
   where id = p_id and status = 'pending'
  returning user_id into owner;
  if owner is null then
    return false;
  end if;
  if p_accept then
    perform public.add_exp(owner, 'balance_pick', 50, 'balance_pick:' || p_id);
  end if;
  return true;
end;
$$;
revoke execute on function public.review_balance_suggestion(bigint, boolean) from public, anon;
grant execute on function public.review_balance_suggestion(bigint, boolean) to authenticated;
