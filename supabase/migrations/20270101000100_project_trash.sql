alter table public.titan_projects add column deleted_at timestamptz;

-- Reads, history and saves all use this predicate. Only the owner sees
-- the header of a trashed project, so it can be restored without reading it.
create or replace function titan.member_of(pid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from titan.members m join public.titan_projects p on p.id=m.project_id
    where m.project_id=pid and m.user_id=auth.uid() and p.deleted_at is null
  )
$$;
alter policy titan_members_only on public.titan_projects
  using (owner_id=auth.uid() or titan.member_of(id));

create function public.titan_trash(pid uuid, expected integer, action text, trashed_at timestamptz default null)
returns void language plpgsql security definer set search_path = '' as $$
declare p public.titan_projects;
begin
  select * into p from public.titan_projects where id=pid for update;
  if not found or p.owner_id is distinct from auth.uid() then raise insufficient_privilege; end if;
  if p.revision is distinct from expected or p.deleted_at is distinct from trashed_at then
    raise exception 'stale_revision';
  end if;
  if action='trash' and p.deleted_at is null then
    update public.titan_projects set deleted_at=clock_timestamp() where id=pid;
  elsif action='restore' and p.deleted_at is not null then
    update public.titan_projects set deleted_at=null where id=pid;
  elsif action='purge' and p.deleted_at is not null then
    delete from public.titan_projects where id=pid;
  else
    raise exception 'invalid_trash_action';
  end if;
end $$;
revoke all on function public.titan_trash from public, anon;
grant execute on function public.titan_trash to authenticated;
