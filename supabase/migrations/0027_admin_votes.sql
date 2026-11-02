-- 운영자가 비추천(추천)을 누가 눌렀는지 보고, 지울 수 있게
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0026 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 일반 회원에게는 여전히 내가 누른 것만 보임. 지우면 글의 추천·비추천 숫자는 트리거(0007)가 다시 셈.

drop policy if exists "admins see votes" on public.post_votes;
create policy "admins see votes" on public.post_votes
  for select to authenticated using (public.is_admin());

drop policy if exists "admins delete votes" on public.post_votes;
create policy "admins delete votes" on public.post_votes
  for delete to authenticated using (public.is_admin());

-- 0010 에서 지우기 권한을 통째로 뺐으니 다시 주되, 지울 수 있는 정책은 위의 운영자용 하나뿐 (회원은 여전히 못 지움)
grant delete on public.post_votes to authenticated;
