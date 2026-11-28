-- 포카 도감: 안원잘부 굿즈 포토카드 (임시 구성, 2026-11-28 운영자 요청)
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다. 0004·0005 다음, 여러 번 실행해도 안전합니다.
--
-- 출처: 운영자가 올려 준 상품 안내 캡처(인스타 ourlogmag 인용 요약)와 실물 카드 사진.
-- 확인된 것: 다이어리에 '미공개 포토카드 3종'(장면별 등급 A 등) 동봉 · 니무 볼캡 메이 '중대장' A등급 카드
-- 아직 모르는 것(임시): 카드 전체 종류 수·등급 목록·누구의 카드인지 → 멤버를 모르는 카드는 '단체' 로 임시 등록. 결정되면 /admin 에서 고치기
-- 이미지는 넣지 않고 비워 둠 (회원의 실물 인증이 승인되면 그 사진이 도감 이미지)

insert into public.photocard_catalog (source, album, member, label, sort, source_url) values
  ('안원잘부', '안원잘부 다이어리', 'group', '미공개 포토카드 · A등급 ''뷰 감상'' (원이&리브)', 0, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 다이어리', 'woni', '인쇄 사인 포토카드', 1, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 다이어리', 'liv', '인쇄 사인 포토카드', 2, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 다이어리', 'minami', '인쇄 사인 포토카드', 3, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 다이어리', 'may', '인쇄 사인 포토카드', 4, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 다이어리', 'zena', '인쇄 사인 포토카드', 5, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 다이어리', 'group', '친필 사인 포토카드 (오픈 기념 100명 추첨)', 6, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 의류·잡화', 'may', '니무 볼캡 · 미공개 포토카드 · A등급 ''중대장''', 0, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 의류·잡화', 'group', '피디니무 후드 · 미공개 포토카드', 1, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 의류·잡화', 'group', '징검다리 오가나이저 · 미공개 포토카드', 2, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 의류·잡화', 'group', '그립감 좋은 컵 · 미공개 포토카드', 3, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 의류·잡화', 'group', '니가 뭔데 장갑 · 미공개 포토카드', 4, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 의류·잡화', 'group', '안원잘부 보조배터리 · 미공개 포토카드', 5, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 의류·잡화', 'group', '백화요란 키링 · 미공개 포토카드', 6, 'https://helloiamwoni.com/'),
  ('안원잘부', '안원잘부 의류·잡화', 'group', '모찌 왕뿌볼 · 미공개 포토카드', 7, 'https://helloiamwoni.com/')
on conflict (source, album, member, label) do nothing;
