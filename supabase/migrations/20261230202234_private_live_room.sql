-- One pinned owner, one disposable signalling slot. No media or chat storage.
create schema live_private;
revoke all on schema live_private from public, anon, authenticated;
create table live_private.owner (
  singleton boolean primary key default true check(singleton),
  uid uuid not null references auth.users(id) on delete cascade
);
insert into live_private.owner(uid)
  select user_id from public.site_admins where (select count(*) from public.site_admins)=1;
do $$ begin
  if not exists(select 1 from live_private.owner) then raise exception 'Expected exactly one site owner'; end if;
end $$;

create table live_private.room (
  singleton boolean primary key default true check(singleton),
  generation uuid not null default gen_random_uuid(),
  owner_session uuid not null references auth.sessions(id) on delete cascade,
  invite bytea, guest bytea,
  phase text not null check (phase in ('waiting','pending','offered','answered','connected')),
  request text, offer text, answer text,
  expires timestamptz not null,
  host_until timestamptz not null,
  guest_until timestamptz
);
alter table live_private.room enable row level security;
alter table live_private.owner enable row level security;
revoke all on all tables in schema live_private from public, anon, authenticated;
-- The only privileged entry point. Untrusted clients have no table grants.
create function live_private.dispatch(op text, room_id uuid, ticket text, client_key text, payload text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  sid uuid := nullif(auth.jwt()->>'session_id','')::uuid;
  host boolean := false;
  guest_ok boolean := false;
  r live_private.room;
  ts timestamptz := clock_timestamp();
  missing constant jsonb := '{"state":"closed"}';
  denied constant jsonb := '{"state":"denied"}';
  guest_hash bytea;
  invitation bytea;
begin
  if op is null or length(op)>12 or octet_length(payload)>48000
    or octet_length(ticket)>64 or octet_length(client_key)>64 then return denied; end if;
  if actor is not null and sid is not null then
    select exists(select 1 from live_private.owner o
        join public.site_admins a on a.user_id=o.uid
        join auth.sessions s on s.user_id=o.uid and s.id=sid
        where o.uid=actor and (s.not_after is null or s.not_after>ts)) into host;
  end if;
  if ticket ~ '^[0-9a-f]{64}$' then invitation:=sha256(convert_to(ticket,'UTF8')); end if;
  if client_key ~ '^[0-9a-f]{64}$' then guest_hash:=sha256(convert_to(client_key,'UTF8')); end if;
  if not host and (room_id is null or (guest_hash is null and invitation is null)) then return denied; end if;
  if op='create' then
    if not host or invitation is null or room_id is null then return denied; end if;
    -- Unique slot and conditional replacement serialize concurrent creators.
    insert into live_private.room as old(generation,owner_session,invite,phase,expires,host_until)
      values(room_id,sid,invitation,'waiting',ts+interval '5 min',ts+interval '90 sec')
      on conflict(singleton) do update set generation=excluded.generation,owner_session=sid,
        invite=invitation,guest=null,phase='waiting',request=null,offer=null,answer=null,
        expires=excluded.expires,host_until=excluded.host_until,guest_until=null
      where least(old.expires,old.host_until,old.guest_until)<=ts
      returning * into r;
    if not found then return '{"state":"busy"}'; end if;
  else
    if op='status' and not host then return denied; end if;
    select * into r from live_private.room where (host and op='status') or generation=room_id for update;
    ts:=clock_timestamp();
    if not found then return missing; end if;
    if least(r.expires,r.host_until,r.guest_until)<=ts then
      delete from live_private.room where generation=r.generation;
      return missing;
    end if;
    if host and op='status' then return jsonb_build_object('state',r.phase,'id',r.generation); end if;
    if host and op='revoke' then
      delete from live_private.room where generation=room_id;
      return missing;
    end if;
    host:=host and r.owner_session=sid;
    guest_ok:=coalesce(r.guest=guest_hash,false);
    if op in ('peek','join') then
      if r.phase<>'waiting' or invitation is null or r.invite is distinct from invitation then return missing; end if;
      if op='peek' then return '{"state":"waiting"}'; end if;
      if guest_hash is null or coalesce(octet_length(payload),0) not between 20 and 1024 then return denied; end if;
      update live_private.room set guest=guest_hash,invite=null,request=payload,phase='pending',
        guest_until=ts+interval '90 sec' where generation=room_id returning * into r;
    elsif not (host or guest_ok) then return denied;
    elsif op='close' then
      delete from live_private.room where generation=room_id;
      return missing;
    elsif op='poll' then
      if host and r.host_until < ts+interval '68 sec' then
        update live_private.room set host_until=ts+interval '90 sec' where generation=room_id;
      elsif guest_ok and r.guest_until < ts+interval '68 sec' then
        update live_private.room set guest_until=ts+interval '90 sec' where generation=room_id;
      end if;
    elsif host and op='offer' and r.phase='pending' and octet_length(payload)>20 then
      update live_private.room set phase='offered',offer=payload,request=null,
        expires=ts+interval '90 sec' where generation=room_id returning * into r;
    elsif guest_ok and op='answer' and r.phase='offered' and octet_length(payload)>20 then
      update live_private.room set phase='answered',answer=payload,offer=null
        where generation=room_id returning * into r;
    elsif host and op='connected' and r.phase='answered' then
      update live_private.room set phase='connected',answer=null,expires=ts+interval '6 hours',
        host_until=ts+interval '90 sec',guest_until=ts+interval '90 sec'
        where generation=room_id returning * into r;
    else return denied;
    end if;
  end if;
  return jsonb_build_object('state',r.phase,'seconds',ceil(extract(epoch from r.expires-ts)),
    'data',case when host then coalesce(r.request,r.answer) else r.offer end);
end $$;

revoke execute on function live_private.dispatch from public,anon,authenticated;
grant usage on schema live_private to anon,authenticated;
grant execute on function live_private.dispatch to anon,authenticated;
create function public.site_live(op text,room_id uuid default null,ticket text default null,
    client_key text default null,payload text default null)
returns jsonb language sql security invoker set search_path='' as $$
  select live_private.dispatch(op,room_id,ticket,client_key,payload)
$$;
revoke execute on function public.site_live from public,anon,authenticated;
grant execute on function public.site_live to anon,authenticated;
notify pgrst,'reload schema';
