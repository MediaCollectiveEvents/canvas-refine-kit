begin;

create or replace function public.portal_owner_guest_directory()
returns jsonb language plpgsql stable security definer set search_path='' as $directory$
declare result jsonb;
begin
  perform portal_private.require_owner();

  with reviewed as (
    select distinct i.source_version,i.candidate_id,g.person_id
    from portal_private.native_identity_import_evidence i
    join portal_private.native_person_event_guests g using(event_id,guest_ref)
    where i.reviewed_participant
  ), resolved as (
    select candidate_id,(array_agg(distinct person_id))[1] person_id
    from reviewed group by candidate_id having count(distinct person_id)=1
  ), names as (
    select i.person_id,jsonb_agg(distinct btrim(d.display_name) order by btrim(d.display_name)) names
    from portal_private.native_audience_details d
    join reviewed i using(source_version,candidate_id)
    join resolved r using(candidate_id,person_id)
    where nullif(btrim(d.display_name),'') is not null
    group by i.person_id
  ), employment_rows as (
    select distinct e.person_id,e.source_version,e.kind,e.ordinal,
      nullif(nullif(btrim(e.employer),''),'Unknown') employer,
      nullif(nullif(btrim(e.title),''),'Unknown') title,
      nullif(e.evidence->>'event','') event,
      nullif(e.evidence->>'observed_year','') event_year,
      nullif(e.evidence->>'attendance','') outcome,
      case when e.kind='linkedin_employment' then nullif(e.evidence->>'snapshot_received','')
           else nullif(e.evidence->>'observation_date','') end observed_on,
      case when e.kind='linkedin_employment' then 'LinkedIn employment snapshot'
           else coalesce(nullif(e.evidence->>'source',''),'Historical participation evidence') end source,
      nullif(e.evidence->>'source_row','') source_row
    from portal_private.native_employment_evidence e
    join resolved r using(candidate_id,person_id)
    where e.kind in ('linkedin_employment','historical_participation')
  ), employment as (
    select e.person_id,jsonb_agg(to_jsonb(e)-'person_id' order by e.observed_on desc nulls last,e.source_version,e.kind,e.ordinal) evidence
    from employment_rows e group by e.person_id
  ), organisations as (
    select p.person_id,jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'relationship',p.relationship)
      order by a.name,a.id,p.relationship) links
    from portal_private.commercial_account_people p
    join portal_private.commercial_accounts a on a.id=p.account_id
    group by p.person_id
  ), verified_deliveries as (
    select d.*,v.records->(d.source_record_number-1) source_record
    from portal_private.event_crm_participation_delivery d
    join portal_private.report_versions v
      on (v.event_id,v.source_kind,v.id)=(d.event_id,d.source_kind,d.source_report_version_id)
    where d.delivery_state='verified' and d.verified_at is not null and d.source_record_number>0
  ), delivery_people as (
    -- The recorded CRM source row is a one-based report ordinal. Resolve it
    -- through existing event aliases and require a single native guest.
    select d.*,m.person_id
    from verified_deliveries d
    left join lateral (
      select (array_agg(distinct g.person_id))[1] person_id
      from portal_private.meeting_guest_aliases a
      left join portal_private.native_person_event_guests g using(event_id,guest_ref)
      where a.event_id=d.event_id and a.identity in (
        'eb:'||nullif(btrim(d.source_record->>'attendeeId'),''),
        'email:'||nullif(lower(btrim(coalesce(d.source_record->>'email',d.source_record->>'Email'))),''))
      having count(distinct a.guest_ref)=1 and count(distinct g.person_id)=1
    ) m on true
  ), contact_people as (
    select hubspot_portal_id,hubspot_contact_id,(array_agg(distinct person_id))[1] person_id
    from delivery_people
    group by hubspot_portal_id,hubspot_contact_id
    having count(distinct person_id)=1 and count(*) filter(where person_id is null)=0
  ), single_contacts as (
    select hubspot_portal_id,person_id,min(hubspot_contact_id) hubspot_contact_id
    from contact_people c where not exists(
      select 1 from delivery_people d
      where d.hubspot_portal_id=c.hubspot_portal_id and d.person_id=c.person_id
        and d.hubspot_contact_id<>c.hubspot_contact_id)
    group by hubspot_portal_id,person_id having count(*)=1
  ), mappings as (
    select c.person_id,jsonb_agg(jsonb_build_object(
      'portal_id',d.hubspot_portal_id,'contact_id',d.hubspot_contact_id,
      'event_id',d.event_id,'event_name',e.title,'report_id',d.source_report_version_id,
      'source_kind',d.source_kind,'source_row',d.source_record_number,'verified_at',d.verified_at)
      order by d.verified_at desc,d.event_id,d.source_record_number) evidence
    from delivery_people d
    join single_contacts c using(hubspot_portal_id,hubspot_contact_id,person_id)
    left join portal_private.events e on e.id=d.event_id
    group by c.person_id
  )
  select jsonb_build_object(
    'people',coalesce((select jsonb_agg(jsonb_build_object(
      'id',p.id,'names',coalesce(n.names,'[]'::jsonb),'employment',coalesce(e.evidence,'[]'::jsonb),
      'organisations',coalesce(o.links,'[]'::jsonb),'crm_mappings',coalesce(m.evidence,'[]'::jsonb))
      order by p.id)
      from portal_private.native_people p
      left join names n on n.person_id=p.id
      left join employment e on e.person_id=p.id
      left join organisations o on o.person_id=p.id
      left join mappings m on m.person_id=p.id),'[]'::jsonb),
    'ambiguous_candidate_ids',coalesce((select jsonb_agg(candidate_id order by candidate_id)
      from (select candidate_id from reviewed group by candidate_id having count(distinct person_id)>1) a),'[]'::jsonb),
    'crm_review_rows',(select count(*) from delivery_people d
      where not exists(select 1 from single_contacts c where
        (c.hubspot_portal_id,c.hubspot_contact_id,c.person_id)=(d.hubspot_portal_id,d.hubspot_contact_id,d.person_id)))
  ) into result;
  return result;
end $directory$;

revoke all on function public.portal_owner_guest_directory() from public,anon;
grant execute on function public.portal_owner_guest_directory() to authenticated;

commit;
