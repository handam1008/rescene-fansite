-- 포카 도감 경험치: 인증이 승인되면 +10, 빈 카드를 처음 채운 사람(도감 개척)은 +20 더
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 됩니다.
-- 0001 ~ 0031 을 먼저 실행한 상태여야 하고, 여러 번 실행해도 안전합니다.
--
-- 신청만으로는 주지 않고 운영자가 승인했을 때만 (도배 방지). 같은 인증·카드로 두 번 받지 않음.

alter table public.exp_events drop constraint if exists exp_events_kind_check;
alter table public.exp_events add constraint exp_events_kind_check
  check (kind in ('attend', 'streak', 'liked', 'post', 'quiz', 'admin', 'proof', 'pioneer'));

create or replace function public.exp_on_proof()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    perform public.add_exp(new.user_id, 'proof', 10, 'proof:' || new.id);
  end if;
  return null;
end;
$$;
drop trigger if exists photocard_collections_exp on public.photocard_collections;
create trigger photocard_collections_exp after update of status on public.photocard_collections
  for each row execute function public.exp_on_proof();

create or replace function public.exp_on_pioneer()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if new.first_contributor is not null and old.first_contributor is null then
    perform public.add_exp(new.first_contributor, 'pioneer', 20, 'pioneer:' || new.id);
  end if;
  return null;
end;
$$;
drop trigger if exists photocard_catalog_exp on public.photocard_catalog;
create trigger photocard_catalog_exp after update of first_contributor on public.photocard_catalog
  for each row execute function public.exp_on_pioneer();

revoke execute on function public.exp_on_proof() from public, anon, authenticated;
revoke execute on function public.exp_on_pioneer() from public, anon, authenticated;

-- 지금까지 승인된 인증·개척한 카드도 채우기
insert into public.exp_events (user_id, kind, amount, ref, day, created_at)
select c.user_id, 'proof', 10, 'proof:' || c.id,
       (coalesce(c.reviewed_at, c.created_at) at time zone 'Asia/Seoul')::date, coalesce(c.reviewed_at, c.created_at)
from public.photocard_collections c
where c.status = 'approved'
on conflict (kind, ref) do nothing;

insert into public.exp_events (user_id, kind, amount, ref, day, created_at)
select k.first_contributor, 'pioneer', 20, 'pioneer:' || k.id,
       (coalesce(k.filled_at, k.created_at) at time zone 'Asia/Seoul')::date, coalesce(k.filled_at, k.created_at)
from public.photocard_catalog k
join public.profiles p on p.id = k.first_contributor
where k.first_contributor is not null
on conflict (kind, ref) do nothing;

update public.profiles p
set exp = coalesce((select sum(e.amount) from public.exp_events e where e.user_id = p.id), 0);
