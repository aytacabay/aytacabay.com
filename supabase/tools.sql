-- Single public catalog of local modules. No user files or usage history.
create table public.site_tools (
  id smallint primary key default 1 check (id = 1),
  settings jsonb not null default '[]'::jsonb
    check (jsonb_typeof(settings) = 'array' and octet_length(settings::text) <= 65536),
  revision uuid not null default gen_random_uuid()
);

alter table public.site_tools enable row level security;
alter table public.site_tools force row level security;
revoke all on public.site_tools from public, anon, authenticated;
grant select on public.site_tools to anon, authenticated;
grant update (settings, revision) on public.site_tools to authenticated;
create policy site_tools_public_read on public.site_tools
  for select to anon, authenticated using (id = 1);
create policy site_tools_admin_edit on public.site_tools
  for update to authenticated
  using (exists (select 1 from public.site_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.site_admins where user_id = (select auth.uid())));
insert into public.site_tools default values;
