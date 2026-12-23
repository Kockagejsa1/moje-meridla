create table public.meter_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and payload ? 'readings' and payload ? 'enabled' and jsonb_typeof(payload->'readings')='array' and jsonb_typeof(payload->'enabled')='array'),
  revision bigint not null default 1 check (revision>0),
  updated_at timestamptz not null default now()
);
alter table public.meter_state enable row level security;
revoke all on table public.meter_state from public, anon, authenticated;
grant select on table public.meter_state to authenticated;
grant insert (user_id,payload) on table public.meter_state to authenticated;
grant update (payload) on table public.meter_state to authenticated;
create policy meter_select_own on public.meter_state for select to authenticated using ((select auth.uid())=user_id);
create policy meter_insert_own on public.meter_state for insert to authenticated with check ((select auth.uid())=user_id);
create policy meter_update_own on public.meter_state for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create function public.meter_state_revision() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := pg_catalog.now();
  return new;
end; $$;
revoke all on function public.meter_state_revision() from public, anon, authenticated;
create trigger meter_state_revision_trigger before update on public.meter_state for each row execute function public.meter_state_revision();
