-- 포카 도감: AI 일괄 처리에서 "도감에 맞는 카드가 없는" 인증을 제보로 돌리기 (2026-12-08)
-- 운영자 요청: 이미지가 있는 카드 인증이 그 사진과 다르고, 도감의 다른 카드와도 맞지 않으면 → 새 카드가 필요하니
-- 인증을 '도감에 없는 카드 제보'(0072)로 옮김. 세트·출처는 회원이 고른 카드 것을 미리 채워 두고, 운영자가 이름만 정해 승인.
-- 공개 동의(share_image)한 인증만. 운영자만. 여러 번 실행해도 안전합니다.

create or replace function public.proof_to_suggestion(p_proof bigint)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.photocard_collections;
  k public.photocard_catalog;
  sid bigint;
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  select * into c from public.photocard_collections where id = p_proof and status = 'pending' and share_image for update;
  if not found then
    return null;
  end if;
  select * into k from public.photocard_catalog where id = c.card_id;
  insert into public.photocard_suggestions (user_id, member, source, album, label, note, photo_path)
  values (c.user_id, k.member, coalesce(k.source, '앨범'), k.album, '',
          'AI: 회원이 고른 카드(' || k.label || ')와 다르고 도감에 맞는 카드가 없어 제보로 옮김', c.photo_path)
  returning id into sid;
  delete from public.photocard_collections where id = p_proof;
  return sid;
end;
$$;
revoke all on function public.proof_to_suggestion(bigint) from public, anon;
grant execute on function public.proof_to_suggestion(bigint) to authenticated;
