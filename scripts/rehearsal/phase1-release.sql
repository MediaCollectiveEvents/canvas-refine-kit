-- Apply in the Media Collective Event Hub Rehearsal dashboard only.
begin;
do $guard$
begin
 if to_regclass('portal_private.control_centre_tasks') is null
   or to_regprocedure('public.portal_owner_offair_final_report()') is not null
   or not exists (select 1 from portal_private.report_versions where id='da484d20-bba1-4d76-9d1f-692bffb7d8f8'
     and event_id='off-air' and jsonb_array_length(records)=154 and records->0 ? 'First name') then
   raise exception 'Expected the isolated Rehearsal archive and Control Centre';
 end if;
end $guard$;

-- Fixed fixture pointers and an authenticated, current grant are required together.
-- This exception never gives another partner or an anonymous caller access.
create or replace function portal_private.is_phase1_fixture_partner() returns boolean
language sql stable security definer set search_path='' as $$
 select exists (
   select 1 from auth.users u
   join portal_private.memberships m on m.user_id=u.id and m.active
   join portal_private.sponsors sp on sp.id=m.sponsor_id and sp.active
   join portal_private.event_access a on a.sponsor_id=sp.id and a.event_id='off-air'
   where u.id=auth.uid() and u.email='mc-phase1-partner@example.invalid'
     and sp.id='4c000000-0000-4000-8000-000000000001'
     and not exists(select 1 from portal_private.memberships other where other.user_id=u.id and other.sponsor_id<>sp.id and other.active)
     and (m.expires_at is null or m.expires_at>now())
     and a.expires_at>now() and a.revoked_at is null and not a.can_view_email
     and (select count(*) from portal_private.report_current c where c.event_id='off-air'
       and (c.source_kind,c.version_id) in (
         ('enriched','4c000000-0000-4000-8000-000000000002'::uuid),
         ('eventbrite_raw','4c000000-0000-4000-8000-000000000003'::uuid)
       ))=2
 );
$$;
revoke all on function portal_private.is_phase1_fixture_partner() from public,anon,authenticated;

create or replace function portal_private.assert_partner_event_window(p_event text,p_now timestamptz default now())
returns void language plpgsql set search_path='' as $$
begin
 if p_event='off-air' and (p_now is null or p_now>=timestamptz '2026-12-16 00:00:00+00')
   and not portal_private.is_phase1_fixture_partner() then
   raise exception using errcode='42501',message='event_access_closed';
 end if;
end $$;

create or replace function portal_private.assert_report_download_window(p_now timestamptz default now())
returns void language plpgsql set search_path='' as $$
begin
 if portal_private.is_phase1_fixture_partner() then return; end if;
 if p_now is null or p_now<timestamptz '2026-11-25 00:00:00+00' then
   raise exception using errcode='42501',message='report_download_not_open';
 end if;
 if p_now>=timestamptz '2026-12-16 00:00:00+00' then
   raise exception using errcode='42501',message='report_download_closed';
 end if;
end $$;

-- Patch existing routines in place. Refuse unexpected definitions so later
-- production or Rehearsal changes cannot be silently overwritten.
do $patch$
declare definition text; revised text;
declare original text;
begin
 definition:=pg_get_functiondef('public.portal_owner_restore(text,bigint,bigint)'::regprocedure);
 original:='if not found then raise exception ''version_not_found'';end if;';
 if position('archive_is_read_only' in definition)=0 then
   revised:=replace(definition,original,original||'
 if exists (select from jsonb_array_elements(original.records) j(row) where j.row ?| array[''First name'',''Last name'']) then
   raise exception ''archive_is_read_only'';
 end if;');
   if revised=definition then raise exception 'Unexpected owner restore definition'; end if;
   execute revised;
 end if;

 definition:=pg_get_functiondef('public.portal_sponsor_attendance(uuid)'::regprocedure);
 if position('reportStatus' in definition)=0 then
   revised:=replace(definition,'''statuses'',coalesce((', '''reportStatus'',case
    when not exists (select 1 from portal_private.report_current where event_id=''off-air'' and source_kind in (''enriched'',''eventbrite_raw'')) then ''unavailable''
    when exists (select 1 from portal_private.attendance_windows where event_id=''off-air'' and closes_at>now()) then ''provisional''
    else ''final'' end,
  ''statuses'',coalesce((');
   if revised=definition then raise exception 'Unexpected attendance definition'; end if;
   execute revised;
 end if;

 definition:=pg_get_functiondef('public.portal_sponsor_guests(text,uuid)'::regprocedure);
 if position('rehearsalFixture' in definition)=0 then
   revised:=replace(definition,'''scope'',''all_guests'',', '''scope'',''all_guests'',''rehearsalFixture'',p_sponsor=''4c000000-0000-4000-8000-000000000001''::uuid and portal_private.is_phase1_fixture_partner(),');
   revised:=replace(revised,'c.source_kind=''eventbrite_raw''','c.source_kind in (''enriched'',''eventbrite_raw'') order by v.created_at desc limit 1');
   if revised=definition then raise exception 'Unexpected sponsor guest definition'; end if;
   execute revised;
 end if;

 definition:=pg_get_functiondef('public.portal_owner_sponsor_preview()'::regprocedure);
 if position('order by v.created_at desc limit 1' in definition)=0 then
   revised:=replace(definition,'c.source_kind=''eventbrite_raw''','c.source_kind in (''enriched'',''eventbrite_raw'') order by v.created_at desc limit 1');
   if revised=definition then raise exception 'Unexpected owner preview definition'; end if;
   execute revised;
 end if;

 definition:=pg_get_functiondef('public.portal_owner_audience(text,jsonb)'::regprocedure);
 if position('mc-phase1-%' in definition)=0 then
   original:=$original$and not exists(select from portal_private.report_current q
       where q.event_id=i.event_id and q.source_kind='enriched')$original$;
   revised:=replace(definition,original,$replacement$and not exists(select from resolved q where q.event_id=i.event_id)$replacement$);
   if revised=definition then raise exception 'Unexpected Audience Explorer archive fallback'; end if;
   definition:=revised;
   revised:=replace(definition,'where q.source_kind=''enriched''','where q.source_kind=''enriched'' and coalesce(j.row->>''attendeeId'','''') not like ''mc-phase1-%''');
   if revised=definition then raise exception 'Unexpected Audience Explorer report resolution'; end if;
   execute revised;
 end if;
end $patch$;

-- Rehearsal had no authenticated execute grant for this guarded routine.
-- Leave ordinary accounts denied and enable only the exclusive fixture partner.
do $phase$
declare definition text; revised text;
begin
 definition:=pg_get_functiondef('public.portal_sponsor_state(text,uuid)'::regprocedure);
 if position('is_phase1_fixture_partner' in definition)=0 then
  if position('require_sponsor' in definition)=0 or has_function_privilege('authenticated','public.portal_sponsor_state(text,uuid)','execute') then
   raise exception 'Unexpected sponsor state permissions';
  end if;
  revised:=regexp_replace(definition,E'\\nbegin\\n',E'\\nbegin\\n'||$check$ if auth.role()='authenticated' and not portal_private.is_phase1_fixture_partner() then
  raise exception using errcode='42501',message='sponsor_access_required';
 end if;
$check$);
  if revised=definition then raise exception 'Unexpected sponsor state definition'; end if;
  execute revised;
 end if;
end $phase$;
grant execute on function public.portal_sponsor_state(text,uuid) to authenticated;
commit;
