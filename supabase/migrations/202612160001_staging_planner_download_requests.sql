-- REHEARSAL ONLY. Do not apply to production; planner release hold remains active.
begin;

create table portal_private.planner_download_requests (
  request_id uuid primary key,
  first_name text not null check (length(btrim(first_name)) between 1 and 100 and first_name !~ '[[:cntrl:]]'),
  last_name text not null check (length(btrim(last_name)) between 1 and 100 and last_name !~ '[[:cntrl:]]'),
  company text not null check (length(btrim(company)) between 1 and 100 and company !~ '[[:cntrl:]]'),
  email text not null check (length(email) between 1 and 255 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' and email !~ '[[:cntrl:]]'),
  planner_year integer not null check (planner_year between 2023 and 2100),
  download_format text not null check (download_format in ('xlsx', 'ics')),
  privacy_notice_version text not null check (privacy_notice_version = 'planner-download-privacy-v1'),
  received_at timestamptz not null default now()
);
alter table portal_private.planner_download_requests enable row level security;
revoke all on table portal_private.planner_download_requests from public, anon, authenticated, service_role;

-- Single-purpose write only. No public reads, contact linkage or marketing events.
create function public.portal_record_staging_planner_download(
  p_request_id uuid, p_first_name text, p_last_name text, p_company text,
  p_email text, p_year integer, p_format text, p_notice_version text
) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_request_id is null or p_request_id::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    raise exception 'invalid planner request';
  end if;
  insert into portal_private.planner_download_requests
    (request_id, first_name, last_name, company, email, planner_year, download_format, privacy_notice_version)
  values (p_request_id, btrim(p_first_name), btrim(p_last_name), btrim(p_company),
    lower(btrim(p_email)), p_year, p_format, p_notice_version)
  on conflict (request_id) do nothing;

  -- An exact retry is accepted without duplicating the request. A reused
  -- identifier with different data is not accepted or used to overwrite a row.
  return exists (
    select 1 from portal_private.planner_download_requests r
    where r.request_id = p_request_id and r.first_name = btrim(p_first_name)
      and r.last_name = btrim(p_last_name) and r.company = btrim(p_company)
      and r.email = lower(btrim(p_email)) and r.planner_year = p_year
      and r.download_format = p_format and r.privacy_notice_version = p_notice_version
  );
end;
$$;
revoke all on function public.portal_record_staging_planner_download(uuid,text,text,text,text,integer,text,text) from public, anon, authenticated;
grant execute on function public.portal_record_staging_planner_download(uuid,text,text,text,text,integer,text,text) to service_role;

commit;
