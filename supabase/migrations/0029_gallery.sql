-- 게시판 → "리마인 갤러리": 카테고리(글·그림·클립·질문·창작) + 영상 직접 올리기
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0028 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 영상은 글 하나에 1개, 30MB 까지 (mp4·webm·mov). 무료 저장 공간(1GB)이 금방 차지 않게.
-- 사진처럼 각자 자기 폴더(<회원 id>/)에만 올리고 지울 수 있음.

-- ───────────────────────── 카테고리 · 영상 칸 ─────────────────────────
alter table public.posts add column if not exists category text not null default 'post';
alter table public.posts drop constraint if exists posts_category_check;
alter table public.posts add constraint posts_category_check
  check (category in ('post', 'image', 'clip', 'question', 'creation'));
create index if not exists posts_category_idx on public.posts (category, created_at desc);

alter table public.posts add column if not exists video_path text;
alter table public.posts drop constraint if exists posts_video_path_len;
alter table public.posts add constraint posts_video_path_len check (video_path is null or char_length(video_path) <= 200);

-- 글쓰기·수정: 사진과 영상 모두 내 폴더 파일만
drop policy if exists "users insert own posts" on public.posts;
create policy "users insert own posts" on public.posts
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and not public.is_banned()
    and not exists (
      select 1 from unnest(image_paths) as p(path)
      where p.path not like auth.uid()::text || '/%'
    )
    and (video_path is null or video_path like auth.uid()::text || '/%')
  );

drop policy if exists "users edit own posts" on public.posts;
create policy "users edit own posts" on public.posts
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and not public.is_banned()
    and not exists (
      select 1 from unnest(image_paths) as p(path)
      where p.path not like auth.uid()::text || '/%'
    )
    and (video_path is null or video_path like auth.uid()::text || '/%')
  );

-- ───────────────────────── 영상 저장소 ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-videos', 'post-videos', true, 31457280, array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "post videos upload own folder" on storage.objects;
create policy "post videos upload own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'post-videos' and (storage.foldername(name))[1] = auth.uid()::text and not public.is_banned());

drop policy if exists "post videos read own folder" on storage.objects;
create policy "post videos read own folder" on storage.objects
  for select to authenticated
  using (bucket_id = 'post-videos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "post videos delete own folder" on storage.objects;
create policy "post videos delete own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'post-videos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "admins read post videos" on storage.objects;
create policy "admins read post videos" on storage.objects
  for select to authenticated
  using (bucket_id = 'post-videos' and public.is_admin());

drop policy if exists "admins delete post videos" on storage.objects;
create policy "admins delete post videos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'post-videos' and public.is_admin());

-- ───────────────────────── 운영자: 저장 공간 사용량 ─────────────────────────
create or replace function public.admin_storage_usage()
returns table (bucket text, files bigint, bytes bigint)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return query
    select o.bucket_id::text, count(*), coalesce(sum((o.metadata ->> 'size')::bigint), 0)::bigint
    from storage.objects o
    group by o.bucket_id
    order by 3 desc;
end;
$$;
revoke execute on function public.admin_storage_usage() from public, anon;
grant execute on function public.admin_storage_usage() to authenticated;
