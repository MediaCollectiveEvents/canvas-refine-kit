begin;
create table portal_private.commercial_accounts (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(trim(name)) between 1 and 200),
 sponsor_id uuid unique references portal_private.sponsors(id),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create unique index commercial_accounts_name on portal_private.commercial_accounts(lower(regexp_replace(trim(name),'[[:space:]]+',' ','g')));
create table portal_private.commercial_account_people (
 account_id uuid not null references portal_private.commercial_accounts(id),
 person_id uuid not null references portal_private.native_people(id),
 relationship text not null check (length(trim(relationship)) between 1 and 120),
 primary key(account_id,person_id,relationship)
);
create table portal_private.commercial_opportunities (
 id uuid primary key default gen_random_uuid(),
 account_id uuid not null references portal_private.commercial_accounts(id),
 title text not null check (length(trim(title)) between 1 and 200),
 stage text not null default 'open' check (stage in ('open','proposal','agreed','closed')),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create table portal_private.commercial_history (
 id uuid primary key default gen_random_uuid(),
 opportunity_id uuid not null references portal_private.commercial_opportunities(id),
 kind text not null check (kind in ('note','meeting','communication','proposal','agreement','follow_up','outcome','renewal')),
 occurred_on date not null,
 detail text not null check (length(trim(detail)) between 1 and 4000),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
alter table portal_private.commercial_accounts enable row level security;
alter table portal_private.commercial_account_people enable row level security;
alter table portal_private.commercial_opportunities enable row level security;
alter table portal_private.commercial_history enable row level security;
revoke all on portal_private.commercial_accounts,portal_private.commercial_account_people,
 portal_private.commercial_opportunities,portal_private.commercial_history from public,anon,authenticated;

create function public.portal_owner_commercial(p_action text,p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $commercial$
declare actor uuid; result jsonb;
begin
 actor:=portal_private.require_owner();
 if p_action='list' then
  return jsonb_build_object(
   'accounts',coalesce((select jsonb_agg(to_jsonb(a) order by lower(a.name),a.id) from portal_private.commercial_accounts a),'[]'::jsonb),
   'opportunities',coalesce((select jsonb_agg(to_jsonb(o) order by o.created_at desc,o.id) from portal_private.commercial_opportunities o),'[]'::jsonb),
   'relationships',coalesce((select jsonb_agg(to_jsonb(r) order by r.account_id,r.person_id) from portal_private.commercial_account_people r),'[]'::jsonb),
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
