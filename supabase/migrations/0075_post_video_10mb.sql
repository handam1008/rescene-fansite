-- 갤러리 영상 한 개 크기 한도 30MB → 10MB (2026-12-16, Supabase Free 전송량 월 5GB 대비)
-- 영상은 재생할 때마다 파일 크기만큼 전송량을 써서, 화면(BoardForms MAX_VIDEO_BYTES)과 저장소 둘 다 10MB 로 맞춤.
-- 이미 올라간 영상은 지우거나 바꾸지 않음 (새로 올리는 파일에만 적용). 여러 번 실행해도 안전합니다.

update storage.buckets
set file_size_limit = 10485760
where id = 'post-videos';
