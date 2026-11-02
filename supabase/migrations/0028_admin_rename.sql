-- 운영자가 회원 닉네임을 강제로 바꾸기
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0027 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 새 닉네임을 적으면 그 이름으로 바꾸고(규칙·중복 검사), 비워 두면 임시 닉네임(user_…)으로 바꿔서
-- 회원이 다음 접속 때 새 닉네임을 정하게 함(nickname_set = false). 운영자 닉네임은 못 바꿈.

create or replace function public.admin_rename_member(p_user uuid, p_nickname text default null)
returns text
language plpgsql
security definer set search_path = ''
as $$
declare
  n text := btrim(coalesce(p_nickname, ''));
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  if exists (select 1 from public.profiles where id = p_user and is_admin) then
    raise exception '운영자 닉네임은 바꿀 수 없어요';
  end if;
  if n = '' then
    n := 'user_' || left(replace(p_user::text, '-', ''), 12);
    update public.profiles set nickname = n, nickname_set = false where id = p_user;
  else
    if not public.nickname_format_ok(n) or lower(n) ~ '(운영자|관리자|admin)' then
      raise exception '닉네임은 한글·영문·숫자 2~20자만 쓸 수 있어요';
    end if;
    if exists (select 1 from public.profiles where lower(btrim(nickname)) = lower(n) and id <> p_user) then
      raise exception '이미 쓰고 있는 닉네임이에요';
    end if;
    update public.profiles set nickname = n, nickname_set = true where id = p_user;
  end if;
  if not found then
    raise exception '회원을 찾을 수 없어요';
  end if;
  return n;
end;
$$;
revoke execute on function public.admin_rename_member(uuid, text) from public, anon;
grant execute on function public.admin_rename_member(uuid, text) to authenticated;
