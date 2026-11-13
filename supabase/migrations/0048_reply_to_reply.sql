-- 답글에 답글 달기 (화면은 계속 "댓글 → 답글" 한 단계, 누구에게 답했는지만 @로 보여줌)
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0047 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 답글에 다는 답은 원 댓글 밑에 그대로 이어서 붙고, 답한 답글 id 를 reply_to 에 적어 둠.
-- 알림: 답한 상대(없으면 원 댓글 쓴 사람)에게 'reply', 원 댓글 쓴 사람이 다르면 그 사람에게도 'reply',
--       글쓴이에게는 'comment' (본인·같은 사람에게 두 번은 안 보냄). 이전 동작은 그대로.

alter table public.comments add column if not exists reply_to bigint references public.comments (id) on delete set null;

-- reply_to 는 같은 글, 같은 원 댓글 밑의 답글이어야 함
create or replace function public.valid_comment_reply_to(p_post bigint, p_parent bigint, p_reply_to bigint)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select p_reply_to is null
    or (
      p_parent is not null
      and exists (
        select 1 from public.comments c
        where c.id = p_reply_to and c.post_id = p_post and c.parent_id = p_parent
      )
    );
$$;
revoke execute on function public.valid_comment_reply_to(bigint, bigint, bigint) from public, anon;
grant execute on function public.valid_comment_reply_to(bigint, bigint, bigint) to authenticated;

drop policy if exists "users insert own comments" on public.comments;
create policy "users insert own comments" on public.comments
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and not public.is_banned()
    and public.valid_comment_parent(post_id, parent_id)
    and public.valid_comment_reply_to(post_id, parent_id, reply_to)
  );

create or replace function public.notify_comment()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  author uuid;
  parent_author uuid;
  target_author uuid;
  receiver uuid;
begin
  select user_id into author from public.posts where id = new.post_id;
  if new.parent_id is not null then
    select user_id into parent_author from public.comments where id = new.parent_id;
    if new.reply_to is not null then
      select user_id into target_author from public.comments where id = new.reply_to;
    end if;
    -- 답한 상대 (없으면 원 댓글 쓴 사람)
    receiver := coalesce(target_author, parent_author);
    if receiver is not null and receiver <> new.user_id then
      insert into public.notifications (user_id, type, post_id, comment_id, actor_id)
      values (receiver, 'reply', new.post_id, new.id, new.user_id);
    end if;
    -- 원 댓글 쓴 사람이 따로 있으면 그 사람에게도
    if target_author is not null and parent_author is not null
       and parent_author <> new.user_id and parent_author <> target_author then
      insert into public.notifications (user_id, type, post_id, comment_id, actor_id)
      values (parent_author, 'reply', new.post_id, new.id, new.user_id);
    end if;
  end if;
  if author is not null and author <> new.user_id
     and author is distinct from parent_author and author is distinct from target_author then
    insert into public.notifications (user_id, type, post_id, comment_id, actor_id)
    values (author, 'comment', new.post_id, new.id, new.user_id);
  end if;
  return null;
end;
$$;
