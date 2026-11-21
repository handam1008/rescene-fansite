-- 공식영상 탭 (/videos): 리센느 공식 유튜브 영상마다 좋아요 + 소감(댓글)
-- 여러 번 실행해도 안전합니다. 영상 목록 자체는 유튜브 RSS 에서 받아서 DB 에 없음 (video_id = 유튜브 영상 ID 11자).
--
-- 소감: 읽기는 누구나, 쓰기는 로그인 회원만 (add_video_comment). 내 소감·운영자는 지울 수 있음.
--   도배 방지: 같은 영상에 한 사람 10개까지, 10초에 1개. 300자까지.
-- 좋아요: 한 사람이 영상마다 한 번 (toggle_video_like 로 누르기/취소). 누가 눌렀는지는 공개하지 않고 수만 보여 줌.

create table if not exists public.video_comments (
  id bigint generated always as identity primary key,
  video_id text not null check (video_id ~ '^[A-Za-z0-9_-]{11}$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists video_comments_video_idx on public.video_comments (video_id, created_at desc);

alter table public.video_comments enable row level security;

drop policy if exists "video comments are public" on public.video_comments;
create policy "video comments are public" on public.video_comments
  for select to anon, authenticated using (true);

drop policy if exists "delete own or admin video comment" on public.video_comments;
create policy "delete own or admin video comment" on public.video_comments
  for delete to authenticated using (auth.uid() = user_id or public.is_admin());

revoke insert, update, truncate, references, trigger on public.video_comments from anon, authenticated;
revoke delete on public.video_comments from anon;

create table if not exists public.video_likes (
  video_id text not null check (video_id ~ '^[A-Za-z0-9_-]{11}$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (video_id, user_id)
);
create index if not exists video_likes_user_idx on public.video_likes (user_id);

alter table public.video_likes enable row level security;
-- 직접 읽기·쓰기 없음: 아래 함수로만
revoke all on public.video_likes from anon, authenticated;

create or replace function public.add_video_comment(p_video text, p_content text)
returns bigint
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  body text := btrim(coalesce(p_content, ''));
  new_id bigint;
begin
  if me is null then
    raise exception 'login required';
  end if;
  if public.is_banned() then
    raise exception 'banned';
  end if;
  if coalesce(p_video, '') !~ '^[A-Za-z0-9_-]{11}$' then
    raise exception 'bad video';
  end if;
  if char_length(body) < 1 or char_length(body) > 300 then
    raise exception 'bad length';
  end if;
  if (select count(*) from public.video_comments c where c.user_id = me and c.video_id = p_video) >= 10 then
    raise exception 'too many';
  end if;
  if exists (select 1 from public.video_comments c where c.user_id = me and c.created_at > now() - interval '10 seconds') then
    raise exception 'too fast';
  end if;
  insert into public.video_comments (video_id, user_id, content)
  values (p_video, me, body)
  returning id into new_id;
  return new_id;
end;
$$;
revoke execute on function public.add_video_comment(text, text) from public, anon;
grant execute on function public.add_video_comment(text, text) to authenticated;

-- 누르기/취소. 결과: { liked, likes }
create or replace function public.toggle_video_like(p_video text)
returns json
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  now_liked boolean;
begin
  if me is null then
    raise exception 'login required';
  end if;
  if public.is_banned() then
    raise exception 'banned';
  end if;
  if coalesce(p_video, '') !~ '^[A-Za-z0-9_-]{11}$' then
    raise exception 'bad video';
  end if;
  delete from public.video_likes l where l.video_id = p_video and l.user_id = me;
  if found then
    now_liked := false;
  else
    insert into public.video_likes (video_id, user_id) values (p_video, me);
    now_liked := true;
  end if;
  return json_build_object(
    'liked', now_liked,
    'likes', (select count(*) from public.video_likes l where l.video_id = p_video)
  );
end;
$$;
revoke execute on function public.toggle_video_like(text) from public, anon;
grant execute on function public.toggle_video_like(text) to authenticated;

-- 영상 여러 개의 좋아요·소감 수 + 내가 누른 것 (목록 화면 한 번에). 로그인 안 했으면 liked 는 모두 false
create or replace function public.video_stats(p_ids text[])
returns table (video_id text, likes int, comments int, liked boolean)
language sql
stable
security definer set search_path = ''
as $$
  select v.id,
    (select count(*)::int from public.video_likes l where l.video_id = v.id),
    (select count(*)::int from public.video_comments c where c.video_id = v.id),
    exists (select 1 from public.video_likes l where l.video_id = v.id and l.user_id = auth.uid())
  from unnest(p_ids[1:30]) as v(id);
$$;
revoke execute on function public.video_stats(text[]) from public;
grant execute on function public.video_stats(text[]) to anon, authenticated;
