# Cloudflare R2 파일 저장소 전환 안내

사진·영상을 Supabase Storage 에서 Cloudflare R2 로 옮기는 순서입니다. DB 에는 원래부터 **경로만** 저장돼 있어서
(예: `posts.image_paths = {"<회원id>/<uuid>.jpg"}`) DB 수정 없이 주소 앞부분만 바뀝니다.
코드는 `NEXT_PUBLIC_FILES_URL` 환경 변수가 있을 때만 R2 를 쓰므로, 값을 넣기 전까지는 지금과 똑같이 동작합니다.

## 1. 버킷 만들기 (Cloudflare 대시보드 → R2 Object Storage)

| 버킷 이름 | 용도 | 공개 |
|---|---|---|
| `rescene-files` | 게시판 사진·영상, 포카 도감 이미지 (`post-images/` `post-videos/` `pc-catalog/`) | 공개 (커스텀 도메인 연결) |
| `rescene-proofs` | 포카 인증 사진 (`pc-proofs/`) | **비공개** (공개 접근·도메인 연결 하지 않음) |

- Location: **Automatic** 또는 Location hint **Asia-Pacific (APAC)**
- Default storage class: Standard

## 2. 공개 주소 연결 (`rescene-files` 만)

- **권장: 커스텀 도메인 `files.rescene-fans.site`**
  버킷 → Settings → Custom Domains → Connect Domain.
  이 메뉴는 `rescene-fans.site` 가 **같은 Cloudflare 계정의 zone(네임서버가 Cloudflare)** 일 때만 쓸 수 있습니다.
  네임서버를 Cloudflare 로 옮길 때는 기존 DNS 레코드(Vercel 을 가리키는 A/CNAME)를 그대로 두고 **DNS only(회색 구름)** 로 두면 사이트는 계속 Vercel 에서 열립니다.
- **임시: r2.dev 주소** (Settings → Public Development URL → Enable)
  Cloudflare 문서상 개발용이며 요청 속도 제한이 있고 캐시가 안 됩니다. 실제 서비스에는 쓰지 마세요.

## 3. CORS (버킷 `rescene-files`, `rescene-proofs` 둘 다 → Settings → CORS Policy)

브라우저가 서명된 주소로 바로 올리고(PUT), 도감 AI 가 이미지를 읽어야(GET) 해서 필요합니다.

```json
[
  {
    "AllowedOrigins": ["https://www.rescene-fans.site", "https://rescene-fans.site", "http://localhost:3000"],
    "AllowedMethods": ["GET", "HEAD", "PUT"],
    "AllowedHeaders": ["content-type", "cache-control"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 86400
  }
]
```

Workers 미리보기 주소(`*.workers.dev`)를 쓰게 되면 그 주소도 `AllowedOrigins` 에 추가합니다.

## 4. API 토큰 (R2 → Manage API Tokens → Create API Token)

- Permissions: **Object Read & Write**
- Specify bucket(s): `rescene-files`, `rescene-proofs` 만
- TTL: 원하는 기간 (없음도 가능)
- 만들면 나오는 **Access Key ID / Secret Access Key** 와 계정의 **Account ID** 를 저장해 두세요. Secret 은 다시 볼 수 없습니다.
- 계정 전체 권한(Admin Read & Write)은 필요 없습니다.

## 5. 환경 변수

| 이름 | 값 | 공개 여부 |
|---|---|---|
| `NEXT_PUBLIC_FILES_URL` | `https://files.rescene-fans.site` (끝에 `/` 없이) | 공개 (브라우저로 전달) |
| `R2_ACCOUNT_ID` | Cloudflare Account ID | 비밀 |
| `R2_ACCESS_KEY_ID` | 토큰의 Access Key ID | 비밀 |
| `R2_SECRET_ACCESS_KEY` | 토큰의 Secret Access Key | 비밀 |
| `R2_PUBLIC_BUCKET` | `rescene-files` (다르게 만들었을 때만) | |
| `R2_PRIVATE_BUCKET` | `rescene-proofs` (다르게 만들었을 때만) | |
| `CLOUDFLARE_ANALYTICS_TOKEN` | 사용량 감시용 (선택, 아래 "사용량 감시") | 비밀 |

`NEXT_PUBLIC_FILES_URL` 은 빌드할 때 코드에 박히고, 이미지 최적화 허용 목록(next.config)에도 쓰여서 **값을 넣은 뒤 다시 배포**해야 적용됩니다.

## 6. 전환 순서

1. 버킷·CORS·토큰 준비 (위 1~4)
2. 내 컴퓨터에서 복사 미리보기: `node scripts/copy-storage-to-r2.mjs --dry-run`
3. 실제 복사: `node scripts/copy-storage-to-r2.mjs` (Supabase 원본은 지우지 않음. 같은 파일은 건너뜀)
4. `files.rescene-fans.site/post-images/<경로>` 를 브라우저로 열어 사진이 나오는지 확인
5. Vercel 에 위 환경 변수 넣고 다시 배포
6. 배포 직후 복사 스크립트를 **한 번 더** 실행 (2~5 사이에 올라온 파일만 복사됨)
7. 글쓰기 사진·영상 업로드, 포카 인증, 내 인증 사진 보기, 운영자 승인(도감 이미지 복사), 글 삭제를 한 번씩 확인

되돌리기: `NEXT_PUBLIC_FILES_URL` 을 지우고 다시 배포하면 Supabase 로 돌아갑니다. (단, 전환 뒤 R2 에만 올라간 파일은 Supabase 에 없음)

## 사용량 감시 (요금 걱정 없이)

무료 계정에는 Cloudflare 사용량 알림(Usage Based Billing, Pro 이상)과 지출 상한이 없어서 사이트가 직접 점검합니다.
`/api/cron/r2-usage` 가 하루 한 번(한국 시각 오전 9시쯤, `vercel.json`) 돌고, 무료 한도의 **절반**을 넘으면 운영자 계정의 푸시 구독으로 알림을 보냅니다.
넘어 있는 동안은 매일 옵니다. 기준은 `route.ts` 의 `ALERT_RATIO`.

| 항목 | 무료 한도(월) | 알림 기준 | 필요한 것 |
|---|---|---|---|
| 저장 용량 | 10GB | 5GB | R2 키만 (두 버킷 목록을 읽어 합산) |
| 쓰기 (Class A) | 100만 회 | 50만 회 | `CLOUDFLARE_ANALYTICS_TOKEN` |
| 읽기 (Class B) | 1000만 회 | 500만 회 | `CLOUDFLARE_ANALYTICS_TOKEN` |

- `CLOUDFLARE_ANALYTICS_TOKEN`: My Profile → API Tokens → Create Custom Token → 권한 **Account / Account Analytics / Read**, 이 계정만. 없으면 요청 수는 점검하지 않고 저장 용량만 봅니다.
- 요청 수는 이번 달(UTC 1일부터) 계정 전체 합계라 Cloudflare 청구 주기와 며칠 다를 수 있습니다.
- 운영자 계정에서 푸시 알림을 켜 둬야 받습니다.
- 내려받기 전송량은 R2 에서 무료라 점검하지 않습니다.

## 참고

- 전환 뒤 글·인증을 지우면 R2 파일만 지워지고, Supabase 에 남은 예전 원본은 그대로 둡니다. 정리는 나중에 따로 결정합니다.
- 영상은 글 보기에서 ▶ 를 눌러야 받기 시작하고(`preload="none"`), 목록·내 활동에서는 썸네일/아이콘만 보입니다.
