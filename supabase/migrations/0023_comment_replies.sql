-- 게시판 댓글에 답글 (한 단계만: 댓글 → 답글)
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0022 를 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 답글은 같은 글의 "댓글"에만 달 수 있고(답글의 답글 X), 원 댓글이 지워지면 답글도 같이 지워짐.
-- 내 댓글에 다른 사람이 답글을 달면 알림('reply')이 감.

alter table public.comments add column if not exists parent_id bigint references public.comments (id) on delete cascade;
create index if not exists comments_parent_idx on public.comments (parent_id);

-- 답글 쓰기 규칙: 부모는 같은 글의 최상위 댓글이어야 함
-- (정책 안 서브쿼리에서 parent_id 를 쓰면 안쪽 표의 칸으로 잡혀서, 함수로 따로 확인)
create or replace function public.valid_comment_parent(p_post bigint, p_parent bigint)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select p_parent is null
    or exists (select 1 from public.comments c where c.id = p_parent and c.post_id = p_post and c.parent_id is null);
$$;
revoke execute on function public.valid_comment_parent(bigint, bigint) from public, anon;
grant execute on function public.valid_comment_parent(bigint, bigint) to authenticated;

drop policy if exists "users insert own comments" on public.comments;
create policy "users insert own comments" on public.comments
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and not public.is_banned()
    and public.valid_comment_parent(post_id, parent_id)
  );

-- 알림 종류에 'reply' 추가
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type in ('comment', 'inquiry', 'reply'));

-- 새 댓글 알림: 글쓴이에게 'comment', 답글이면 원 댓글 쓴 사람에게 'reply' (본인·같은 사람에게 두 번은 안 보냄)
create or replace function public.notify_comment()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  author uuid;
  parent_author uuid;
begin
  select user_id into author from public.posts where id = new.post_id;
  if new.parent_id is not null then
    select user_id into parent_author from public.comments where id = new.parent_id;
    if parent_author is not null and parent_author <> new.user_id then
      insert into public.notifications (user_id, type, post_id, comment_id, actor_id)
      values (parent_author, 'reply', new.post_id, new.id, new.user_id);
    end if;
  end if;
  if author is not null and author <> new.user_id and author is distinct from parent_author then
    insert into public.notifications (user_id, type, post_id, comment_id, actor_id)
    values (author, 'comment', new.post_id, new.id, new.user_id);
  end if;
  return null;
end;
$$;
