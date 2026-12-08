-- 포카 도감: AI 찾기 모델을 CLIP → DINOv2(small) 로 교체 (2026-12-08)
-- 운영자 제보: 비슷한 구도의 다른 유닛 카드를 CLIP 이 구분 못 함. DINOv2 는 같은 사진 찾기에 강함 (시험 5/5).
-- 특징값 길이가 512 → 384 로 바뀌어 기존 값은 모두 지우고 scripts/embed-catalog.mjs 로 다시 계산.
-- 저장 함수의 길이 확인도 384개(int8 base64 512자)로 바꿈.

delete from public.photocard_embeddings where length(vec) <> 512;

create or replace function public.save_card_embedding(p_card bigint, p_path text, p_vec text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  if length(p_vec) <> 512 or not exists (select 1 from public.photocard_catalog where id = p_card and image_path = p_path) then
    return false;
  end if;
  insert into public.photocard_embeddings (card_id, image_path, vec) values (p_card, p_path, p_vec)
  on conflict (card_id) do update set image_path = excluded.image_path, vec = excluded.vec, updated_at = now();
  return true;
end;
$$;
revoke all on function public.save_card_embedding(bigint, text, text) from public, anon;
grant execute on function public.save_card_embedding(bigint, text, text) to authenticated;
