-- 갤러리 글 링크에 인스타그램 게시물·릴스 추가 (0033 은 유튜브·X 만)
-- 0033 까지 실행한 상태에서 실행하세요. 여러 번 실행해도 안전합니다.

alter table public.posts drop constraint if exists posts_embed_url_check;
alter table public.posts add constraint posts_embed_url_check check (
  embed_url is null or (
    char_length(embed_url) <= 300
    and embed_url ~* '^https://(www\.)?(youtube\.com|youtu\.be|x\.com|instagram\.com)/'
  )
);
