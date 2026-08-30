-- Run 001_location_sharing.sql before this migration.
do $$
begin
  if to_regclass('public.location_requests') is null then
    raise exception 'Missing public.location_requests. Run 001_location_sharing.sql first.';
  end if;
end;
$$;

alter table public.location_requests add column if not exists owner_secret text;
alter table public.location_requests alter column requester_id drop not null;
create index if not exists location_requests_owner_secret_idx on public.location_requests(owner_secret);

create or replace function public.create_location_request(owner_secret text, request_token text)
returns setof public.location_requests
language plpgsql security definer set search_path = public
as $$
begin
  if length(owner_secret) < 32 or length(request_token) < 20 then raise exception 'invalid request credentials'; end if;
  return query insert into public.location_requests(requester_id, owner_secret, token)
    values (null, owner_secret, request_token) returning *;
end;
$$;

create or replace function public.get_my_location_requests(owner_secret text)
returns setof public.location_requests
language sql security definer set search_path = public
as $$ select * from public.location_requests where location_requests.owner_secret = get_my_location_requests.owner_secret order by created_at desc; $$;

create or replace function public.get_my_location_shares(owner_secret text)
returns setof public.location_shares
language sql security definer set search_path = public
as $$
  select s.* from public.location_shares s join public.location_requests r on r.id = s.request_id
  where r.owner_secret = get_my_location_shares.owner_secret;
$$;

create or replace function public.cancel_location_request(owner_secret text, request_id uuid)
returns void language sql security definer set search_path = public
as $$ update public.location_requests set status = 'cancelled' where id = cancel_location_request.request_id and location_requests.owner_secret = cancel_location_request.owner_secret and status = 'pending'; $$;

revoke all on function public.create_location_request(text, text) from public;
grant execute on function public.create_location_request(text, text) to anon, authenticated;
revoke all on function public.get_my_location_requests(text) from public;
grant execute on function public.get_my_location_requests(text) to anon, authenticated;
revoke all on function public.get_my_location_shares(text) from public;
grant execute on function public.get_my_location_shares(text) to anon, authenticated;
revoke all on function public.cancel_location_request(text, uuid) from public;
grant execute on function public.cancel_location_request(text, uuid) to anon, authenticated;
