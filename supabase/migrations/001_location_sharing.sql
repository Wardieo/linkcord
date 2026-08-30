create extension if not exists pgcrypto;

create table if not exists public.location_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  token text not null unique check (length(token) >= 20),
  status text not null default 'pending' check (status in ('pending', 'shared', 'expired', 'cancelled')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 minutes')
);
create table if not exists public.location_shares (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.location_requests(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy double precision not null check (accuracy >= 0),
  shared_at timestamptz not null default now()
);
create index if not exists location_requests_requester_idx on public.location_requests(requester_id);
create index if not exists location_requests_token_idx on public.location_requests(token);
alter table public.location_requests enable row level security;
alter table public.location_shares enable row level security;
create policy "requesters manage their requests" on public.location_requests for all to authenticated using (requester_id = auth.uid()) with check (requester_id = auth.uid());
create policy "requesters view their shares" on public.location_shares for select to authenticated using (exists (select 1 from public.location_requests r where r.id = request_id and r.requester_id = auth.uid()));

create or replace function public.get_location_request(request_token text)
returns table(id uuid, token text, status text, created_at timestamptz, expires_at timestamptz, requester_label text)
language sql security definer set search_path = public
as $$
  select r.id, r.token,
    case when r.expires_at <= now() and r.status = 'pending' then 'expired' else r.status end,
    r.created_at, r.expires_at, 'Someone'::text
  from public.location_requests r where r.token = request_token limit 1;
$$;
create or replace function public.submit_location_share(request_token text, share_latitude double precision, share_longitude double precision, share_accuracy double precision)
returns uuid language plpgsql security definer set search_path = public
as $$
declare request_id_value uuid; share_id uuid;
begin
  select id into request_id_value from public.location_requests where token = request_token and status = 'pending' and expires_at > now() for update;
  if request_id_value is null then raise exception 'location request is not active'; end if;
  insert into public.location_shares(request_id, latitude, longitude, accuracy) values (request_id_value, share_latitude, share_longitude, share_accuracy) returning id into share_id;
  update public.location_requests set status = 'shared' where id = request_id_value;
  return share_id;
end;
$$;
revoke all on function public.get_location_request(text) from public;
grant execute on function public.get_location_request(text) to anon, authenticated;
revoke all on function public.submit_location_share(text, double precision, double precision, double precision) from public;
grant execute on function public.submit_location_share(text, double precision, double precision, double precision) to anon, authenticated;
alter table public.location_shares replica identity full;
alter publication supabase_realtime add table public.location_shares;
alter publication supabase_realtime add table public.location_requests;
