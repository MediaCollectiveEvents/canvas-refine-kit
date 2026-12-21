begin;
-- This feature is not activated. Do not silently reinterpret existing submissions.
lock table portal_private.offair_replay_settings in share row exclusive mode;
lock table portal_private.offair_replay_responses in share row exclusive mode;
do $$begin
 if public.offair_replay_available() or exists(select 1 from portal_private.offair_replay_responses) then
  raise exception 'questionnaire_already_in_use_requires_review';
 end if;
end$$;
create table portal_private.offair_replay_completions (
 user_id uuid primary key references auth.users(id) on delete cascade,
 verified_email text not null unique,
 questionnaire_version text not null check(questionnaire_version='offair-2026-v1'),
 notice_version text not null check(notice_version='offair-privacy-2026-12-18-v1'),
 completed_at timestamptz not null default now()
);
alter table portal_private.offair_replay_completions enable row level security;
revoke all on portal_private.offair_replay_completions from public,anon,authenticated,service_role;
create index offair_replay_responses_retention on portal_private.offair_replay_responses(completed_at);
create or replace function public.offair_replay_status() returns jsonb
language plpgsql security definer set search_path='' as $$
declare email text; completed boolean;
begin
 email:=portal_private.offair_replay_verified_email();
 if not coalesce(portal_private.offair_replay_attended(email),false) then
   return jsonb_build_object('eligible',false,'completed',false,'panels','[]'::jsonb);
 end if;
 completed:=exists(select 1 from portal_private.offair_replay_completions
   where user_id=auth.uid() and verified_email=email and questionnaire_version='offair-2026-v1');
 return jsonb_build_object('eligible',true,'completed',completed,'panels',
   case when completed then to_jsonb(portal_private.offair_replay_panels()) else '[]'::jsonb end);
end $$;

create or replace function public.offair_replay_submit(p_answers jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare email text; k text; item jsonb; max_items integer; max_index integer;
begin
 email:=portal_private.offair_replay_verified_email();
 if not coalesce(portal_private.offair_replay_attended(email),false) then
   raise exception using errcode='42501',message='attendee_access_required';
 end if;
 if jsonb_typeof(p_answers) is distinct from 'object' or octet_length(p_answers::text)>12000
 or coalesce(p_answers->>'fullName','') !~ '[^[:space:]]'
 or length(p_answers->>'fullName')>160
 or p_answers->'ack' is distinct from 'true'::jsonb
 or coalesce(p_answers->>'overall','') !~ '^[0-4]$'
 or coalesce(p_answers->>'welcome','') !~ '^[0-4]$'
 or coalesce(p_answers->>'safe','') !~ '^[0-4]$'
 or jsonb_typeof(p_answers->'marketing') is distinct from 'boolean'
 or length(coalesce(p_answers->>'feedback',''))>1200
 or length(coalesce(p_answers->>'friendSummary',''))>500
 or length(coalesce(p_answers->>'topicsOther',''))>240
 or length(coalesce(p_answers->>'formatsOther',''))>240
 then raise exception 'incomplete_questionnaire'; end if;
 if exists(select 1 from jsonb_object_keys(p_answers) x(key) where key not in
 ('fullName','ack','marketing','overall','welcome','safe','feedback','friendSummary','values','topics','formats','channels','roles','topicsOther','formatsOther')) then raise exception 'invalid_questionnaire';end if;
 foreach k in array array['values','topics','formats','channels','roles'] loop
   max_index:=case k when 'values' then 7 when 'topics' then 7 when 'formats' then 7 when 'channels' then 5 else 7 end;
   max_items:=case when k in ('values','topics') then 3 else max_index+1 end;
   if jsonb_typeof(p_answers->k) is distinct from 'array' then raise exception 'incomplete_questionnaire';end if;
   if jsonb_array_length(p_answers->k)>max_items then raise exception 'invalid_questionnaire';end if;
   for item in select value from jsonb_array_elements(p_answers->k) loop
     if jsonb_typeof(item)<>'number' or item::text !~ '^[0-9]{1,2}$' or (item::text)::int>max_index then raise exception 'invalid_questionnaire';end if;
   end loop;
   if (select count(distinct value) from jsonb_array_elements(p_answers->k))<>jsonb_array_length(p_answers->k) then raise exception 'invalid_questionnaire';end if;
 end loop;
 -- Serialize repeated submissions for the same authenticated account. Do not extend retention on retries.
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,712020));
 if exists(select 1 from portal_private.offair_replay_completions c where c.user_id=auth.uid() and c.verified_email=email) then
   return public.offair_replay_status();
 end if;
 if exists(select 1 from portal_private.offair_replay_completions c where c.user_id=auth.uid() or c.verified_email=email) then
   raise exception using errcode='42501',message='attendee_identity_review_required';
 end if;
 insert into portal_private.offair_replay_completions(user_id,verified_email,questionnaire_version,notice_version)
 values(auth.uid(),email,'offair-2026-v1','offair-privacy-2026-12-18-v1');
 insert into portal_private.offair_replay_responses(user_id,verified_email,questionnaire_version,answers)
 values(auth.uid(),email,'offair-2026-v1',p_answers);
 return public.offair_replay_status();
end $$;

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
   select r,lower(btrim(r->>'Email')) email
   from portal_private.report_versions v cross join lateral jsonb_array_elements(v.records) r
   where v.event_id='off-air' and v.label='OFF AIR final source report — 3 December 2026'
 ), unique_email as (
   select email from source where nullif(email,'') is not null group by email having count(*)=1
 ), cohort as (
   select s.email,concat_ws(' ',nullif(btrim(s.r->>'First name'),''),nullif(btrim(s.r->>'Last name'),'')) name,coalesce(s.r->>'Company','') company
   from source s join unique_email u using(email) where lower(btrim(s.r->>'Attendance status'))='attended'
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
-- Database owner only; never exposed through the Data API. No email, CRM or auth-user changes.
create function portal_private.offair_replay_retention() returns jsonb
language plpgsql set search_path='' as $$
declare expired_answers integer; expired_attempts integer;
begin
 delete from portal_private.offair_replay_responses where completed_at<=now()-interval '12 months';
 get diagnostics expired_answers=row_count;
 delete from portal_private.offair_replay_code_attempts where attempted_at<=now()-interval '24 hours';
 get diagnostics expired_attempts=row_count;
 return jsonb_build_object('deletedFeedback',expired_answers,'deletedCodeAttempts',expired_attempts);
end $$;
revoke all on function portal_private.offair_replay_retention() from public,anon,authenticated,service_role;
revoke all on function public.offair_replay_status(),public.offair_replay_submit(jsonb),public.portal_owner_offair_questionnaire_results() from public,anon,authenticated,service_role;
grant execute on function public.offair_replay_status(),public.offair_replay_submit(jsonb),public.portal_owner_offair_questionnaire_results() to authenticated;
commit;
