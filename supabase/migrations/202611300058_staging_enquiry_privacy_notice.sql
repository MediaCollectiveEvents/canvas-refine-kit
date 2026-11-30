begin;

alter table portal_private.website_invitation_requests
  add column received_at timestamptz,
  add column privacy_notice_version text;

update portal_private.website_invitation_requests
set received_at = processing_consent_at;

alter table portal_private.website_invitation_requests
  alter column received_at set default now(),
  alter column received_at set not null,
  alter column processing_consent_at drop not null,
  add constraint website_invitation_processing_record check (
    (processing_consent_at is not null and privacy_notice_version is null)
    or (processing_consent_at is null and privacy_notice_version = 'enquiry-privacy-v1' and privacy_notice_version is not null)
  );

alter table portal_private.staging_website_enquiries
  add column privacy_notice_version text;

create function public.portal_record_website_invitation_with_notice(
  p_key text, p_source_ref text, p_name text, p_company text, p_email text,
  p_event text, p_engagement text, p_notice_version text
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' or not exists (
    select 1 from portal_private.website_invitation_key
    where key_hash = sha256(convert_to(p_key, 'UTF8'))
  ) then
    raise exception using errcode = '42501', message = 'invitation intake authorization required';
  end if;

  if (p_notice_version is not null and p_notice_version <> 'enquiry-privacy-v1')
    or p_source_ref is null or p_source_ref !~ '^[a-f0-9]{64}$'
    or coalesce(length(btrim(p_name)), 0) not between 1 and 100
    or coalesce(length(btrim(p_company)), 0) not between 1 and 100
    or coalesce(length(p_email), 0) not between 1 and 255
    or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or coalesce(length(btrim(p_event)), 0) not between 1 and 1000
    or coalesce(length(p_engagement), 0) not between 1 and 500
    or not ('Attend' = any(string_to_array(p_engagement, ', ')))
  then
    raise exception 'invalid invitation';
  end if;

  insert into portal_private.website_invitation_requests
    (source_ref, full_name, company, email, event_label, engagement, processing_consent_at, privacy_notice_version)
  values (p_source_ref, p_name, p_company, p_email, p_event, p_engagement,
    case when p_notice_version is null then now() end, p_notice_version)
  on conflict (source_ref) do nothing;

  if p_event ~* '\mOFF[[:space:]]+AIR\M[^,]*2026' then
    insert into portal_private.invitation_requests
      (event_id, source_ref, full_name, company, email, event_label, engagement, requested_at)
    values ('off-air', p_source_ref, p_name, p_company, p_email, p_event, p_engagement, now())
    on conflict (event_id, source_ref) do nothing;
  end if;
  return true;
end;
$$;

revoke all on function public.portal_record_website_invitation_with_notice(text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.portal_record_website_invitation_with_notice(text, text, text, text, text, text, text, text) to anon;

create or replace function public.portal_record_website_invitation(
  p_key text, p_source_ref text, p_name text, p_company text, p_email text,
  p_event text, p_engagement text
) returns boolean language sql security definer set search_path = '' as $$
  select public.portal_record_website_invitation_with_notice(
    p_key, p_source_ref, p_name, p_company, p_email, p_event, p_engagement, null
  );
$$;

create or replace function public.portal_owner_invitations()
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform portal_private.require_owner();

  return jsonb_build_object(
    'configured', exists(
      select 1 from portal_private.invitation_bridge where event_id = 'off-air' and active
    ),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object(
        'sourceRef', source_ref, 'fullName', full_name, 'company', company, 'email', email,
        'requestedAt', requested_at, 'status', status
      ) order by requested_at desc, source_ref)
      from portal_private.invitation_requests
      where event_id = 'off-air'
    ), '[]'::jsonb),
    'websiteRows', coalesce((
      select jsonb_agg(jsonb_build_object(
        'sourceRef', request.source_ref, 'fullName', request.full_name,
        'company', request.company, 'email', request.email, 'eventLabel', request.event_label,
        'requestedAt', request.received_at, 'status', request.status,
        'decisionVersion', request.decision_version
      ) order by request.received_at desc, request.source_ref)
      from portal_private.website_invitation_requests request
      where not exists (
        select 1 from portal_private.invitation_requests legacy
        where legacy.event_id = 'off-air' and legacy.source_ref = request.source_ref
      )
    ), '[]'::jsonb)
  );
end;
$$;

create function public.portal_record_staging_enquiry_with_notice(
  p_kind text, p_name text, p_email text, p_message text, p_company text, p_event text, p_engagement text, p_notice_version text
) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  fingerprint_value text;
begin
  if (p_notice_version is not null and (p_notice_version <> 'enquiry-privacy-v1' or p_kind is distinct from 'commercial'))
    or p_kind is null or p_kind not in ('contact', 'commercial')
    or coalesce(length(btrim(p_name)), 0) not between 1 and 100
    or coalesce(length(p_email), 0) not between 1 and 255
    or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or (p_kind = 'contact' and (
      coalesce(length(btrim(p_message)), 0) not between 1 and 5000
      or p_company is not null or p_event is not null or p_engagement is not null))
    or (p_kind = 'commercial' and (
      p_message is not null or coalesce(length(btrim(p_company)), 0) not between 1 and 100
      or coalesce(length(btrim(p_event)), 0) not between 1 and 1000
      or coalesce(length(btrim(p_engagement)), 0) not between 1 and 500))
  then raise exception 'invalid_website_enquiry';
  end if;

  fingerprint_value := encode(sha256(convert_to(
    jsonb_build_array(p_kind, p_name, p_email, p_message, p_company, p_event, p_engagement)::text, 'UTF8'
  )), 'hex');
  perform pg_advisory_xact_lock(hashtextextended(fingerprint_value, 0));
  if not exists (
    select 1 from portal_private.staging_website_enquiries e
    where e.fingerprint = fingerprint_value and e.received_at >= now() - interval '10 minutes'
  ) then
    insert into portal_private.staging_website_enquiries
      (kind, full_name, email, message, company, event_label, engagement, fingerprint, privacy_notice_version)
    values (p_kind, p_name, p_email, p_message, p_company, p_event, p_engagement, fingerprint_value, p_notice_version);
  end if;
  return true;
end;
$$;

revoke all on function public.portal_record_staging_enquiry_with_notice(text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.portal_record_staging_enquiry_with_notice(text, text, text, text, text, text, text, text) to service_role;

create or replace function public.portal_record_staging_website_enquiry(
  p_kind text, p_name text, p_email text, p_message text, p_company text, p_event text, p_engagement text
) returns boolean language sql security definer set search_path = '' as $$
  select public.portal_record_staging_enquiry_with_notice(
    p_kind, p_name, p_email, p_message, p_company, p_event, p_engagement, null
  );
$$;

commit;
