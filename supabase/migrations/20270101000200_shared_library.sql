-- Library entries are immutable. Projects store only the model key.
create table titan.library (
  id text primary key check (id ~ '^custom-[a-z0-9-]{8,60}$'),
  author uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  name text not null check(length(btrim(name)) between 1 and 60),
  metadata jsonb not null,
  model bytea
);
alter table titan.library enable row level security;
revoke all on titan.library from public, anon, authenticated;

create function public.titan_library() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'publish',exists(select 1 from titan.creators where user_id=auth.uid()),
    'entries',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'metadata',metadata)
      order by created_at desc) from titan.library where auth.uid() is not null),'[]'::jsonb))
$$;

create function public.titan_model(asset text) returns text
language sql stable security definer set search_path = '' as $$
  select encode(model,'base64') from titan.library where id=asset and auth.uid() is not null
$$;

create function public.titan_publish(asset text, title text, details jsonb, content text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare bytes bytea;
begin
  if not exists(select 1 from titan.creators where user_id=auth.uid()) then raise insufficient_privilege; end if;
  if jsonb_typeof(details) is distinct from 'object' or octet_length(details::text)>250000 then
    raise exception 'invalid_library_entry';
  end if;
  if content is not null then
    if length(content)>11184812 then raise exception 'too_large'; end if;
    bytes := decode(content,'base64');
    if octet_length(bytes) not between 24 and 8388608 or substring(bytes from 1 for 8) <> decode('676c544602000000','hex')
       or details->>'kind' is distinct from 'model'
       or coalesce((details->>'w')::int,0) not between 10 and 8000
       or coalesce((details->>'d')::int,0) not between 10 and 8000
       or coalesce((details->>'h')::int,0) not between 1 and 5000 then raise exception 'invalid_model'; end if;
  elsif details->>'kind' is distinct from 'room' or jsonb_typeof(details->'items') is distinct from 'array'
    or coalesce(details->>'room','') not in ('living','bucatarie','dormitor','baie','hol','balcon','debara1','debara2')
    then raise exception 'invalid_room';
  end if;
  insert into titan.library(id,author,name,metadata,model) values(asset,auth.uid(),btrim(title),details,bytes);
end $$;
revoke all on function public.titan_library, public.titan_model, public.titan_publish from public, anon;
grant execute on function public.titan_library, public.titan_model, public.titan_publish to authenticated;
