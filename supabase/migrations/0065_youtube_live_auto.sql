-- 공식 유튜브 라이브 자동 감지: 15분마다 사이트의 /api/cron/youtube-live 를 불러서, 라이브 중이면 LIVE 줄에 자동 추가
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다. 0014·0040 다음, 여러 번 실행해도 안전합니다.
-- 자동으로 넣은 항목은 auto = true (라이브가 끝나면 사이트가 끝난 걸로 바꿈. 운영자가 넣은 항목은 안 건드림).
-- Vercel 무료 요금제는 크론이 하루 1번뿐이라 Supabase pg_cron + pg_net 으로 부름. 사이트 주소가 바뀌면 아래 url 도 바꾸기 (vercel.app 주소는 www 로 308 이동돼서 pg_net 이 못 따라감).

alter table public.live_links add column if not exists auto boolean not null default false;

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'youtube-live-check',
  '*/15 * * * *',
  $$select net.http_get(url := 'https://www.rescene-fans.site/api/cron/youtube-live', timeout_milliseconds := 10000)$$
);
