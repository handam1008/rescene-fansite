-- 문의 답변 사진 첨부: 운영자가 답변에 사진을 최대 4장까지 붙임
-- 사진은 비공개 저장소(pc-proofs)의 "inquiry/<문의 id>-<랜덤>.jpg" 에 두고,
-- 운영자와 그 문의를 보낸 회원만 볼 수 있음. 문의를 지우면 사진도 함께 지움(앱에서 처리).
-- 여러 번 실행해도 안전합니다.

alter table public.inquiries add column if not exists reply_images text[] not null default '{}';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'inquiries_reply_images_check') then
    alter table public.inquiries add constraint inquiries_reply_images_check
      check (cardinality(reply_images) <= 4);
  end if;
end;
$$;

-- 답변 칸처럼 운영자만 바꿀 수 있음 (수정 권한은 0015 의 "admins answer inquiries" 규칙이 운영자로 제한)
grant update (reply_images) on public.inquiries to authenticated;

-- 운영자는 inquiry/ 폴더에 올릴 수 있음
drop policy if exists "admins upload inquiry images" on storage.objects;
create policy "admins upload inquiry images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'pc-proofs' and (storage.foldername(name))[1] = 'inquiry' and public.is_admin());

-- 문의를 보낸 회원은 자기 문의 답변에 붙은 사진만 볼 수 있음 (운영자는 기존 "own proofs or admin read" 규칙으로 봄)
drop policy if exists "inquiry owner reads reply images" on storage.objects;
create policy "inquiry owner reads reply images" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'pc-proofs'
    and (storage.foldername(name))[1] = 'inquiry'
    and exists (
      select 1 from public.inquiries i
      where i.user_id = auth.uid() and name = any (i.reply_images)
    )
  );

-- 회원 탈퇴 때 자기 문의 답변 사진도 지울 수 있게 (계정 삭제 전에 앱이 지움)
drop policy if exists "inquiry owner deletes reply images" on storage.objects;
create policy "inquiry owner deletes reply images" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'pc-proofs'
    and (storage.foldername(name))[1] = 'inquiry'
    and exists (
      select 1 from public.inquiries i
      where i.user_id = auth.uid() and name = any (i.reply_images)
    )
  );
