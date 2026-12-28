-- Site catalog for aytacabay.com. One row holds the full app list.
create table if not exists public.site_catalog (
  id smallint primary key default 1 check (id = 1),
  apps jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.site_catalog (id, apps)
values (1, '[]'::jsonb)
on conflict (id) do nothing;

alter table public.site_catalog enable row level security;
alter table public.site_catalog force row level security;

revoke all on table public.site_catalog from anon, authenticated, service_role;
grant select on table public.site_catalog to anon, authenticated;
grant insert, update on table public.site_catalog to authenticated;
grant select, insert, update, delete on table public.site_catalog to service_role;

drop policy if exists site_catalog_public_read on public.site_catalog;
create policy site_catalog_public_read
  on public.site_catalog
  for select
  to anon, authenticated
  using (true);

drop policy if exists site_catalog_owner_insert on public.site_catalog;
create policy site_catalog_owner_insert
  on public.site_catalog
  for insert
  to authenticated
  with check (
    ((select auth.jwt()) ->> 'email') in ('aytac.abay@outlook.com', 'aytacabay0@gmail.com')
  );

drop policy if exists site_catalog_owner_update on public.site_catalog;
create policy site_catalog_owner_update
  on public.site_catalog
  for update
  to authenticated
  using (
    ((select auth.jwt()) ->> 'email') in ('aytac.abay@outlook.com', 'aytacabay0@gmail.com')
  )
  with check (
    ((select auth.jwt()) ->> 'email') in ('aytac.abay@outlook.com', 'aytacabay0@gmail.com')
  );
