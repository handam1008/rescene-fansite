-- 푸시 알림: "투표 알림 받기"를 누른 회원의 기기 주소를 저장
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0035 를 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 알림을 보내는 쪽(/api/cron/vote-reminder)은 서버 비밀 키(service role)로 읽음. 회원은 자기 것만 보고 지움.
-- 탈퇴하면 같이 지워짐. 알림 끄기를 누르거나 기기에서 알림을 막으면 지워짐.

create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 1000 and endpoint ~ '^https://'),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  locale text not null default 'ko' check (locale in ('ko', 'ja', 'en')),
  created_at timestamptz not null default now(),
  last_sent_on date
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "own push subscriptions" on public.push_subscriptions;
create policy "own push subscriptions" on public.push_subscriptions
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "add own push subscription" on public.push_subscriptions;
create policy "add own push subscription" on public.push_subscriptions
  for insert to authenticated with check (auth.uid() = user_id and not public.is_banned());

drop policy if exists "remove own push subscription" on public.push_subscriptions;
create policy "remove own push subscription" on public.push_subscriptions
  for delete to authenticated using (auth.uid() = user_id);

revoke update on public.push_subscriptions from anon, authenticated;

-- 같은 기기로 다시 켜면(다른 계정 포함) 예전 줄을 지우고 새로 등록
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_locale text)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'login required';
  end if;
  if public.is_banned() then
    raise exception 'banned';
  end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, locale)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, case when p_locale in ('ko', 'ja', 'en') then p_locale else 'ko' end);
end;
$$;
revoke execute on function public.save_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;

-- 운영자: 알림 받는 회원 수
create or replace function public.admin_push_stats()
returns table (devices bigint, members bigint)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return query select count(*), count(distinct s.user_id) from public.push_subscriptions s;
end;
$$;
revoke execute on function public.admin_push_stats() from public, anon;
grant execute on function public.admin_push_stats() to authenticated;
