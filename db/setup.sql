create schema ge_pilot;
revoke all on schema ge_pilot from public,anon,authenticated;
create table ge_pilot.access_key (digest text not null);
alter table ge_pilot.access_key enable row level security;
revoke all on ge_pilot.access_key from public,anon,authenticated;
insert into ge_pilot.access_key values ('__SHA256__');
create function ge_pilot.permitted() returns boolean
language sql stable security definer set search_path = ''
as $$
 select exists(
 select 1 from ge_pilot.access_key
 where digest=encode(sha256(convert_to(coalesce(nullif(current_setting('request.headers',true),'')::jsonb->>'x-ge-access',''),'UTF8')),'hex'))
$$;
revoke all on function ge_pilot.permitted() from public,authenticated;
grant usage on schema ge_pilot to anon;
grant execute on function ge_pilot.permitted() to anon;
create table public.ge_pilot_state (
 id integer primary key check(id=1),
 revision bigint not null check(revision>=1),
 payload jsonb not null check(jsonb_typeof(payload)='object')
);
alter table public.ge_pilot_state enable row level security;
revoke all on public.ge_pilot_state from public,anon,authenticated;
grant select,insert,update on public.ge_pilot_state to anon;
create policy ge_pilot_private on public.ge_pilot_state for all to anon
 using ((select ge_pilot.permitted())) with check ((select ge_pilot.permitted()));
