-- Apply only through the approved MC-014 Rehearsal bundle.
alter table portal_private.commercial_import_evidence
  drop constraint commercial_import_evidence_kind_check;
alter table portal_private.commercial_import_evidence
  add constraint commercial_import_evidence_kind_check check (kind in (
    'contact','account','link','employment','participation','historical_sponsor','event_sponsor','employer_difference',
    'external_relationship','company_profile','monitoring_source','corporate_relationship','identity_proposal',
    'supplemental_contact','company_keyword','commercial_prospect','event_verification','classification_conflict'
  ));

create or replace function public.portal_owner_commercial_intelligence()
returns jsonb language plpgsql security definer set search_path='' as $mc014$
declare
  result jsonb;
  source_release text;
  audience jsonb;
begin
  perform portal_private.require_owner();
  select evidence->>'release_sha' into source_release from portal_private.taxonomy_sources
    where id='mc014-master-20261214';
  if source_release is null then
    return jsonb_build_object('available',false);
  end if;
  audience := public.portal_owner_audience('read','{}'::jsonb);
  with rows as (
    select kind,source_file,source_row,evidence as data
    from portal_private.commercial_import_evidence where release_sha=source_release
  ), companies as (
    select source_company_id id, company_name name, market_side, approved_company_category category,
      lower(regexp_replace(trim(company_name),'[[:space:]]+',' ','g')) name_key,
      source_id_status like 'Existing ID%' as retained_id
    from portal_private.native_company_classification_evidence
    where source_version='mc002-integration-v3'
  ), unique_names as (
    select name_key,min(id) id from companies group by name_key having count(distinct id)=1
  ), native_attendance as (
    select n.id, count(distinct (r.person_id,r.event_id)) filter (where r.status='Attended') attendances
    from jsonb_to_recordset(audience->'attendance') r(person_id text,event_id text,company text,status text)
    join unique_names n on n.name_key=lower(regexp_replace(trim(r.company),'[[:space:]]+',' ','g'))
    where nullif(r.person_id,'') is not null
    group by n.id
  ), external as (
    select r.*, c.id company_id,
      case when r.data->>'match_status' like 'unique normalized registry lookup%'
        and c.retained_id and n.id=c.id then true else false end matched_identity
    from rows r left join companies c on c.id=r.data->>'registry_candidate_id'
      left join unique_names n on n.name_key=lower(regexp_replace(trim(r.data->>'registry_name'),'[[:space:]]+',' ','g'))
    where r.kind='external_relationship'
  ), external_totals as (
    select company_id,
      count(distinct (lower(trim(data->>'event')),lower(trim(data->>'edition')))) editions
    from external where matched_identity and data->>'relationship_type'='sponsor'
    group by company_id
  ), prospects as (
    select r.source_row, r.data->>'company' company,
      case
        when exists(select from portal_private.commercial_sponsorships s join portal_private.commercial_accounts a on a.id=s.account_id
          where s.event_id='off-air' and s.starts_on='2026-11-24'
            and lower(regexp_replace(trim(a.name),'[[:space:]]+',' ','g'))=
                lower(regexp_replace(trim(r.data->>'company'),'[[:space:]]+',' ','g')))
          and r.data->>'priority_lane' like '1 - %' then 1
        when n.id=c.id and exists (select from portal_private.commercial_import_evidence h
          join portal_private.commercial_accounts a on a.id=h.account_id
          where h.kind='historical_sponsor' and h.evidence->>'candidate_company_id'=c.id
            and lower(trim(a.name))=c.name_key) then 2
        when n.id=c.id and x.editions>1 then 3
        when n.id=c.id and x.editions=1 then 4
        else 5
      end lane,
      case when n.id=c.id then coalesce(x.editions,0) end external_editions,
      case when n.id=c.id then t.attendances end attendances,
      case when n.id=c.id then c.category end category
    from rows r
    left join companies c on c.id=r.data->>'registry_candidate_id' and c.retained_id
    left join unique_names n on n.name_key=lower(regexp_replace(trim(r.data->>'company'),'[[:space:]]+',' ','g'))
    left join external_totals x on x.company_id=c.id
    left join native_attendance t on t.id=c.id
    where r.kind='commercial_prospect'
  ), profiles as (
    select r.source_row, coalesce(nullif(r.data->>'company_name',''),r.data->>'source_company') company,
      c.market_side,c.category,
      nullif(r.data->>'proposed_category','') proposal, nullif(r.data->>'activity_source_url','') source_url
    from rows r left join companies c on c.id=r.data->>'company_id'
    where r.kind='company_profile'
  ), exceptions as (
    select source_row, source_file, kind,
      case kind when 'external_relationship' then data->>'company_source_label'
        when 'identity_proposal' then data->>'source_company'
        when 'event_verification' then data->>'event'
        when 'supplemental_contact' then data->>'source_company'
        when 'company_keyword' then data->>'company_name' else data->>'company' end subject,
      case kind when 'identity_proposal' then concat_ws(' · ',data->>'status',nullif(data->>'reason',''))
        when 'company_keyword' then data->>'mapping_status' else coalesce(data->>'match_status',data->>'status') end note
    from rows where kind in ('identity_proposal','classification_conflict','event_verification','supplemental_contact','company_keyword')
      or (kind='external_relationship' and data->>'match_status'='unresolved or ambiguous')
  )
  select jsonb_build_object(
    'available',true,
    'profiles',coalesce((select jsonb_agg(to_jsonb(p) order by company,source_row) from profiles p),'[]'::jsonb),
    'external',coalesce((select jsonb_agg(jsonb_build_object(
      'source_row',source_row,'company',data->>'company_source_label','event',data->>'event','edition',data->>'edition',
      'date',nullif(data->>'event_date',''),'relationship',data->>'relationship_type','tier',nullif(data->>'published_tier',''),
      'source_url',data->>'source_url','identity',case when matched_identity then 'Registry match' else 'Needs review' end
    ) order by data->>'event_date' desc nulls last,source_row) from external),'[]'::jsonb),
    'corporate',coalesce((select jsonb_agg(jsonb_build_object('source_row',source_row,
      'company',coalesce(nullif(data->>'company',''),nullif(data->>'company_name',''),nullif(data->>'brand',''),data->>'source_company'),
      'related',coalesce(nullif(data->>'related_company',''),nullif(data->>'related_name',''),data->>'owner'),
      'relationship',coalesce(nullif(data->>'relationship',''),data->>'relationship_observation'),'source_url',data->>'source_url'
    ) order by source_row) from rows where kind='corporate_relationship'),'[]'::jsonb),
    'prospects',coalesce((select jsonb_agg(to_jsonb(p) order by lane,external_editions desc nulls last,
      attendances desc nulls last,company,source_row) from prospects p),'[]'::jsonb),
    'exceptions',coalesce((select jsonb_agg(to_jsonb(e) order by kind,subject,source_row) from exceptions e),'[]'::jsonb),
    'historicalLabelsInReview',(select (evidence->>'unresolved_historical_company_labels')::int
      from portal_private.taxonomy_sources where id='mc014-master-20261214'),
    'monitoringSources',(select count(*) from rows where kind='monitoring_source'),
    'participationRows',jsonb_array_length(audience->'attendance'),
    'attendances',(select count(*) from jsonb_array_elements(audience->'attendance') t where t->>'status'='Attended')
  ) into result;
  return result;
end $mc014$;
revoke all on function public.portal_owner_commercial_intelligence() from public,anon;
grant execute on function public.portal_owner_commercial_intelligence() to authenticated;
