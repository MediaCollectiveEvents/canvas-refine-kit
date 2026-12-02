begin;

create function public.portal_owner_offair_final_report() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  guests jsonb;
  statuses jsonb;
begin
  perform portal_private.require_owner();
  guests := portal_private.sponsor_guest_rows('off-air');
  statuses := public.portal_sponsor_attendance(null)->'statuses';

  return coalesce((
    with guest_rows as (
      select guest, ordinal,
        count(*) over (partition by guest->>'guestRef') as reference_count
      from jsonb_array_elements(guests) with ordinality as g(guest, ordinal)
    ),
    source_rows as (
      select source, ordinal
      from jsonb_array_elements(portal_private.meeting_guest_source_rows('off-air'))
        with ordinality as s(source, ordinal)
    ),
    report_rows as (
      select g.guest || jsonb_build_object(
        'email', coalesce((
          select string_agg(distinct substring(alias from 7), '; ' order by substring(alias from 7))
          from jsonb_array_elements_text(s.source->'_aliases') as a(alias)
          where alias like 'email:%'
        ), ''),
        'attendance', case when g.reference_count = 1
          then coalesce(statuses->>(g.guest->>'guestRef'), 'unconfirmed') else 'unconfirmed' end,
        'source', 'Registration'
      ) as row_data
      from guest_rows g join source_rows s using (ordinal)
    ),
    unmatched_registrations as (
      select distinct on (lower(btrim(r->>'email'))) jsonb_build_object(
        'firstName', r->>'firstName', 'lastName', r->>'lastName', 'email', r->>'email',
        'company', r->>'company', 'jobTitle', r->>'jobTitle', 'registeredAt', r->>'registeredAt',
        'attendance', 'unconfirmed', 'source', 'Eventbrite registration'
      ) as row_data
      from portal_private.report_current c
      join portal_private.report_versions v on v.id=c.version_id
      cross join lateral jsonb_array_elements(v.records) r
      where c.event_id='off-air' and c.source_kind='eventbrite_raw'
        and nullif(btrim(r->>'email'), '') is not null
        and not portal_private.registration_is_deleted('off-air',r)
        and not exists (
          select 1 from source_rows s
          where (s.source->'_aliases') ? ('email:' || lower(btrim(r->>'email')))
        )
      order by lower(btrim(r->>'email')), r->>'registeredAt' nulls last, r->>'attendeeId'
    ),
    walk_ins as (
      select jsonb_build_object(
        'firstName', w.first_name, 'lastName', w.last_name, 'email', w.email,
        'company', w.company, 'registeredAt', w.registered_at,
        'attendance', 'unconfirmed', 'source', 'Walk-in kiosk'
      ) as row_data
      from portal_private.walk_in_registrations w
      where w.event_id='off-air' and w.deleted_at is null
    )
    select jsonb_agg(row_data order by row_data->>'lastName', row_data->>'firstName', row_data->>'email')
    from (
      select row_data from report_rows
      union all select row_data from unmatched_registrations
      union all select row_data from walk_ins
    ) combined
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.portal_owner_offair_final_report() from public, anon, authenticated;
grant execute on function public.portal_owner_offair_final_report() to authenticated;

commit;
