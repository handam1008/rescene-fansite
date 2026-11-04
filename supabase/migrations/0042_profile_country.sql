-- 회원 "내 나라" (닉네임 옆 국기). 본인이 고를 때만 저장, 고르지 않아도 됨.
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0041 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- IP 로 알아내지 않음. 두 글자 나라 코드(KR, JP, US …)만 받음. 닉네임처럼 누구나 볼 수 있는 공개 칸.

alter table public.profiles add column if not exists country text;
alter table public.profiles drop constraint if exists profiles_country_check;
alter table public.profiles add constraint profiles_country_check check (country is null or country ~ '^[A-Z]{2}$');

grant select (country) on public.profiles to anon, authenticated;
grant update (country) on public.profiles to authenticated;
