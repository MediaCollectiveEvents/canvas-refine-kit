begin;
lock table portal_private.offair_replay_settings in share row exclusive mode;
do $$begin if (select enabled from portal_private.offair_replay_settings where singleton) then raise exception 'disable_replay_before_email_resolution_migration';end if;end$$;
-- Preserve the reviewed report. Only explicitly resolved rows may use an
-- alternate address, and only a single mailbox for that exact source row.
create table portal_private.offair_replay_email_resolutions (
 source_row_sha256 text primary key check(source_row_sha256 ~ '^[a-f0-9]{64}$'),
 canonical_email text not null unique check(canonical_email=lower(btrim(canonical_email))
   and canonical_email ~ '^[^[:space:]@;]+@[^[:space:]@;]+[.][^[:space:]@;]+$'),
 resolution_evidence text not null check(length(btrim(resolution_evidence)) between 1 and 400),
 resolved_at timestamptz not null default now()
);
alter table portal_private.offair_replay_email_resolutions enable row level security;
revoke all on portal_private.offair_replay_email_resolutions from public,anon,authenticated,service_role;

-- The same canonical cohort is used for access and owner reporting. All
-- occurrences, including non-attended rows and unselected aliases, count for
-- ambiguity detection. An unmapped, changed, or ambiguous source fails closed.
create function portal_private.offair_replay_cohort()
returns table(email text,name text,company text)
language sql stable set search_path='' as $$
 with source as (
  select r,ord
  from portal_private.report_versions v
  cross join lateral jsonb_array_elements(v.records) with ordinality x(r,ord)
  where v.event_id='off-air' and v.label='OFF AIR final source report — 3 December 2026'
    and (select count(*) from portal_private.report_versions q
         where q.event_id='off-air' and q.label='OFF AIR final source report — 3 December 2026')=1
 ), tokens as (
  select distinct s.ord,lower(btrim(t.token)) email
  from source s cross join lateral regexp_split_to_table(coalesce(s.r->>'Email',''),';') t(token)
  where lower(btrim(t.token)) ~ '^[^[:space:]@;]+@[^[:space:]@;]+[.][^[:space:]@;]+$'
 ), unambiguous as (
  select email from tokens group by email having count(*)=1
 ), candidates as (
  select s.r,s.ord,
   case when strpos(coalesce(s.r->>'Email',''),';')>0 then m.canonical_email
   else lower(btrim(s.r->>'Email')) end email
  from source s
  left join portal_private.offair_replay_email_resolutions m
   on m.source_row_sha256=encode(sha256(convert_to(s.r::text,'UTF8')),'hex')
  where lower(btrim(s.r->>'Attendance status'))='attended'
 )
 select c.email,concat_ws(' ',nullif(btrim(c.r->>'First name'),''),nullif(btrim(c.r->>'Last name'),'')),coalesce(c.r->>'Company','')
 from candidates c join tokens t on t.ord=c.ord and t.email=c.email
 join unambiguous u on u.email=c.email;
$$;
revoke all on function portal_private.offair_replay_cohort() from public,anon,authenticated,service_role;

create or replace function portal_private.offair_replay_attended(p_email text) returns boolean
language sql stable security definer set search_path='' as $$
 select coalesce((select enabled from portal_private.offair_replay_settings where singleton),false)
   and exists(select 1 from portal_private.offair_replay_cohort() c
              where c.email=lower(btrim(p_email)));
$$;
revoke all on function portal_private.offair_replay_attended(text) from public,anon,authenticated,service_role;
create or replace function public.portal_owner_offair_questionnaire_results() returns jsonb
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
   select r from portal_private.report_versions v cross join lateral jsonb_array_elements(v.records) r
   where v.event_id='off-air' and v.label='OFF AIR final source report — 3 December 2026'
 ), cohort as (
   select * from portal_private.offair_replay_cohort()
 ), responses as (
   select c.verified_email,c.completed_at,c.questionnaire_version,
     case when a.completed_at>now()-interval '12 months' then a.answers else null end as answers
   from portal_private.offair_replay_completions c
   left join portal_private.offair_replay_responses a on a.user_id=c.user_id and a.verified_email=c.verified_email and a.questionnaire_version=c.questionnaire_version
   where c.questionnaire_version='offair-2026-v1'
 )
 select jsonb_build_object('sourceAvailable',true,'enabled',public.offair_replay_available(),
 'attendees',coalesce((select jsonb_agg(jsonb_build_object('email',c.email,'name',c.name,'company',c.company,
 'completedAt',r.completed_at,'answers',r.answers,'questionnaireVersion',r.questionnaire_version) order by c.name,c.email)
 from cohort c left join responses r on r.verified_email=c.email),'[]'::jsonb),
 'excludedAttendedRows',(select count(*) from source where lower(btrim(r->>'Attendance status'))='attended')-(select count(*) from cohort),
 'unmatchedResponses',(select count(*) from portal_private.offair_replay_completions r where not exists(select 1 from cohort c where c.email=r.verified_email)))
 into result;
 return result;
end $$;

revoke all on function public.portal_owner_offair_questionnaire_results() from public,anon,authenticated,service_role;
grant execute on function public.portal_owner_offair_questionnaire_results() to authenticated;
commit;
