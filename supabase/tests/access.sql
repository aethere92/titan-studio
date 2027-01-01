-- Run in an isolated test database. All data is rolled back, including users.
begin;
insert into auth.users(id,email,email_confirmed_at) values
('10000000-0000-4000-8000-000000000001','owner@example.invalid',now()),
('10000000-0000-4000-8000-000000000002','editor@example.invalid',now()),
('10000000-0000-4000-8000-000000000003','other@example.invalid',now());
insert into titan.creators values('10000000-0000-4000-8000-000000000001');
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
do $$
declare pid uuid; obj jsonb;
begin
  perform public.titan_publish('custom-roomtest','Living','{"kind":"room","room":"living","items":[]}');
  perform public.titan_publish('custom-modeltest','Scaun','{"kind":"model","w":500,"d":400,"h":800}',
    encode(decode('676c544602000000'||repeat('00',20),'hex'),'base64'));
  if public.titan_library()->>'publish' <> 'true' then raise exception 'missing publish access'; end if;
  select id into pid from public.titan_save(null,0,'{"name":"Private","item:desk":{"x":4}}');
  if (select count(*) from public.titan_projects where id=pid) <> 1 then raise exception 'missing project'; end if;
  perform public.titan_members(pid,'editor@example.invalid');
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
  if public.titan_library()->>'publish' <> 'false' or public.titan_model('custom-modeltest') is null
    or not (public.titan_library()->'entries' @> '[{"id":"custom-roomtest"}]'::jsonb) then raise exception 'reader access'; end if;
  begin
    perform public.titan_publish('custom-deniedtest','Living','{"kind":"room","room":"living","items":[]}');
    raise exception 'reader published';
  exception when insufficient_privilege then null; end;
  begin
    perform public.titan_save(null,0,'{"name":"Unlisted"}');
    raise exception 'unlisted account created project';
  exception when insufficient_privilege then null; end;
  perform public.titan_save(pid,1,'{"item:desk":{"x":9},"item:seat":{"x":15}}');
  begin
    perform public.titan_members(pid,'other@example.invalid');
    raise exception 'editor granted access';
  exception when insufficient_privilege then null; end;
  begin
    begin
    perform public.titan_save(null,0,'{"name":"Unlisted"}');
    raise exception 'unlisted account created project';
  exception when insufficient_privilege then null; end;
  perform public.titan_save(pid,1,'{"name":"Overwrite"}');
    raise exception 'stale edit accepted';
  exception when raise_exception then if sqlerrm <> 'stale_revision' then raise; end if; end;
  perform public.titan_save(pid,2,'{"item:desk":null}');
  obj := public.titan_read(pid,1)->'data';
  if obj is distinct from '{"name":"Private","item:desk":{"x":4}}'::jsonb then raise exception 'Incorrect history'; end if;
  if public.titan_read(pid)->'data' ? 'item:desk' then raise exception 'not deleted'; end if;
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
  perform public.titan_save(pid,3,'{"name":"Renamed"}');
  if public.titan_read(pid)->'data'->>'name' <> 'Renamed' then raise exception 'rename failed'; end if;
  begin
    perform public.titan_trash(pid,4,'purge');
    raise exception 'purged active project';
  exception when raise_exception then if sqlerrm <> 'invalid_trash_action' then raise; end if; end;
  perform public.titan_trash(pid,4,'trash');
  if not exists(select from public.titan_projects where id=pid and deleted_at is not null) then raise exception 'missing trash'; end if;
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
  if exists(select from public.titan_projects where id=pid) then raise exception 'trash visible to editor'; end if;
  begin
    perform public.titan_trash(pid,4,'restore');
    raise exception 'editor restored project';
  exception when insufficient_privilege then null; end;
  begin
    perform public.titan_save(pid,4,'{"name":"Hidden"}');
    raise exception 'edited trash';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
  perform public.titan_trash(pid,4,'restore',(select deleted_at from public.titan_projects where id=pid));
  if (select count(*) from public.titan_history(pid)) <> 4 then raise exception 'lost history'; end if;
  perform public.titan_members(pid,null,'10000000-0000-4000-8000-000000000002');
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
  if exists(select from public.titan_projects where id=pid) then raise exception 'member still sees project'; end if;
  if exists(select from public.titan_history(pid)) then raise exception 'history visible'; end if;
  begin
    perform public.titan_read(pid);
    raise exception 'member still reads data';
  exception when insufficient_privilege then null; end;
  begin
    perform public.titan_save(pid,3,'{"name":"Unauthorized"}');
    raise exception 'member still writes';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
  perform public.titan_trash(pid,4,'trash');
  perform public.titan_trash(pid,4,'purge',(select deleted_at from public.titan_projects where id=pid));
  if exists(select from public.titan_projects where id=pid) then raise exception 'purge failed'; end if;
end $$;
set local role anon;
do $$ begin
  perform public.titan_library();
  raise exception 'anonymous library access';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.titan_save(null,0,'{"name":"Anonymous"}');
  raise exception 'anonymous access';
exception when insufficient_privilege then null; end $$;
rollback;
