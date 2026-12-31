-- Only project headers are exposed for Realtime. All writes go through
-- authenticated functions; clients never receive database credentials.
create schema titan;
revoke all on schema titan from public, anon, authenticated;

create table public.titan_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 60),
  revision integer not null default 0,
  updated_at timestamptz not null default now()
);
-- Project creation is opt-in even if the Auth tenant allows open signups.
create table titan.creators (
  user_id uuid primary key references auth.users on delete cascade
);
create table titan.members (
  project_id uuid references public.titan_projects on delete cascade,
  user_id uuid references auth.users on delete cascade,
  primary key (project_id,user_id)
);
create index members_by_user on titan.members(user_id);
create table titan.records (
  project_id uuid references public.titan_projects on delete cascade,
  key text check (length(key) <= 180 and key ~ '^[a-z]+(:[a-zA-Z0-9_-]+)*$'),
  value jsonb not null,
  primary key (project_id,key)
);
create table titan.history (
  project_id uuid references public.titan_projects on delete cascade,
  revision integer not null,
  author uuid references auth.users on delete set null,
  saved_at timestamptz not null default now(),
  previous jsonb not null,
  primary key (project_id,revision)
);
alter table public.titan_projects enable row level security;
alter table titan.creators enable row level security;
alter table titan.members enable row level security;
alter table titan.records enable row level security;
alter table titan.history enable row level security;
revoke all on public.titan_projects from anon, authenticated, public;
revoke all on all tables in schema titan from public, anon, authenticated;
grant select on public.titan_projects to authenticated;

create function titan.member_of(pid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from titan.members where project_id=pid and user_id=auth.uid())
$$;
revoke all on function titan.member_of from public, anon;
grant execute on function titan.member_of to authenticated;
create policy titan_members_only on public.titan_projects for select to authenticated
  using (titan.member_of(id));

create function public.titan_save(pid uuid, expected integer, patch jsonb)
returns public.titan_projects language plpgsql security definer set search_path = '' as $$
declare
  p public.titan_projects;
  old_data jsonb;
begin
  if auth.uid() is null then raise insufficient_privilege; end if;
  if patch is null or jsonb_typeof(patch) <> 'object' or patch = '{}'::jsonb or octet_length(patch::text)>4000000 then
    raise exception 'invalid_patch';
  end if;
  if pid is null then
    if not exists(select from titan.creators where user_id=auth.uid()) then raise insufficient_privilege; end if;
    insert into public.titan_projects(owner_id,name) values(auth.uid(),patch->>'name') returning id into pid;
    insert into titan.members values(pid,auth.uid());
  end if;
  select * into p from public.titan_projects where id=pid for update;
  if not found or not titan.member_of(pid) then raise insufficient_privilege; end if;
  if p.revision is distinct from expected then raise exception 'stale_revision'; end if;
  select jsonb_object_agg(k,r.value) into old_data from jsonb_object_keys(patch) as keys(k)
    left join titan.records r on r.project_id=pid and r.key=k;
  delete from titan.records where project_id=pid and patch->key='null'::jsonb;
  insert into titan.records(project_id,key,value)
    select pid,key,value from jsonb_each(patch) where value <> 'null'::jsonb
    on conflict(project_id,key) do update set value=excluded.value;
  if (select sum(octet_length(value::text)) from titan.records where project_id=pid)>4000000 then
    raise exception 'project_too_large';
  end if;
  update public.titan_projects set revision=revision+1,updated_at=now(),
    name=case when patch ? 'name' then patch->>'name' else name end
    where id=pid returning * into p;
  insert into titan.history values(pid,p.revision,auth.uid(),now(),old_data);
  delete from titan.history where project_id=pid and revision<=p.revision-100;
  return p;
end $$;

create function public.titan_read(pid uuid, at_revision integer default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.titan_projects; data jsonb; delta jsonb;
begin
  if not titan.member_of(pid) then raise insufficient_privilege; end if;
  select * into strict p from public.titan_projects where id=pid;
  select jsonb_object_agg(key,value) into data from titan.records where project_id=pid;
  if at_revision is not null then
    if not exists(select from titan.history where project_id=pid and revision=at_revision) then raise exception 'unknown_revision'; end if;
    for delta in select previous from titan.history where project_id=pid and revision>at_revision order by revision desc loop
      data := (data || delta) - array(select key from jsonb_each(delta) where value='null'::jsonb);
    end loop;
  end if;
  return jsonb_build_object('revision',coalesce(at_revision,p.revision),'data',data);
end $$;

create function public.titan_history(pid uuid)
returns table(revision int, saved_at timestamptz, author uuid, edits int)
language sql stable security definer set search_path = '' as $$
  select h.revision,h.saved_at,h.author,(select count(*)::int from jsonb_object_keys(h.previous))
  from titan.history h where h.project_id=pid and titan.member_of(pid) order by h.revision desc
$$;

-- Grant access only to an existing, verified account. No emails are sent.
create function public.titan_members(pid uuid, add_email text default null, remove_user uuid default null)
returns table(id uuid, email text)
language plpgsql security definer set search_path = '' as $$
declare owner uuid; target uuid;
begin
  select p.owner_id into owner from public.titan_projects p where p.id=pid for update;
  if owner is null or auth.uid() is distinct from owner then raise insufficient_privilege; end if;
  if add_email is not null then
    select u.id into target from auth.users u where lower(u.email)=lower(btrim(add_email)) and u.email_confirmed_at is not null;
    if target is null then raise exception 'unknown_account'; end if;
    insert into titan.members values(pid,target) on conflict do nothing;
  end if;
  if remove_user is not null and remove_user<>owner then
    delete from titan.members where project_id=pid and user_id=remove_user;
  end if;
  return query select u.id,u.email::text from auth.users u join titan.members m on u.id=m.user_id where m.project_id=pid;
end $$;

revoke all on function public.titan_save, public.titan_read, public.titan_history, public.titan_members from public, anon;
grant execute on function public.titan_save, public.titan_read, public.titan_history, public.titan_members to authenticated;
alter publication supabase_realtime add table public.titan_projects;
