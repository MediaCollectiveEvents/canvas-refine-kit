begin;
-- Owner-only read API. Same reviewed report and exact unique-email cohort as replay.
create function public.portal_owner_offair_questionnaire_results() returns jsonb
language plpgsql security definer set search_path='' as $$
declare report_count integer; result jsonb;
begin
 perform portal_private.require_owner();
 select count(*) into report_count from portal_private.report_versions
 where event_id='off-air' and label='OFF AIR final source report — 3 December 2026';
 if report_count<>1 then
   return jsonb_build_object('sourceAvailable',false,'enabled',public.offair_replay_available(),'attendees','[]'::jsonb,'excludedAttendedRows',null,'unmatchedResponses',null);
 end if;
 with source as (
   select r,lower(btrim(r->>'Email')) email
   from portal_private.report_versions v cross join lateral jsonb_array_elements(v.records) r
   where v.event_id='off-air' and v.label='OFF AIR final source report — 3 December 2026'
 ), unique_email as (
   select email from source where nullif(email,'') is not null group by email having count(*)=1
 ), cohort as (
   select s.email,concat_ws(' ',nullif(btrim(s.r->>'First name'),''),nullif(btrim(s.r->>'Last name'),'')) name,coalesce(s.r->>'Company','') company
   from source s join unique_email u using(email) where lower(btrim(s.r->>'Attendance status'))='attended'
 ), responses as (
   select distinct on (verified_email) verified_email,answers,completed_at,questionnaire_version
   from portal_private.offair_replay_responses
   where questionnaire_version='offair-2026-v1'
   order by verified_email,completed_at desc,user_id
 )
 select jsonb_build_object('sourceAvailable',true,'enabled',public.offair_replay_available(),
 'attendees',coalesce((select jsonb_agg(jsonb_build_object('email',c.email,'name',c.name,'company',c.company,
 'completedAt',r.completed_at,'answers',r.answers,'questionnaireVersion',r.questionnaire_version) order by c.name,c.email)
 from cohort c left join responses r on r.verified_email=c.email),'[]'::jsonb),
 'excludedAttendedRows',(select count(*) from source where lower(btrim(r->>'Attendance status'))='attended')-(select count(*) from cohort),
 'unmatchedResponses',(select count(*) from portal_private.offair_replay_responses r where not exists(select 1 from cohort c where c.email=r.verified_email)))
 into result;
 return result;
end $$;
revoke all on function public.portal_owner_offair_questionnaire_results() from public,anon,authenticated,service_role;
grant execute on function public.portal_owner_offair_questionnaire_results() to authenticated;
commit;
