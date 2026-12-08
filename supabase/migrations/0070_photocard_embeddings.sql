-- 포카 도감: 브라우저 AI 사진 찾기용 카드 사진 특징값 (2026-12-08)
-- Claude API 버전(0069) 대신 회원 브라우저에서 CLIP 모델로 비교 → 사진은 밖으로 안 나가고 비용 0.
-- vec: 도감 사진의 CLIP 임베딩 512개를 정규화해 int8 로 줄인 base64 (scripts/embed-catalog.mjs 가 채움)
-- image_path: 계산할 때의 사진. 도감 사진이 바뀌면 다시 계산. 여러 번 실행해도 안전합니다.

create table if not exists public.photocard_embeddings (
  card_id bigint primary key references public.photocard_catalog(id) on delete cascade,
  image_path text not null,
  vec text not null,
  updated_at timestamptz not null default now()
);
alter table public.photocard_embeddings enable row level security;
drop policy if exists "photocard_embeddings read" on public.photocard_embeddings;
create policy "photocard_embeddings read" on public.photocard_embeddings for select using (true);
revoke insert, update, delete, truncate on public.photocard_embeddings from public, anon, authenticated;
grant select on public.photocard_embeddings to anon, authenticated;

-- 0069 의 AI 하루 횟수 제한은 이제 안 씀 (브라우저에서 돌아서 비용이 없음)
drop function if exists public.use_pokedex_scan();
drop table if exists public.pokedex_scans;
