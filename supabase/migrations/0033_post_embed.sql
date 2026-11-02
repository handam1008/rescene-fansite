-- 갤러리 글에 유튜브·X 링크 붙이기 (영상은 원래 게시물을 공식 임베드로 보여줌, 저장 공간 안 씀)
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0032 를 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.

alter table public.posts add column if not exists embed_url text;
alter table public.posts drop constraint if exists posts_embed_url_check;
alter table public.posts add constraint posts_embed_url_check check (
  embed_url is null or (
    char_length(embed_url) <= 300
    and embed_url ~* '^https://(www\.)?(youtube\.com|youtu\.be|x\.com)/'
  )
);
