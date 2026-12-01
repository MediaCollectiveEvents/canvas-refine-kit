begin;

create table portal_private.about_website_enquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  company text not null,
  event_label text not null,
  engagement text not null,
  received_at timestamptz not null default now(),
  processing_consent_at timestamptz not null default now(),
  fingerprint text not null
);
alter table portal_private.about_website_enquiries enable row level security;
revoke all on portal_private.about_website_enquiries from public, anon, authenticated;
create index on portal_private.about_website_enquiries (fingerprint, received_at);

create function public.portal_record_about_website_enquiry(
  p_name text, p_email text, p_company text, p_event text, p_engagement text
) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  fingerprint_value text;
begin
  if coalesce(length(btrim(p_name)), 0) not between 1 and 100
    or coalesce(length(p_email), 0) not between 1 and 255
    or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or coalesce(length(btrim(p_company)), 0) not between 1 and 100
    or coalesce(length(btrim(p_event)), 0) not between 1 and 1000
    or coalesce(length(btrim(p_engagement)), 0) not between 1 and 500
    or not (string_to_array(p_engagement, ', ') <@ array['Sponsor', 'Co-host', 'Receive new event notifications'])
  then raise exception 'invalid_website_enquiry';
  end if;

  fingerprint_value := encode(sha256(convert_to(
    jsonb_build_array(p_name, p_email, p_company, p_event, p_engagement)::text, 'UTF8'
  )), 'hex');
  perform pg_advisory_xact_lock(hashtextextended(fingerprint_value, 0));
  if not exists (
    select 1 from portal_private.about_website_enquiries e
    where e.fingerprint = fingerprint_value and e.received_at >= now() - interval '10 minutes'
  ) then
    insert into portal_private.about_website_enquiries
      (full_name, email, company, event_label, engagement, fingerprint)
    values (p_name, p_email, p_company, p_event, p_engagement, fingerprint_value);
  end if;
  return true;
end;
$$;

create function public.portal_owner_about_website_enquiries()
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform portal_private.require_owner();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', id, 'fullName', full_name, 'email', email,
      'company', company, 'eventLabel', event_label, 'engagement', engagement, 'receivedAt', received_at
    ) order by received_at desc, id)
    from (select * from portal_private.about_website_enquiries order by received_at desc, id limit 100) recent
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.portal_record_about_website_enquiry(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.portal_record_about_website_enquiry(text, text, text, text, text) to service_role;
revoke all on function public.portal_owner_about_website_enquiries() from public, anon, authenticated;
grant execute on function public.portal_owner_about_website_enquiries() to authenticated;

commit;
