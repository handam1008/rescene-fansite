# RESCENE Fan Site

리센느(RESCENE) 비공식 팬 커뮤니티 사이트 · **https://www.rescene-fans.site**

> 소속사와 관련 없는 팬 프로젝트입니다.

한국어 · 日本語 · English 3개 언어로 서비스되는 K-POP 팬 커뮤니티입니다. 컴백·일정·투표 정보 제공부터 게시판, 포토카드 도감, 출석·경험치, 푸시 알림까지 혼자 기획·디자인·개발·운영하고 있습니다.

## 기술 스택

| 영역 | 사용 기술 |
| --- | --- |
| 프론트엔드 | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4 |
| 백엔드 | Supabase (PostgreSQL, Auth, Storage, RLS, RPC) |
| 배포 | Vercel (ISR, Cron, 도쿄 리전) |
| 기타 | Web Push (VAPID), 브라우저 AI (Transformers.js · DINOv2, OpenCV.js) |

## 주요 기능

- **컴백·일정·투표**: 컴백 카운트다운, 멤버별 일정 캘린더, 진행 중인 투표 체크리스트와 마감 알림
- **갤러리 게시판**: 글·댓글·추천·신고, 이미지/영상 업로드, 공지, 제목 자동 번역
- **포토카드 도감**: 실물 인증 사진 승인제 수집 도감, 칭호, 기여 랭킹
- **AI 포토카드 검색**: 사진을 찍으면 브라우저 안에서 임베딩(DINOv2)을 계산해 도감 카드와 비교하고, ORB 특징점 + RANSAC 으로 같은 카드인지 검증 (서버 비용 0)
- **참여 요소**: 출석 체크·경험치·레벨, 밸런스 게임, 퀴즈 배틀, 응원 롤링페이퍼
- **푸시 알림**: 투표 리마인더(아침·저녁 Cron), 댓글·답글 알림
- **다크 모드**, 모바일 우선 반응형 UI

## 설계 포인트

- **로케일별 정적 생성(ISR)**: 미들웨어가 `lang` 쿠키를 보고 `/{locale}/...` 로 rewrite → 공개 페이지를 언어별로 미리 렌더링해 서버 CPU 사용을 최소화. `/ja`, `/en` 은 hreflang 과 함께 검색엔진에 노출
- **타입 안전 i18n**: 메시지 파일이 `typeof ko` 로 타입 지정되어 번역 누락 시 빌드 실패
- **보안**: 모든 테이블 RLS, 검증이 필요한 쓰기는 `security definer` RPC 에서 권한·차단·속도 제한 검사. 프로필은 컬럼 단위 select 권한으로 민감 정보 숨김
- **데이터 이원화**: 편집 콘텐츠(컴백·일정·투표)는 `src/data/*.ts` 코드로 관리해 배포 = 갱신, 커뮤니티 데이터는 Supabase
- **멱등 마이그레이션**: `supabase/migrations/` 의 번호 순 SQL, 여러 번 실행해도 안전

## 폴더 구조

```
src/
├─ app/[locale]/   페이지 (홈, 일정, 투표, 갤러리, 도감, 관리자 등)
├─ app/api/        Cron · 푸시 · 관리자 API
├─ components/     UI 컴포넌트
├─ data/           편집 콘텐츠 (컴백·일정·투표·소식)
├─ i18n/           ko · ja · en 메시지
└─ lib/            Supabase 클라이언트, 데이터 조회, AI 이미지 처리
supabase/migrations/   DB 스키마 · RLS · RPC
```

## 로컬 실행

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # 프로덕션 빌드 + 타입 체크
```

환경 변수는 `.env.example` 참고.
