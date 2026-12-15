-- Media Collective Event Hub Rehearsal only. Create the dedicated password
-- account mc-phase1-partner@example.invalid in this project's Auth first.
begin;
do $fixture$
declare
  fixture_sponsor constant uuid:='4c000000-0000-4000-8000-000000000001';
  enriched_id constant uuid:='4c000000-0000-4000-8000-000000000002';
  raw_id constant uuid:='4c000000-0000-4000-8000-000000000003';
  partner uuid;
  fixture_owner uuid;
  enriched jsonb;
  raw jsonb;
  speaker jsonb:=jsonb_build_object(
    'name','Rehearsal Speaker','company','Fixture Studio','jobTitle','Test Presenter',
    'bio','Synthetic speaker profile for OFF AIR staging acceptance.',
    'companyUrl','','linkedinUrl','','headshot',''
  );
begin
  if to_regprocedure('portal_private.is_phase1_fixture_partner()') is null
    or to_regprocedure('public.portal_owner_offair_final_report()') is not null
    or not exists (select 1 from portal_private.report_versions where id='da484d20-bba1-4d76-9d1f-692bffb7d8f8'
      and jsonb_array_length(records)=154 and records->0 ? 'First name') then
    raise exception 'Expected the isolated Rehearsal archive and Phase 1 release';
  end if;
  perform 1 from portal_private.events where id='off-air' for update;
  if exists (select 1 from portal_private.report_current where event_id='off-air'
    and source_kind in ('enriched','eventbrite_raw') and version_id not in (enriched_id,raw_id)) then
    raise exception 'An existing OFF AIR pointer would be overwritten';
  end if;

  select id into strict partner from auth.users where email='mc-phase1-partner@example.invalid'
    and email_confirmed_at is not null;
  if exists (select from portal_private.owners where user_id=partner)
    or exists (select from portal_private.memberships where user_id=partner and sponsor_id<>fixture_sponsor)
    or exists (select from portal_private.memberships where sponsor_id=fixture_sponsor and user_id<>partner) then
    raise exception 'The fixture requires an exclusive non-owner account';
  end if;
  select user_id into fixture_owner from portal_private.owners where active order by created_at,user_id limit 1;
  if fixture_owner is null then raise exception 'No Rehearsal owner is configured'; end if;

  insert into portal_private.sponsors(id,name) values(fixture_sponsor,'Phase 1 Rehearsal Partner')
    on conflict(id) do nothing;
  insert into portal_private.memberships(user_id,sponsor_id) values(partner,fixture_sponsor)
    on conflict(user_id,sponsor_id) do nothing;
  insert into portal_private.event_access(sponsor_id,event_id,expires_at,can_view_email)
    values(fixture_sponsor,'off-air',now()+interval '7 days',false)
    on conflict(sponsor_id,event_id) do update set expires_at=excluded.expires_at
      where portal_private.event_access.revoked_at is null
        and not portal_private.event_access.can_view_email
        and portal_private.event_access.expires_at<now();
  -- This is a fictional account and does not stand for a person's consent.
  insert into portal_private.terms_acceptance(user_id,terms_version)
    values(partner,'off-air-2026-11-16-v2') on conflict do nothing;

  with guests(n,first_name,last_name,company,title) as (
    values (1,'Harper','Fixture','Fixture Studio','Producer'),
           (2,'Robin','Fixture','Example Broadcast','Director'),
           (3,'Ellis','Fixture','Fixture Studio','Planner')
  ), source as (
    select n,jsonb_build_object('firstName',first_name,'lastName',last_name,'company',company,
      'jobTitle',title,'email','mc-phase1-'||n||'@example.invalid',
      'attendeeId','mc-phase1-'||n,'linkedin','','sourceRow',n+1) row
    from guests
  )
  select jsonb_agg(row order by n) filter(where n<=2),
    jsonb_agg(row||jsonb_build_object('registeredAt','2026-11-19T10:30:00Z',
      'ticketType','Rehearsal','status','Attending') order by n)
    into enriched,raw from source;
  insert into portal_private.report_versions(id,event_id,source_kind,label,report_date,records,sha256,created_by)
    select v.id,'off-air',v.kind,'Phase 1 Rehearsal fixture · '||v.kind,date '2026-11-24',
      v.records,encode(sha256(convert_to(v.records::text,'UTF8')),'hex'),fixture_owner
    from (values (enriched_id,'enriched',enriched),(raw_id,'eventbrite_raw',raw)) v(id,kind,records)
    on conflict(id) do nothing;
  insert into portal_private.report_current(event_id,source_kind,version_id)
    values('off-air','enriched',enriched_id),('off-air','eventbrite_raw',raw_id)
    on conflict(event_id,source_kind) do nothing;

  if exists (select from portal_private.meeting_guest_aliases where event_id='off-air'
    and identity in ('eb:mc-phase1-1','eb:mc-phase1-2','eb:mc-phase1-3',
      'email:mc-phase1-1@example.invalid','email:mc-phase1-2@example.invalid','email:mc-phase1-3@example.invalid')
    and guest_ref not in ('4c000000-0000-4000-8000-000000000011','4c000000-0000-4000-8000-000000000012','4c000000-0000-4000-8000-000000000013')) then
    raise exception 'A synthetic alias collides with an existing guest reference';
  end if;
  insert into portal_private.meeting_guest_refs(id,event_id)
    select ('4c000000-0000-4000-8000-00000000001'||n)::uuid,'off-air'
    from generate_series(1,3) n on conflict(id) do nothing;
  insert into portal_private.meeting_guest_aliases(event_id,identity,guest_ref)
    select 'off-air',identity,('4c000000-0000-4000-8000-00000000001'||n)::uuid
    from generate_series(1,3) n cross join lateral (
      values ('eb:mc-phase1-'||n),('email:mc-phase1-'||n||'@example.invalid')
    ) alias(identity) on conflict(event_id,identity) do nothing;
  insert into portal_private.offair_owner_attendance(guest_ref,event_id,status,updated_by)
    select ('4c000000-0000-4000-8000-00000000001'||n)::uuid,'off-air',status,fixture_owner
    from (values (1,'attended'),(2,'no_show'),(3,'unable_to_attend')) v(n,status)
    on conflict(guest_ref) do nothing;

  insert into portal_private.speaker_profiles(id,events,draft,published,revision,status)
    values('4c000000-0000-4000-8000-000000000004',array['off-air'],speaker,speaker,1,'approved')
    on conflict(id) do nothing;

  -- Upload the actual objects first. Re-run to publish their metadata.
  insert into portal_private.gallery_images(id,event_id,path,filename,caption,content_type,size_bytes,uploaded_by,published,kind)
    select v.id,'off-air',o.name,'rehearsal-'||v.kind||'.png','Synthetic Rehearsal '||v.kind,
      'image/png',(o.metadata->>'size')::bigint,fixture_owner,true,v.kind
    from (values ('4c000000-0000-4000-8000-000000000005'::uuid,'gallery'),
                 ('4c000000-0000-4000-8000-000000000006'::uuid,'marketing')) v(id,kind)
    join storage.objects o on o.bucket_id='event-gallery-private' and o.name='off-air/gallery/'||v.id||'.png'
    on conflict(id) do nothing;
end $fixture$;
commit;
