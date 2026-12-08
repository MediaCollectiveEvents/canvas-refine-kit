begin;

create table portal_private.communication_consent_events (
  id bigint generated always as identity primary key,
  request_id uuid not null,
  contact_id uuid,
  email text not null check (email = lower(btrim(email)) and length(email) <= 254),
  purpose text not null check (purpose in ('events', 'insights', 'commercial')),
  channel text not null default 'email' check (channel = 'email'),
  status text not null check (status in ('granted', 'withdrawn')),
  source text not null check (source in ('contact', 'commercial', 'invitation', 'newsletter', 'walk-in', 'account', 'partner-onboarding')),
  event_id text,
  wording_version text not null,
  wording text not null,
  occurred_at timestamptz not null default clock_timestamp(),
  hubspot_status text not null default 'local_only',
  unique(email, request_id, purpose)
);
alter table portal_private.communication_consent_events enable row level security;
revoke all on portal_private.communication_consent_events from public, anon, authenticated;
create index on portal_private.communication_consent_events (email, purpose, id desc);

create function portal_private.append_communications_consent(
  p_request uuid, p_email text, p_contact uuid, p_source text, p_event text,
  p_choices jsonb, p_version text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  address text := lower(btrim(p_email));
  choice record;
begin
  if p_request is null or p_version is distinct from 'communications-email-v1' or address is null
    or length(address) > 254 or address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or jsonb_typeof(p_choices) is distinct from 'object'
    or length(coalesce(p_event, '')) > 1000 then
    raise exception 'invalid_communications_choice';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(address, 0));
  for choice in select key, value from jsonb_each(p_choices) loop
    if choice.key not in ('events', 'insights', 'commercial') or jsonb_typeof(choice.value) <> 'boolean' then
      raise exception 'invalid_communications_choice';
    end if;
    insert into portal_private.communication_consent_events
      (request_id, contact_id, email, purpose, status, source, event_id, wording_version, wording, hubspot_status)
    values (p_request, p_contact, address, choice.key,
      case when choice.value = 'true'::jsonb then 'granted' else 'withdrawn' end,
      p_source, p_event, p_version,
      case when choice.value = 'false'::jsonb then 'Withdraw my permission for this type of marketing email.'
        when p_source = 'account' then 'By ticking and saving a preference, you agree to receive that type of email from The Media Collective, operated by Modula Media Ltd. ' ||
          case choice.key
            when 'events' then 'Event invitations and networking opportunities'
            when 'insights' then 'Industry news, insights, newsletters and community initiatives'
            when 'commercial' then 'Relevant industry partnerships, products and services'
          end
        else 'I agree to receive emails from The Media Collective (operated by Modula Media Ltd), including event invitations, industry news and insights, newsletters, networking opportunities, community initiatives and information about relevant industry partnerships, products and services.'
      end, case when p_contact is null then 'pending_identity' else 'local_only' end)
    on conflict (email, request_id, purpose) do nothing;
  end loop;
end;
$$;
revoke all on function portal_private.append_communications_consent(uuid,text,uuid,text,text,jsonb,text) from public, anon, authenticated;

create function public.portal_record_communications_consent(
  p_request uuid, p_email text, p_source text, p_event text, p_version text
) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_source not in ('contact','commercial','invitation','newsletter','walk-in') or p_source is null then
    raise exception 'invalid_communications_source';
  end if;
  perform portal_private.append_communications_consent(p_request,p_email,null,p_source,p_event,
    '{"events":true,"insights":true,"commercial":true}'::jsonb,p_version);
  return true;
end;
$$;
revoke all on function public.portal_record_communications_consent(uuid,text,text,text,text) from public, anon, authenticated;
grant execute on function public.portal_record_communications_consent(uuid,text,text,text,text) to service_role;

create function public.portal_communications_preferences(
  p_request uuid default null, p_choices jsonb default null, p_version text default null,
  p_source text default 'account'
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  address text;
begin
  select lower(email) into address from auth.users where id = actor and email_confirmed_at is not null;
  if address is null then raise exception 'communications_sign_in_required'; end if;
  if p_choices is not null then
    if p_source not in ('account','partner-onboarding') or p_source is null then raise exception 'invalid_communications_source'; end if;
    perform portal_private.append_communications_consent(p_request,address,actor,p_source,null,p_choices,p_version);
  end if;
  return coalesce((
    select jsonb_object_agg(purpose, status = 'granted')
    from (
      select distinct on (purpose) purpose, status
      from portal_private.communication_consent_events
      where email = address and (contact_id = actor or status = 'withdrawn')
      order by purpose, id desc
    ) effective
  ), '{}'::jsonb);
end;
$$;
revoke all on function public.portal_communications_preferences(uuid,jsonb,text,text) from public, anon;
grant execute on function public.portal_communications_preferences(uuid,jsonb,text,text) to authenticated;

commit;
