-- Only apply after the site's existing owner has been enrolled.
do $$ begin
  if not exists (select 1 from public.site_admins) then
    raise exception 'Enroll the first administrator before closing registration';
  end if;
end $$;

create function site_private.require_site_invitation() returns trigger
  language plpgsql security invoker set search_path = '' as $$
begin
  raise exception 'Registration is closed. An administrator invitation is required.'
    using errcode = '42501';
end $$;
revoke all on function site_private.require_site_invitation() from public, anon, authenticated;

-- An AFTER trigger leaves updates, password changes and successful upserts untouched.
create trigger site_invitation_only after insert on auth.users
  for each row when (new.invited_at is null)
  execute function site_private.require_site_invitation();
