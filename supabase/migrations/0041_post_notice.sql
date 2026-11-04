-- 운영자 글을 공지로 고정할지 고를 수 있게: posts.is_notice
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0040 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 예전에는 운영자가 쓴 글이 전부 공지였음. 지금까지의 운영자 글은 공지로 남기고,
-- 앞으로는 글쓰기에서 "공지로 고정"을 골랐을 때만 공지. 운영자가 아니면 골라도 일반 글로 저장됨.

alter table public.posts add column if not exists is_notice boolean not null default false;

update public.posts p set is_notice = true
from public.profiles pr
where pr.id = p.user_id and pr.is_admin and not p.is_notice;

create or replace function public.guard_post_notice()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if new.is_notice and not public.is_admin() then
    if tg_op = 'UPDATE' then
      new.is_notice := old.is_notice;
    else
      new.is_notice := false;
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.guard_post_notice() from public, anon, authenticated;

drop trigger if exists posts_guard_notice on public.posts;
create trigger posts_guard_notice before insert or update of is_notice on public.posts
  for each row execute function public.guard_post_notice();
