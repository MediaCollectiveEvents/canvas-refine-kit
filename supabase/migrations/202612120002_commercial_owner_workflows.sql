begin;
create table portal_private.commercial_sponsorships (
 id uuid primary key default gen_random_uuid(),
 account_id uuid not null references portal_private.commercial_accounts(id),
 event_id text references portal_private.events(id),
 starts_on date not null,
 ends_on date check (ends_on >= starts_on),
 detail text not null check (length(trim(detail)) between 1 and 4000),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
alter table portal_private.commercial_sponsorships enable row level security;
revoke all on portal_private.commercial_sponsorships from public,anon,authenticated;

create or replace function public.portal_owner_commercial(p_action text,p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $commercial$
declare actor uuid; result jsonb; previous text; next_stage text;
begin
 actor:=portal_private.require_owner();
 if p_action='list' then
  return jsonb_build_object(
   'accounts',coalesce((select jsonb_agg(to_jsonb(a) order by lower(a.name),a.id) from portal_private.commercial_accounts a),'[]'::jsonb),
   'opportunities',coalesce((select jsonb_agg(to_jsonb(o) order by o.created_at desc,o.id) from portal_private.commercial_opportunities o),'[]'::jsonb),
   'relationships',coalesce((select jsonb_agg(to_jsonb(r) order by r.account_id,r.person_id) from portal_private.commercial_account_people r),'[]'::jsonb),
   'sponsorships',coalesce((select jsonb_agg(to_jsonb(s) order by s.starts_on desc,s.id) from portal_private.commercial_sponsorships s),'[]'::jsonb),
   'history',coalesce((select jsonb_agg(to_jsonb(h) order by h.occurred_on desc,h.created_at desc,h.id) from portal_private.commercial_history h),'[]'::jsonb));
 elsif p_action='create_account' then
  insert into portal_private.commercial_accounts(name,sponsor_id,created_by)
   values(trim(p_data->>'name'),(p_data->>'sponsor_id')::uuid,actor) returning to_jsonb(commercial_accounts) into result;
 elsif p_action='link_person' then
  insert into portal_private.commercial_account_people(account_id,person_id,relationship)
   values((p_data->>'account_id')::uuid,(p_data->>'person_id')::uuid,trim(p_data->>'relationship'))
   returning to_jsonb(commercial_account_people) into result;
 elsif p_action='create_opportunity' then
  insert into portal_private.commercial_opportunities(account_id,title,created_by)
   values((p_data->>'account_id')::uuid,trim(p_data->>'title'),actor) returning to_jsonb(commercial_opportunities) into result;
 elsif p_action='change_stage' then
  select stage into strict previous from portal_private.commercial_opportunities
   where id=(p_data->>'opportunity_id')::uuid for update;
  next_stage:=p_data->>'stage';
  if next_stage is distinct from previous then
   update portal_private.commercial_opportunities set stage=next_stage
    where id=(p_data->>'opportunity_id')::uuid returning to_jsonb(commercial_opportunities) into result;
   insert into portal_private.commercial_history(opportunity_id,kind,occurred_on,detail,created_by)
    values((p_data->>'opportunity_id')::uuid,'note',current_date,
      'Stage changed from '||previous||' to '||next_stage,actor);
  else
   select to_jsonb(o) into result from portal_private.commercial_opportunities o
    where o.id=(p_data->>'opportunity_id')::uuid;
  end if;
 elsif p_action='record_sponsorship' then
  insert into portal_private.commercial_sponsorships(account_id,event_id,starts_on,ends_on,detail,created_by)
   values((p_data->>'account_id')::uuid,nullif(p_data->>'event_id',''),(p_data->>'starts_on')::date,
    nullif(p_data->>'ends_on','')::date,trim(p_data->>'detail'),actor)
   returning to_jsonb(commercial_sponsorships) into result;
 elsif p_action='record_history' then
  insert into portal_private.commercial_history(opportunity_id,kind,occurred_on,detail,created_by)
   values((p_data->>'opportunity_id')::uuid,p_data->>'kind',(p_data->>'occurred_on')::date,trim(p_data->>'detail'),actor)
   returning to_jsonb(commercial_history) into result;
 else
  raise exception using errcode='22023',message='unknown_commercial_action';
 end if;
 return result;
end $commercial$;
revoke all on function public.portal_owner_commercial(text,jsonb) from public,anon;
grant execute on function public.portal_owner_commercial(text,jsonb) to authenticated;
commit;
