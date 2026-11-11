-- 운영자가 회원 한 명에게 메시지(알림 + 휴대폰 푸시)를 보내는 기능. 알림 종류에 'admin_message' 추가
-- 0046 다음에 실행하세요(0046을 건너뛰어도 이 파일에 'inquiry_new'가 들어 있어 괜찮아요). 여러 번 실행해도 안전합니다.

alter table public.notifications add column if not exists message text
  check (message is null or char_length(message) between 1 and 500);

alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('comment', 'inquiry', 'reply', 'inquiry_new', 'admin_message'));

-- 운영자만 보낼 수 있음. notifications 에 들어가면 0040 트리거가 푸시도 보냄
create or replace function public.admin_send_message(p_user uuid, p_message text)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  msg text := btrim(coalesce(p_message, ''));
begin
  if not public.is_admin() then
    raise exception '운영자만 보낼 수 있어요.';
  end if;
  if char_length(msg) = 0 or char_length(msg) > 500 then
    raise exception '메시지는 1~500자로 적어 주세요.';
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception '회원을 찾을 수 없어요.';
  end if;
  insert into public.notifications (user_id, type, actor_id, message)
  values (p_user, 'admin_message', auth.uid(), msg);
end;
$$;
revoke execute on function public.admin_send_message(uuid, text) from public, anon;
grant execute on function public.admin_send_message(uuid, text) to authenticated;
