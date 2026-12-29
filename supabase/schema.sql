-- Empty Supabase projects only. Bootstrap the owner privately after setup.
begin;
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
grant select, insert, update, delete on table public.site_catalog to service_role;

drop policy if exists site_catalog_public_read on public.site_catalog;
create policy site_catalog_public_read
  on public.site_catalog
  for select
  to anon, authenticated
  using (true);

create table public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.site_admins enable row level security;
alter table public.site_admins force row level security;
revoke all on public.site_admins from public, anon, authenticated;
grant select on public.site_admins to authenticated;
create policy site_admin_self on public.site_admins for select to authenticated
  using (user_id = (select auth.uid()));

alter table public.site_admins add column username text unique check (username ~ '^[a-z0-9_]{3,48}$');
alter table public.site_admins alter column username set not null;
grant select on public.site_admins to service_role;
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
  values ('site-media', 'site-media', false, 5242880, array['image/png','image/jpeg','image/webp']);

-- Files that leave the published catalog stop being accessible to visitors.
create policy site_media_read on storage.objects for select to anon,authenticated
  using (bucket_id = 'site-media' and exists (
    select 1 from public.site_catalog c cross join lateral jsonb_array_elements(c.apps) a
    where a->'published' = 'true'::jsonb
      and (
        a->>'icon' = 'media/' || name or (a->'screenshots') ? ('media/' || name)
        or a->'en'->>'icon' = 'media/' || name
        or (a->'en'->'screenshots') ? ('media/' || name)
      )
  ));
create policy site_media_owner_read on storage.objects for select to authenticated
  using (bucket_id = 'site-media' and exists (select 1 from public.site_admins where user_id = (select auth.uid())));
create policy site_media_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and name ~ '^[a-f0-9-]{36}[.](png|jpg|webp)$'
    and exists (select 1 from public.site_admins where user_id = (select auth.uid())));
-- site_catalog is a read-only publication. Only site_editor contains drafts.
create table public.site_editor (
  id smallint primary key check (id = 1),
  apps jsonb not null check (jsonb_typeof(apps) = 'array'),
  updated_at timestamptz not null default now()
);
alter table public.site_editor enable row level security;
alter table public.site_editor force row level security;
revoke all on public.site_editor from public, anon, authenticated;
grant select, update(apps) on public.site_editor to authenticated;
create policy site_editor_read on public.site_editor for select to authenticated
  using (exists (select 1 from public.site_admins where user_id = (select auth.uid())));
create policy site_editor_write on public.site_editor for update to authenticated
  using (exists (select 1 from public.site_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.site_admins where user_id = (select auth.uid())));

create schema if not exists site_private;
revoke all on schema site_private from public, anon, authenticated;
create function site_private.publish_catalog() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.site_admins where user_id = auth.uid()) then
    raise exception 'Missing catalog permission';
  end if;
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  update public.site_catalog set apps = (
    select coalesce(jsonb_agg(item order by n), '[]'::jsonb)
    from jsonb_array_elements(new.apps) with ordinality as a(item,n)
    where item -> 'published' = 'true'::jsonb
  ), updated_at = new.updated_at where id = new.id;
  if not found then raise exception 'Missing catalog'; end if;
  return new;
end $$;
revoke execute on function site_private.publish_catalog() from public, anon, authenticated;
create trigger site_editor_publish before update on public.site_editor
  for each row execute function site_private.publish_catalog();

lock table public.site_catalog in share row exclusive mode;
insert into public.site_editor select id,apps,updated_at from public.site_catalog where id=1;
do $$ begin
  if not exists (select 1 from public.site_editor where id=1) then raise exception 'Missing catalog'; end if;
end $$;
drop policy if exists site_catalog_owner_update on public.site_catalog;
revoke update(apps,updated_at) on public.site_catalog from authenticated;
revoke all on public.site_catalog from public, anon, authenticated;
grant select on public.site_catalog to anon,authenticated;
update public.site_catalog c set apps = (
  select coalesce(jsonb_agg(item order by n), '[]'::jsonb)
  from jsonb_array_elements(c.apps) with ordinality as a(item,n)
  where item -> 'published' = 'true'::jsonb
) where exists (select 1 from jsonb_array_elements(c.apps) a where a->'published' is distinct from 'true'::jsonb);
commit;
