begin;

create table if not exists portal_private.audience_saved_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  filters jsonb not null check (jsonb_typeof(filters)='object' and octet_length(filters::text)<=2000),
  unique (owner_id,name)
);
alter table portal_private.audience_saved_profiles enable row level security;
revoke all on portal_private.audience_saved_profiles from public,anon,authenticated;

-- These native views intentionally have no direct public grants.  They are
-- consumed only by the owner SECURITY DEFINER RPC below.  SECURITY INVOKER
-- would otherwise reapply the authenticated user's table restrictions and
-- make the owner RPC fail even after successful sign-in.
do $views$
declare view_name text;
begin
  foreach view_name in array array[
    'native_participation_evidence','native_company_classification_evidence',
    'native_employment_evidence','native_recruitment_targets'
  ] loop
    if exists (
      select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='portal_private' and c.relname=view_name and c.relkind='v'
    ) then
      execute format('alter view portal_private.%I set (security_invoker=false)',view_name);
    end if;
  end loop;
end $views$;

-- MC-006 source projection start. Source observations and identity IDs are unchanged.
create table if not exists portal_private.native_audience_details (
  source_version text not null,
  kind text not null check (kind in ('historical_participation','recruitment_target')),
  ordinal integer not null,
  candidate_id text,
  display_name text,
  function_area text,
  source_company text,
  source_title text,
  primary key (source_version,kind,ordinal),
  foreign key (source_version,kind,ordinal)
    references portal_private.native_import_observations(source_version,kind,ordinal)
);
alter table portal_private.native_audience_details enable row level security;
revoke all on portal_private.native_audience_details from public,anon,authenticated;

