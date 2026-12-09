begin;

create table portal_private.communication_links (
  token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
  email text not null,
  request_id uuid not null,
  source text not null,
  event_id text,
  purposes text[],
  created_at timestamptz not null default clock_timestamp(),
  used_at timestamptz,
  unique(email, request_id)
);
alter table portal_private.communication_links enable row level security;
revoke all on portal_private.communication_links from public, anon, authenticated;
create index on portal_private.communication_links(email, created_at desc);

create function public.portal_issue_communications_link(
  p_hash text, p_email text, p_request uuid, p_source text, p_event text, p_purposes text[]
) returns boolean language plpgsql security definer set search_path = '' as $$
declare address text := lower(btrim(p_email));
begin
  if address is null or length(address) > 254 or address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or p_source is null or p_source not in ('contact','commercial','invitation','newsletter','walk-in','account')
    or (p_source = 'account') <> (p_purposes is null)
    or (p_purposes is not null and (cardinality(p_purposes) not between 1 and 3
      or array_position(p_purposes, null) is not null
      or not p_purposes <@ array['events','insights','commercial'])) then
    raise exception 'invalid_communications_link';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(address, 0));
  if exists(select from portal_private.communication_links where email=address and created_at > now() - interval '1 minute') then
    return false;
  end if;
  insert into portal_private.communication_links(token_hash,email,request_id,source,event_id,purposes)
    values (p_hash,address,p_request,p_source,p_event,p_purposes)
    on conflict(email,request_id) do nothing;
  return found;
end;
$$;

create function public.portal_use_communications_link(p_hash text, p_action text, p_choices jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  link portal_private.communication_links;
  choice record;
  proposal jsonb;
  active jsonb;
  decision uuid := gen_random_uuid();
begin
  select * into link from portal_private.communication_links where token_hash=p_hash for update;
  if not found or link.used_at is not null or link.created_at < now() - interval '30 minutes' then
    return null;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(link.email, 0));
  if p_action = 'read' then
    select coalesce(jsonb_object_agg(purpose, status='granted'),'{}'::jsonb) into active
    from (select distinct on (purpose) purpose, status from portal_private.communication_consent_events
      where email=link.email and hubspot_status <> 'pending_identity' order by purpose,occurred_at desc,id desc) effective;
    return jsonb_build_object('preferences',active,'confirmation',to_jsonb(link.purposes));
  end if;
  if p_action = 'confirm' and link.purposes is not null then
    select jsonb_object_agg(purpose,true) into proposal from unnest(link.purposes) as purpose;
  elsif p_action = 'save' and link.purposes is null and jsonb_typeof(p_choices) = 'object' then
    proposal := p_choices;
  else
    return null;
  end if;
  for choice in select key,value from jsonb_each(proposal) loop
    if choice.key not in ('events','insights','commercial') or jsonb_typeof(choice.value) <> 'boolean' then
      raise exception 'invalid_communications_choice';
    end if;
    if choice.value='true'::jsonb and exists (
      select from portal_private.communication_consent_events
      where email=link.email and purpose=choice.key and status='withdrawn' and occurred_at >= link.created_at
    ) then
      return jsonb_build_object('conflict',true);
    end if;
  end loop;

  perform portal_private.append_communications_consent(decision,link.email,null,link.source,
    link.event_id,proposal,'communications-email-v1');
  -- Complete the delivery status in the same transaction as the initial audit insert.
  update portal_private.communication_consent_events set hubspot_status='local_only'
    where email=link.email and request_id=decision and hubspot_status='pending_identity';
  update portal_private.communication_links set used_at=clock_timestamp() where token_hash=p_hash;
  return jsonb_build_object('saved',true);
end;
$$;

