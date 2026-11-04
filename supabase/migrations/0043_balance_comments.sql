-- 오늘의 밸런스 게임 한 줄 댓글 (홈 밸런스 게임 바로 아래)
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0042 를 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 읽기는 누구나, 쓰기는 로그인한 회원만 (add_balance_comment). 질문 id 는 화면 코드(src/data/balance.ts)의 id.
-- side: 쓴 사람이 고른 쪽 (a / b, 안 골랐으면 null). 내 댓글·운영자는 지울 수 있음.
-- 도배 방지: 같은 질문에 한 사람 10개까지, 10초에 1개.

create table if not exists public.balance_comments (
  id bigint generated always as identity primary key,
  question_id text not null check (question_id ~ '^[a-z0-9-]{1,40}$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  side text check (side in ('a', 'b')),
  content text not null check (char_length(btrim(content)) between 1 and 200),
  created_at timestamptz not null default now()
);
create index if not exists balance_comments_question_idx on public.balance_comments (question_id, created_at desc);

alter table public.balance_comments enable row level security;

drop policy if exists "balance comments are public" on public.balance_comments;
create policy "balance comments are public" on public.balance_comments
  for select to anon, authenticated using (true);

drop policy if exists "delete own or admin balance comment" on public.balance_comments;
create policy "delete own or admin balance comment" on public.balance_comments
  for delete to authenticated using (auth.uid() = user_id or public.is_admin());

revoke insert, update, truncate, references, trigger on public.balance_comments from anon, authenticated;
revoke delete on public.balance_comments from anon;

create or replace function public.add_balance_comment(p_question text, p_side text, p_content text)
returns bigint
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  body text := btrim(coalesce(p_content, ''));
  new_id bigint;
begin
  if me is null then
    raise exception 'login required';
  end if;
  if public.is_banned() then
    raise exception 'banned';
  end if;
  if char_length(body) < 1 or char_length(body) > 200 then
    raise exception 'bad length';
  end if;
  if (select count(*) from public.balance_comments c where c.user_id = me and c.question_id = p_question) >= 10 then
    raise exception 'too many';
  end if;
  if exists (select 1 from public.balance_comments c where c.user_id = me and c.created_at > now() - interval '10 seconds') then
    raise exception 'too fast';
  end if;
  insert into public.balance_comments (question_id, user_id, side, content)
  values (p_question, me, case when p_side in ('a', 'b') then p_side end, body)
  returning id into new_id;
  return new_id;
end;
$$;
revoke execute on function public.add_balance_comment(text, text, text) from public, anon;
grant execute on function public.add_balance_comment(text, text, text) to authenticated;
