-- Run after schema.sql. Only the public biography belongs in this single row.
create table public.site_profile (
  id smallint primary key default 1 check (id = 1),
  display_name text not null check (length(btrim(display_name)) between 1 and 80),
  title_tr text not null check (length(btrim(title_tr)) between 1 and 80),
  title_en text not null check (length(btrim(title_en)) between 1 and 80),
  location_tr text not null check (length(location_tr) <= 60),
  location_en text not null check (length(location_en) <= 60),
  bio_tr text not null check (length(btrim(bio_tr)) between 1 and 600),
  bio_en text not null check (length(btrim(bio_en)) between 1 and 600),
  revision uuid not null default gen_random_uuid()
);

alter table public.site_profile enable row level security;
alter table public.site_profile force row level security;
revoke all on public.site_profile from public, anon, authenticated;
grant select on public.site_profile to anon, authenticated;
grant update (display_name, title_tr, title_en, location_tr, location_en, bio_tr, bio_en, revision)
  on public.site_profile to authenticated;
create policy site_profile_public_read on public.site_profile
  for select to anon, authenticated using (id = 1);
create policy site_profile_admin_edit on public.site_profile
  for update to authenticated
  using (exists (select 1 from public.site_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.site_admins where user_id = (select auth.uid())));

insert into public.site_profile
  (display_name, title_tr, title_en, location_tr, location_en, bio_tr, bio_en)
values (
  'Aytaç Abay', 'Yazılım geliştirici', 'Software developer', 'Kıbrıs', 'Cyprus',
  'Swift ve React Native ile iOS ve Android uygulamaları geliştiriyorum. Projelerim arasında dosya yönetimi uygulaması Cleantin ve çok oyunculu mobil oyun Foxy Clash var.

Web arayüzlerinde React kullanıyorum. Node.js ve PostgreSQL ile API’ler ve gerçek zamanlı servisler geliştiriyorum.',
  'I build iOS and Android apps with Swift and React Native. My projects include Cleantin, a file management app, and Foxy Clash, a multiplayer mobile game.

I use React for web interfaces and build APIs and real-time services with Node.js and PostgreSQL.'
);
