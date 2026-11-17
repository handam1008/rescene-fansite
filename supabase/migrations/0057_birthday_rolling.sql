-- 멤버 생일 롤링페이퍼 (/birthday/{멤버}): 멤버마다 하나의 큰 판에 회원이 축하 쪽지를 붙임
-- 여러 번 실행해도 안전합니다.
--
-- 읽기는 누구나, 쓰기는 로그인한 회원만 (write_birthday_message). 한 사람이 멤버마다 해마다 한 장 (다시 쓰면 고쳐짐).
-- 쓸 수 있는 기간은 이 함수 안의 날짜로 정함 (2026: 제나 11/30까지, 미나미 12/2까지). 내 쪽지·운영자는 지울 수 있음.
-- 도배 방지: 5초에 1번, 300자까지.

create table if not exists public.birthday_messages (
  id bigint generated always as identity primary key,
  member text not null check (member ~ '^[a-z]{2,10}$'),
  year smallint not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 300),
  color smallint not null default 0 check (color between 0 and 5),
  sticker text not null default '🎂' check (char_length(sticker) <= 8),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (member, year, user_id)
);
create index if not exists birthday_messages_board_idx on public.birthday_messages (member, year, created_at desc);

alter table public.birthday_messages enable row level security;

drop policy if exists "birthday messages are public" on public.birthday_messages;
create policy "birthday messages are public" on public.birthday_messages
  for select to anon, authenticated using (true);

drop policy if exists "delete own or admin birthday message" on public.birthday_messages;
create policy "delete own or admin birthday message" on public.birthday_messages
  for delete to authenticated using (auth.uid() = user_id or public.is_admin());

revoke insert, update, truncate, references, trigger on public.birthday_messages from anon, authenticated;
revoke delete on public.birthday_messages from anon;

create or replace function public.write_birthday_message(p_member text, p_content text, p_color integer, p_sticker text)
returns bigint
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  body text := btrim(coalesce(p_content, ''));
  closes timestamptz;
  yr smallint;
  new_id bigint;
begin
  if me is null then
    raise exception 'login required';
  end if;
  if public.is_banned() then
    raise exception 'banned';
  end if;
  -- 멤버별 마감 (생일 + 3일). 다음 생일 때 여기만 바꾸면 됨
  closes := case p_member
    when 'zena' then timestamptz '2026-12-01 00:00:00+09'
    when 'minami' then timestamptz '2026-12-03 00:00:00+09'
  end;
  if closes is null or now() >= closes then
    raise exception 'closed';
  end if;
  yr := extract(year from closes at time zone 'Asia/Seoul')::smallint;
  if char_length(body) < 1 or char_length(body) > 300 then
    raise exception 'bad length';
  end if;
  if coalesce(p_sticker, '') not in ('🎂', '🎉', '💜', '🌸', '⭐', '🐰', '🍓', '🎁') then
    raise exception 'bad sticker';
  end if;
  if exists (
    select 1 from public.birthday_messages b
    where b.user_id = me and b.updated_at > now() - interval '5 seconds'
  ) then
    raise exception 'too fast';
  end if;
  insert into public.birthday_messages (member, year, user_id, content, color, sticker)
  values (p_member, yr, me, body, least(greatest(coalesce(p_color, 0), 0), 5), p_sticker)
  on conflict (member, year, user_id) do update
    set content = excluded.content, color = excluded.color, sticker = excluded.sticker, updated_at = now()
  returning id into new_id;
  return new_id;
end;
$$;
revoke execute on function public.write_birthday_message(text, text, integer, text) from public, anon;
grant execute on function public.write_birthday_message(text, text, integer, text) to authenticated;
