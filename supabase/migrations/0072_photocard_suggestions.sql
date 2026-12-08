-- 포카 도감: "도감에 없는 카드" 제보 (2026-12-08)
-- 회원이 AI 찾기에서 못 찾은 카드를 직접 찍은 사진과 함께 제보 → 운영자가 이름을 다듬어 승인하면
-- 새 도감 카드 + 그 회원의 인증(수집 기록)이 함께 생기고, 사진은 기존 인증 승인 흐름으로 도감 이미지가 됨.
-- 사진은 인증과 같은 비공개 저장소(pc-proofs, 본인 폴더)에 올라감. 공개 동의는 필수. 여러 번 실행해도 안전합니다.

create table if not exists public.photocard_suggestions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  member text not null,
  source text not null check (length(source) between 1 and 40),
  album text not null check (length(album) between 1 and 60),
  label text not null default '' check (length(label) <= 60),
  note text not null default '' check (length(note) <= 300),
  photo_path text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  card_id bigint references public.photocard_catalog(id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists photocard_suggestions_status_idx on public.photocard_suggestions (status, created_at);
alter table public.photocard_suggestions enable row level security;
revoke all on public.photocard_suggestions from public, anon;
grant select, insert, delete on public.photocard_suggestions to authenticated;
grant update on public.photocard_suggestions to authenticated;

drop policy if exists "own suggestions or admin" on public.photocard_suggestions;
create policy "own suggestions or admin" on public.photocard_suggestions
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- 제보: 본인 폴더 사진만, 확인 대기 중인 제보는 한 사람당 20건까지
drop policy if exists "users suggest cards" on public.photocard_suggestions;
create policy "users suggest cards" on public.photocard_suggestions
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and not public.is_banned()
    and status = 'pending'
    and reviewed_at is null
    and card_id is null
    and photo_path like auth.uid()::text || '/%'
    and (select count(*) from public.photocard_suggestions s where s.user_id = auth.uid() and s.status = 'pending') < 20
  );

drop policy if exists "admins review suggestions" on public.photocard_suggestions;
create policy "admins review suggestions" on public.photocard_suggestions
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "delete own pending suggestion" on public.photocard_suggestions;
create policy "delete own pending suggestion" on public.photocard_suggestions
  for delete to authenticated using ((user_id = auth.uid() and status = 'pending') or public.is_admin());

-- 승인: 운영자가 다듬은 이름으로 도감 카드를 만들고(같은 카드가 있으면 그 카드), 제보자의 인증(대기)을 만들어 번호를 돌려줌.
-- 이후 앱이 기존 approveProof 로 인증을 승인 → 도감 이미지·첫 제공자 기록
create or replace function public.accept_photocard_suggestion(p_id bigint, p_source text, p_album text, p_member text, p_label text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.photocard_suggestions;
  card bigint;
  proof bigint;
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  select * into s from public.photocard_suggestions where id = p_id and status = 'pending' for update;
  if not found then
    return null;
  end if;

  select id into card from public.photocard_catalog
    where source = p_source and album = p_album and member = p_member and label = p_label;
  if card is null then
    insert into public.photocard_catalog (source, album, member, label, sort)
    values (p_source, p_album, p_member, p_label,
            coalesce((select max(sort) + 1 from public.photocard_catalog where album = p_album), 0))
    returning id into card;
  end if;

  insert into public.photocard_collections (card_id, user_id, photo_path, share_image)
  values (card, s.user_id, s.photo_path, true)
  on conflict do nothing
  returning id into proof;

  update public.photocard_suggestions set status = 'approved', card_id = card, reviewed_at = now() where id = p_id;
  return proof;
end;
$$;
revoke all on function public.accept_photocard_suggestion(bigint, text, text, text, text) from public, anon;
grant execute on function public.accept_photocard_suggestion(bigint, text, text, text, text) to authenticated;