revoke all on function public.portal_issue_communications_link(text,text,uuid,text,text,text[]) from public,anon,authenticated;
revoke all on function public.portal_use_communications_link(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.portal_issue_communications_link(text,text,uuid,text,text,text[]) to service_role;
grant execute on function public.portal_use_communications_link(text,text,jsonb) to service_role;

-- Include email-verified public decisions in the authenticated view.
create or replace function public.portal_communications_preferences(
  p_request uuid default null, p_choices jsonb default null, p_version text default null,
  p_source text default 'account'
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); address text;
begin
  select lower(email) into address from auth.users where id=actor and email_confirmed_at is not null;
  if address is null then raise exception 'communications_sign_in_required'; end if;
  if p_choices is not null then
    if p_source not in ('account','partner-onboarding') or p_source is null then raise exception 'invalid_communications_source'; end if;
    perform portal_private.append_communications_consent(p_request,address,actor,p_source,null,p_choices,p_version);
  end if;
  return coalesce((select jsonb_object_agg(purpose,status='granted') from (
    select distinct on(purpose) purpose,status from portal_private.communication_consent_events
    where email=address and hubspot_status <> 'pending_identity' and (contact_id is null or contact_id=actor or status='withdrawn')
    order by purpose,occurred_at desc,id desc
  ) effective),'{}'::jsonb);
end;
$$;
alter table portal_private.communication_consent_events
  drop constraint communication_consent_events_source_check,
  add constraint communication_consent_events_source_check
    check (source in ('contact','commercial','invitation','newsletter','walk-in','account','partner-onboarding','eventbrite'));

create table portal_private.eventbrite_communications_evidence (
  event_id text not null,
  event_name text not null,
  attendee_id text not null,
  question_id text not null,
  question_wording text not null,
  response text not null,
  attendee_email text not null,
  registered_at timestamptz not null,
  responded_at timestamptz not null,
  mapping_version text not null,
  purposes text[] not null,
  decision_id uuid not null unique,
  imported_at timestamptz not null default clock_timestamp(),
  primary key(event_id, attendee_id, question_id)
);
alter table portal_private.eventbrite_communications_evidence enable row level security;
revoke all on portal_private.eventbrite_communications_evidence from public,anon,authenticated;

-- Restricted to an organiser-reviewed attendee-level evidence import.
create function public.portal_import_eventbrite_communications_evidence(
  p_event text, p_event_name text, p_attendee text, p_registered_at timestamptz, p_responded_at timestamptz,
  p_email text, p_question text, p_wording text, p_response text, p_mapping_version text,
  p_purposes text[], p_answered_by_attendee boolean
) returns boolean language plpgsql security definer set search_path = '' as $$
declare address text := lower(btrim(p_email)); decision uuid := gen_random_uuid();
begin
  if p_answered_by_attendee is distinct from true or p_event is null or p_event !~ '^[0-9]+$'
    or p_attendee is null or p_attendee !~ '^[0-9]+$'
    or address is null or address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or p_registered_at is null or p_responded_at is null or p_responded_at < p_registered_at or p_responded_at > now()
    or length(btrim(coalesce(p_wording,''))) not between 1 and 4000
    or length(btrim(coalesce(p_response,''))) not between 1 and 1000
    or p_purposes is null or cardinality(p_purposes) not between 1 and 3 or array_position(p_purposes,null) is not null
    or not p_purposes <@ array['events','insights','commercial'] then
    raise exception 'invalid_eventbrite_communications_evidence';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(address,0));
  insert into portal_private.eventbrite_communications_evidence
    (event_id,event_name,attendee_id,question_id,question_wording,response,attendee_email,
     registered_at,responded_at,mapping_version,purposes,decision_id)
  values (p_event,p_event_name,p_attendee,p_question,p_wording,p_response,address,
    p_registered_at,p_responded_at,p_mapping_version,p_purposes,decision)
  on conflict(event_id,attendee_id,question_id) do nothing;
  if not found then return false; end if;
  insert into portal_private.communication_consent_events
    (request_id,email,purpose,status,source,event_id,wording_version,wording,occurred_at,hubspot_status)
  select decision,address,purpose,'granted','eventbrite',p_event,p_mapping_version,p_wording,p_responded_at,'local_only'
  from (select distinct unnest(p_purposes) as purpose) topics;
  return true;
end;
$$;
revoke all on function public.portal_import_eventbrite_communications_evidence(text,text,text,timestamptz,timestamptz,text,text,text,text,text,text[],boolean)
  from public,anon,authenticated;
grant execute on function public.portal_import_eventbrite_communications_evidence(text,text,text,timestamptz,timestamptz,text,text,text,text,text,text[],boolean)
  to service_role;
commit;
