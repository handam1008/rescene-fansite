-- 포카 도감: 운영자 화면에서 AI 찾기용 특징값 자동 갱신 (2026-12-08)
-- 인증 승인·이미지 교체로 도감 사진이 바뀌면, 운영자가 /admin 을 열어 둔 브라우저가 특징값을 계산해 이 함수로 저장.
-- 운영자만 저장 가능. 계산 당시 사진(p_path)이 지금 도감 사진과 다르면 저장하지 않음. 여러 번 실행해도 안전합니다.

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
  if length(p_vec) <> 684 or not exists (select 1 from public.photocard_catalog where id = p_card and image_path = p_path) then
    return false;
  end if;
  insert into public.photocard_embeddings (card_id, image_path, vec) values (p_card, p_path, p_vec)
  on conflict (card_id) do update set image_path = excluded.image_path, vec = excluded.vec, updated_at = now();
  return true;
end;
$$;
revoke all on function public.save_card_embedding(bigint, text, text) from public, anon;
grant execute on function public.save_card_embedding(bigint, text, text) to authenticated;
