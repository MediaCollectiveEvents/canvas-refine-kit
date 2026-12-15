-- Media Collective Event Hub Rehearsal only. Remove these object keys through
-- the Storage API/dashboard before this transaction. Never delete storage.objects directly.
begin;
do $guard$
begin
 if to_regprocedure('portal_private.is_phase1_fixture_partner()') is null
   or to_regprocedure('public.portal_owner_offair_final_report()') is not null then
   raise exception 'Expected the isolated Phase 1 Rehearsal release';
 end if;
end $guard$;
delete from portal_private.gallery_images where id in ('4c000000-0000-4000-8000-000000000005','4c000000-0000-4000-8000-000000000006');
delete from portal_private.speaker_profiles where id='4c000000-0000-4000-8000-000000000004';
delete from portal_private.report_current where version_id in ('4c000000-0000-4000-8000-000000000002','4c000000-0000-4000-8000-000000000003');
-- Keep the two immutable fixture snapshots and their audit history for reinstalling.
delete from portal_private.offair_owner_attendance where guest_ref in ('4c000000-0000-4000-8000-000000000011','4c000000-0000-4000-8000-000000000012','4c000000-0000-4000-8000-000000000013');
delete from portal_private.meeting_guest_aliases where event_id='off-air'
  and identity in ('eb:mc-phase1-1','eb:mc-phase1-2','eb:mc-phase1-3','email:mc-phase1-1@example.invalid','email:mc-phase1-2@example.invalid','email:mc-phase1-3@example.invalid')
  and guest_ref in ('4c000000-0000-4000-8000-000000000011','4c000000-0000-4000-8000-000000000012','4c000000-0000-4000-8000-000000000013');
delete from portal_private.meeting_guest_refs where id in ('4c000000-0000-4000-8000-000000000011','4c000000-0000-4000-8000-000000000012','4c000000-0000-4000-8000-000000000013');
delete from portal_private.event_access where sponsor_id='4c000000-0000-4000-8000-000000000001' and event_id='off-air';
delete from portal_private.memberships where sponsor_id='4c000000-0000-4000-8000-000000000001'
  and user_id=(select id from auth.users where email='mc-phase1-partner@example.invalid');
delete from portal_private.terms_acceptance where terms_version='off-air-2026-11-16-v2'
  and user_id=(select id from auth.users where email='mc-phase1-partner@example.invalid');
delete from portal_private.sponsors where id='4c000000-0000-4000-8000-000000000001';
commit;
