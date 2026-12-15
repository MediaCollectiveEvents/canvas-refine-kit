-- Phase 5A: MPTS partner nominations. Rehearsal validation required before release.
-- Existing event reporting and historical identity evidence are not changed.
begin;

create function portal_private.recruitment_linkedin_key(p_value text) returns text
language sql immutable set search_path='' as $$
 select case when length(trim(p_value)) between 1 and 500
   and trim(p_value) ~* '^https://((www|[a-z]{2})\.)?linkedin\.com/in/[a-z0-9_-]+/?([?#][^[:space:]<>]*)?$'
 then 'https://www.linkedin.com/in/' ||
   lower(substring(trim(p_value) from '(?i)/in/([a-z0-9_-]+)'))
 end;
$$;

create table portal_private.partner_recruitment_nominations (
 id uuid primary key default gen_random_uuid(),
 event_id text not null references portal_private.events(id),
 sponsor_id uuid not null references portal_private.sponsors(id),
 submitted_by uuid not null references auth.users(id),
 linkedin_url text not null,
 submitted_at timestamptz not null default clock_timestamp(),
 unique(event_id,sponsor_id,linkedin_url),
 check(linkedin_url=portal_private.recruitment_linkedin_key(linkedin_url)
   and portal_private.recruitment_linkedin_key(linkedin_url) is not null)
);
alter table portal_private.partner_recruitment_nominations enable row level security;
revoke all on portal_private.partner_recruitment_nominations from public,anon,authenticated;
revoke all on function portal_private.recruitment_linkedin_key(text) from public,anon,authenticated;

-- A nomination is a partner-supplied URL, not a native person, registration or invitation.
-- Always return the same receipt: do not disclose existing people or cross-team nominations.
create function public.portal_mpts_recruitment_nominate(p_sponsor uuid,p_linkedin_url text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid; profile_key text;
begin
 if p_sponsor is null then raise exception using errcode='42501',message='sponsor_access_required'; end if;
 actor:=portal_private.require_mpts_report(p_sponsor,true);
 profile_key:=portal_private.recruitment_linkedin_key(p_linkedin_url);
 if profile_key is null then raise exception using errcode='22023',message='invalid_linkedin_profile'; end if;
 insert into portal_private.partner_recruitment_nominations(event_id,sponsor_id,submitted_by,linkedin_url)
 values('mpts-reception-2027',p_sponsor,actor,profile_key)
 on conflict(event_id,sponsor_id,linkedin_url) do nothing;
 return jsonb_build_object('received',true);
end $$;

-- Only the owner sees sponsor attribution, possible current registration matches,
-- and nominations from other partners. A URL match is evidence, not identity resolution.
-- No invitation is sent and no native person or report row is modified.
create function public.portal_owner_mpts_recruitment_nominations()
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; report_exists boolean;
begin
 perform portal_private.require_owner();
 select exists(select 1 from portal_private.report_current c
   where c.event_id='mpts-reception-2027' and c.source_kind='enriched') into report_exists;
 with registered as (
   select distinct portal_private.recruitment_linkedin_key(r->>'linkedin') as profile_key
   from portal_private.report_current c join portal_private.report_versions v on v.id=c.version_id
   cross join lateral jsonb_array_elements(v.records) r
   where c.event_id='mpts-reception-2027' and c.source_kind='enriched'
 ), nominations as (
   select n.id,n.linkedin_url,n.submitted_at,s.name as sponsor,
     case when not report_exists then null
          else exists(select 1 from registered r where r.profile_key=n.linkedin_url) end as current_report_url_match,
     (select count(*) from portal_private.partner_recruitment_nominations other
       where other.event_id=n.event_id and other.linkedin_url=n.linkedin_url) as nominating_teams
   from portal_private.partner_recruitment_nominations n
   join portal_private.sponsors s on s.id=n.sponsor_id
   where n.event_id='mpts-reception-2027'
 )
 select coalesce(jsonb_agg(to_jsonb(n) order by n.submitted_at desc,n.id),'[]'::jsonb)
 into result from nominations n;
 return jsonb_build_object('report_available',report_exists,'nominations',result);
end $$;

revoke all on function public.portal_mpts_recruitment_nominate(uuid,text),public.portal_owner_mpts_recruitment_nominations() from public,anon;
grant execute on function public.portal_mpts_recruitment_nominate(uuid,text),public.portal_owner_mpts_recruitment_nominations() to authenticated;

-- Fail migration if canonicalisation or anonymous privileges regress.
do $$
begin
 if portal_private.recruitment_linkedin_key('https://uk.linkedin.com/in/Test-Profile/?trk=example')
    is distinct from 'https://www.linkedin.com/in/test-profile'
 or portal_private.recruitment_linkedin_key('https://linkedin.com.evil.invalid/in/test') is not null
 or portal_private.recruitment_linkedin_key('https://www.linkedin.com/company/test') is not null
 or portal_private.recruitment_linkedin_key('https://www.linkedin.com@evil.invalid/in/test') is not null
 or portal_private.recruitment_linkedin_key('https://www.linkedin.com/in/test/extra') is not null
 or portal_private.recruitment_linkedin_key('') is not null
 then raise exception 'Recruitment URL validation failed'; end if;
 if has_function_privilege('anon','public.portal_mpts_recruitment_nominate(uuid,text)','EXECUTE')
 or has_function_privilege('anon','public.portal_owner_mpts_recruitment_nominations()','EXECUTE')
 or has_table_privilege('authenticated','portal_private.partner_recruitment_nominations','SELECT')
 then raise exception 'Recruitment access control failed'; end if;
end $$;

notify pgrst,'reload schema';
commit;
