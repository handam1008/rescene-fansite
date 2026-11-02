-- 갤러리 글 사진 첨부 4장 → 10장
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0033 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.

alter table public.posts drop constraint if exists posts_image_paths_max;
alter table public.posts add constraint posts_image_paths_max check (cardinality(image_paths) <= 10);
