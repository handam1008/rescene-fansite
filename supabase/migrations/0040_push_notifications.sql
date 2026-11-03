-- 푸시 알림 늘리기: 아침 투표 알림 + 사이트 알림(댓글·답글·문의 답변)을 휴대폰으로도
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0039 를 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- notifications 에 새 줄이 생기면 pg_net 으로 사이트의 /api/push/notify 에 { id } 만 보냄.
-- 보내기가 실패해도 댓글·답변 저장은 그대로 됨 (예외를 삼킴). 사이트 주소가 바뀌면 아래 url 도 바꾸기.

create extension if not exists pg_net with schema extensions;

alter table public.push_subscriptions add column if not exists last_morning_on date;
alter table public.notifications add column if not exists pushed_at timestamptz;

create or replace function public.push_on_notification()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  begin
    perform net.http_post(
      url := 'https://rescene-fansite.vercel.app/api/push/notify',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type": "application/json"}'::jsonb,
      timeout_milliseconds := 5000
    );
  exception when others then
    null;
  end;
  return null;
end;
$$;
revoke execute on function public.push_on_notification() from public, anon, authenticated;

drop trigger if exists notifications_push on public.notifications;
create trigger notifications_push after insert on public.notifications
  for each row execute function public.push_on_notification();