create or replace function public.portal_owner_audience(p_action text default 'read',p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $audience$
declare
 actor uuid;
 result jsonb;
 keywords jsonb := '[]';
 commercial jsonb := '{}';
  data_state jsonb := '{}'::jsonb;
begin
 actor := portal_private.require_owner();
 if p_action='save' then
   insert into portal_private.audience_saved_profiles(owner_id,name,filters)
   values(actor,btrim(p_data->>'name'),p_data->'filters')
   on conflict(owner_id,name) do update set filters=excluded.filters;
 elsif p_action='remove' then
   delete from portal_private.audience_saved_profiles where owner_id=actor and id=(p_data->>'id')::uuid;
 elsif p_action<>'read' then
   raise exception 'Unknown audience action';
 end if;

 if to_regclass('portal_private.taxonomy_active_versions') is not null then
   select coalesce(jsonb_agg(jsonb_build_object('id',term_id,'label',snapshot->>'label') order by snapshot->>'label'), '[]')
     into keywords from portal_private.taxonomy_active_versions where snapshot->>'kind'='keyword';
 end if;
 if to_regclass('portal_private.commercial_accounts') is not null
    and to_regclass('portal_private.commercial_sponsorships') is not null
    and to_regclass('portal_private.commercial_import_evidence') is not null then
   select jsonb_build_object(
     'sponsors',coalesce((select jsonb_agg(jsonb_build_object('company',a.name,'event',e.title,'date',s.starts_on) order by s.starts_on desc,a.name)
      from portal_private.commercial_sponsorships s join portal_private.commercial_accounts a on a.id=s.account_id
      left join portal_private.events e on e.id=s.event_id),'[]'),
     'historicalAccounts',coalesce((select jsonb_agg(name order by name) from portal_private.commercial_accounts a
       where exists(select from portal_private.commercial_import_evidence i where i.kind='historical_sponsor' and i.account_id=a.id)),'[]'),
     'marketingContacts',(select count(distinct person_id) from portal_private.commercial_import_evidence where kind='contact' and disposition='linked')
   ) into commercial;
 end if;

 -- Keep the source counts separate from the response query's CTEs.
 select jsonb_build_object(
   'reportCurrent',exists(select 1 from portal_private.report_current where event_id='off-air' and source_kind='enriched'),
   'reportRows',coalesce((select sum(jsonb_array_length(v.records)) from portal_private.report_current q join portal_private.report_versions v on v.id=q.version_id where q.event_id='off-air' and q.source_kind='enriched'),0),
   'nativePeople',coalesce((select count(*) from portal_private.native_people),0),
   'nativeGuests',coalesce((select count(*) from portal_private.native_person_event_guests),0),
   'nativeParticipation',coalesce((select count(*) from portal_private.native_participation_evidence),0),
   'recruitmentRows',coalesce((select count(*) from portal_private.native_recruitment_targets),0),
   'commercialSponsorships',coalesce((select count(*) from portal_private.commercial_sponsorships),0)
 ) into data_state;

 with identity_matches as (
   select i.candidate_id,(array_agg(distinct g.person_id))[1] person_id
   from portal_private.native_identity_import_evidence i join portal_private.native_person_event_guests g
     on (g.event_id,g.guest_ref)=(i.event_id,i.guest_ref)
   where i.reviewed_participant group by i.candidate_id having count(distinct g.person_id)=1
 ), observations as (
   select h.*,m.person_id from portal_private.native_participation_evidence h
     left join identity_matches m on m.candidate_id=h.candidate_id
 ), history as (
   select event_label,coalesce(evidence->>'observed_year','') event_year,
     count(*) source_rows,count(*) filter(where source_status='Attended') attendance_observations,
     count(distinct person_id) filter(where source_status='Attended') mapped_people
   from observations group by 1,2
 ), resolved as (
   select q.event_id,q.version_id,j.row,
     (select (array_agg(distinct a.guest_ref))[1] from portal_private.meeting_guest_aliases a
        where a.event_id=q.event_id and a.identity in ('eb:'||nullif(btrim(j.row->>'attendeeId'),''),'email:'||nullif(lower(btrim(j.row->>'email')),''))
        having count(distinct a.guest_ref)=1) guest_ref
   from portal_private.report_current q join portal_private.report_versions v on v.id=q.version_id
   cross join lateral jsonb_array_elements(v.records) j(row)
   where q.source_kind='enriched'
 ), reviewed_status as (
   select regexp_replace(lower(btrim(j.row->>'First name')),'[[:space:]]+',' ','g') first_name,
     regexp_replace(lower(btrim(j.row->>'Last name')),'[[:space:]]+',' ','g') last_name,
     nullif(lower(btrim(j.row->>'Email')),'') email, j.row->>'Attendance status' status
   from portal_private.report_versions v cross join lateral jsonb_array_elements(v.records) j(row)
   where v.event_id='off-air' and v.label='OFF AIR final source report — 3 December 2026'
     and not exists(select from portal_private.report_versions other where other.event_id=v.event_id and other.label=v.label and other.id<>v.id)
 ), verified as (
   select r.event_id,g.person_id,
     coalesce(nullif(btrim(r.row->>'company'),''),'Unknown') company,
     coalesce(nullif(btrim(r.row->>'jobTitle'),''),'Unknown') title,
     coalesce(nullif(r.row->>'Department',''),nullif(r.row->>'department',''),'Unknown') function_area,
     coalesce(nullif(r.row->>'Seniority',''),nullif(r.row->>'seniority',''),'Unknown') seniority,
     case lower(coalesce(a.status,r.row->>'Attendance status',r.row->>'attendanceStatus'))
       when 'attended' then 'Attended' when 'no show' then 'No show' when 'no_show' then 'No show'
       when 'unable to attend' then 'Unable to attend' when 'unable_to_attend' then 'Unable to attend'
       when 'unconfirmed' then 'Unconfirmed' else 'Unknown' end status
   from resolved r join portal_private.native_person_event_guests g on (r.event_id,r.guest_ref)=(g.event_id,g.guest_ref)
   left join lateral (
     select case when count(distinct a.status)=1 then min(a.status)
       when count(distinct a.status) filter(where a.email=lower(btrim(r.row->>'email')))=1
       then min(a.status) filter(where a.email=lower(btrim(r.row->>'email'))) end status
     from reviewed_status a where r.event_id='off-air'
     and a.first_name=regexp_replace(lower(btrim(r.row->>'firstName')),'[[:space:]]+',' ','g')
     and a.last_name=regexp_replace(lower(btrim(r.row->>'lastName')),'[[:space:]]+',' ','g')
     and (select count(*) from resolved n where n.event_id=r.event_id
       and regexp_replace(lower(btrim(n.row->>'firstName')),'[[:space:]]+',' ','g')=a.first_name
       and regexp_replace(lower(btrim(n.row->>'lastName')),'[[:space:]]+',' ','g')=a.last_name)=1
   ) a on true
   where (select count(*) from resolved other where (other.event_id,other.guest_ref)=(r.event_id,r.guest_ref))=1
 ), archive_candidates as (
   -- Rehearsal has reviewed native evidence without an active report pointer.
   select i.event_id,g.person_id,
     coalesce(nullif(btrim(h.evidence->>'company'),''),'Unknown') company,
     coalesce(nullif(btrim(h.evidence->>'job_title'),''),'Unknown') title,
     'Unknown'::text function_area,'Unknown'::text seniority,h.source_status status,
     count(*) over (partition by i.event_id,g.person_id) observations
   from portal_private.native_participation_evidence h
   join portal_private.native_identity_import_evidence i
     on (i.source_version,i.candidate_id)=(h.source_version,h.candidate_id)
   join portal_private.native_person_event_guests g
     on (g.event_id,g.guest_ref)=(i.event_id,i.guest_ref)
   where i.event_id='off-air' and i.reviewed_participant
     and h.source_version='mc002-integration-v3' and h.event_label='OFF AIR London 2026'
     and h.source_status in ('Attended','No show','Unable to attend','Unconfirmed')
     and not exists(select from portal_private.report_current q
       where q.event_id=i.event_id and q.source_kind='enriched')
 ), archive_verified as (
   select event_id,person_id,company,title,function_area,seniority,status
   from archive_candidates where observations=1
 ), attendance_evidence as (
   select * from verified
   union all
   select * from archive_verified
 ), named_history as (
   select h.*,
     d.display_name,
     case when coalesce((select s.evidence->'schemes'->'functional_area'
       from portal_private.taxonomy_sources s where id='mc002-approved-vocabularies-v1'),'[]') ? d.function_area
       then d.function_area end as approved_function,
     coalesce(nullif(h.evidence->>'observed_year',''),'') event_year
   from observations h
   left join portal_private.native_audience_details d
     on (d.source_version,d.kind,d.ordinal,d.candidate_id)=(h.source_version,'historical_participation',h.ordinal,h.candidate_id)
   where h.source_version='mc002-integration-v3'
 ), historical_rows as (
   select 'history:'||encode(sha256(convert_to(h.event_label||chr(31)||h.event_year,'UTF8')),'hex') event_id,
     coalesce(h.person_id::text,'source:'||h.candidate_id) person_id,
     h.event_label event_name,h.event_year,nullif(h.evidence->>'observation_date','') event_date,
     h.display_name,
     coalesce(nullif(btrim(h.evidence->>'company'),''),'Unknown') company,
     coalesce(nullif(btrim(h.evidence->>'job_title'),''),'Unknown') title,
     coalesce(h.approved_function,'Unknown') function_area,'Unknown'::text seniority,
     h.source_status status,h.person_id is not null identity_verified,
     false reliability_eligible
   from named_history h
   where nullif(h.candidate_id,'') is not null and nullif(h.event_label,'') is not null
     and h.event_label<>'OFF AIR London 2026'
 ), audience_rows as (
   select a.event_id,a.person_id::text,
     coalesce(e.title,a.event_id) event_name,
     coalesce(to_char(e.event_date,'YYYY'),'') event_year,e.event_date::text,
     h.display_name,a.company,a.title,
     coalesce(nullif(a.function_area,'Unknown'),h.approved_function,'Unknown') function_area,
     a.seniority,a.status,true identity_verified,(a.event_id='off-air') reliability_eligible
   from attendance_evidence a
   left join portal_private.events e on e.id=a.event_id
   left join named_history h on a.event_id='off-air' and h.event_label='OFF AIR London 2026' and h.person_id=a.person_id
   union all
   select * from historical_rows
 ), classified as (
   select v.*,coalesce(c.side,'Unknown') side,coalesce(c.category,'Unknown') category
   from audience_rows v left join lateral (
     select min(market_side) side,min(approved_company_category) category
     from portal_private.native_company_classification_evidence c
     where lower(btrim(c.company_name))=lower(v.company) and c.source_id_status='Existing ID retained from v4.3'
     having count(distinct (c.market_side,c.approved_company_category))=1
   ) c on true
 ), recruitment_rows as (
   select t.target_list,t.candidate_id,
     d.display_name,d.source_company,d.source_title,
     i.person_id,
     coalesce(e.employer,'Unknown') current_employer,
     case when i.person_id is null then 'Needs identity review' else 'Mapped' end match_state
   from portal_private.native_recruitment_targets t
   left join identity_matches i on i.candidate_id=t.candidate_id
   left join portal_private.native_audience_details d
     on (d.source_version,d.kind,d.ordinal)=(t.source_version,'recruitment_target',t.ordinal)
     and d.candidate_id is not distinct from t.candidate_id
   left join lateral (select employer from portal_private.native_employment_evidence x
     where x.person_id=i.person_id and x.kind='linkedin_employment'
     order by x.source_version desc nulls last,x.ordinal desc limit 1) e on true
 ), recruitment as (
   select t.target_list,count(*) source_rows,count(distinct i.person_id) mapped_people,
     count(*) filter(where i.person_id is null) unmapped_rows,
     count(distinct i.person_id) filter(where exists(select from portal_private.native_employment_evidence e
       where e.person_id=i.person_id and e.kind='linkedin_employment' and e.employer<>'Unknown')) people_with_current_employment
   from portal_private.native_recruitment_targets t left join identity_matches i on i.candidate_id=t.candidate_id
   group by 1
 )
 select jsonb_build_object(
   'coverage',jsonb_build_object(
     'reportRows',(select count(*) from resolved) + case when exists(select from archive_verified)
       then coalesce((select jsonb_array_length(v.records) from portal_private.report_versions v
         where v.event_id='off-air' and v.label='OFF AIR final source report — 3 December 2026'
         and not exists(select from portal_private.report_versions other
           where other.event_id=v.event_id and other.label=v.label and other.id<>v.id)),0)
       else 0 end,
     'verifiedRows',(select count(*) from attendance_evidence)),
   'attendance',coalesce((select jsonb_agg(to_jsonb(c) order by event_id,company,title) from classified c),'[]'),
   'history',coalesce((select jsonb_agg(to_jsonb(h) order by event_year desc,event_label) from history h),'[]'),
   'recruitment',coalesce((select jsonb_agg(to_jsonb(r) order by target_list,candidate_id) from recruitment_rows r),'[]'),
   'recruitmentSummary',coalesce((select jsonb_agg(to_jsonb(r) order by target_list) from recruitment r),'[]'),
   'commercial',commercial,'keywords',keywords,
   'dataState',data_state,
   'profiles',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'filters',filters) order by name)
     from portal_private.audience_saved_profiles where owner_id=actor),'[]')
 ) into result;
 return result;
end $audience$;
revoke all on function public.portal_owner_audience(text,jsonb) from public,anon;
grant execute on function public.portal_owner_audience(text,jsonb) to authenticated;
commit;
