-- 새 문의가 오면 운영자에게 알림(+휴대폰 푸시). 알림 종류에 'inquiry_new' 추가
-- 0040(푸시 트리거)까지 실행한 상태에서 실행하세요. 여러 번 실행해도 안전합니다.

alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('comment', 'inquiry', 'reply', 'inquiry_new'));

-- 문의가 들어오면 운영자 전원에게 알림 한 줄 (운영자가 직접 보낸 문의는 본인에게 안 보냄)
-- notifications 에 들어가면 0040 트리거가 /api/push/notify 를 불러 휴대폰 푸시도 감
create or replace function public.notify_admins_new_inquiry()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, type, inquiry_id, actor_id)
  select p.id, 'inquiry_new', new.id, new.user_id
    from public.profiles p
   where p.is_admin and p.id is distinct from new.user_id;
  return new;
end;
$$;
revoke execute on function public.notify_admins_new_inquiry() from public, anon, authenticated;

drop trigger if exists inquiries_notify_admins on public.inquiries;
create trigger inquiries_notify_admins after insert on public.inquiries
  for each row execute function public.notify_admins_new_inquiry();
