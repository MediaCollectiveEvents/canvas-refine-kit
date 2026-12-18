begin;
-- Closed by default. This is an independent attendee entitlement, never a partner membership.
create table portal_private.offair_replay_settings (
 singleton boolean primary key default true check(singleton), enabled boolean not null default false
);
insert into portal_private.offair_replay_settings(singleton) values(true);
create table portal_private.offair_replay_responses(
 user_id uuid primary key references auth.users(id) on delete cascade,
 verified_email text not null, questionnaire_version text not null check(questionnaire_version='offair-2026-v1'),
 answers jsonb not null, completed_at timestamptz not null default now()
);
create table portal_private.offair_replay_code_attempts(
 email_hash text not null, ip_hash text not null, attempted_at timestamptz not null default now()
);
create index offair_replay_attempt_email on portal_private.offair_replay_code_attempts(email_hash,attempted_at);
create index offair_replay_attempt_ip on portal_private.offair_replay_code_attempts(ip_hash,attempted_at);
alter table portal_private.offair_replay_settings enable row level security;
alter table portal_private.offair_replay_responses enable row level security;
alter table portal_private.offair_replay_code_attempts enable row level security;
revoke all on portal_private.offair_replay_settings,portal_private.offair_replay_responses,portal_private.offair_replay_code_attempts from public,anon,authenticated,service_role;

-- The reviewed final source, NOT Eventbrite check-ins or claimed attendance, is authoritative.
-- Shared/missing emails or conflicting source versions fail closed pending manual reconciliation.
create function portal_private.offair_replay_attended(p_email text) returns boolean
language sql stable security definer set search_path='' as $$
 select coalesce((select enabled from portal_private.offair_replay_settings where singleton),false)
 and nullif(lower(btrim(p_email)),'') is not null
 and (select count(*) from portal_private.report_versions
   where event_id='off-air' and label='OFF AIR final source report — 3 December 2026')=1
 and (select count(*) from portal_private.report_versions v
   cross join lateral jsonb_array_elements(v.records) r
   where v.event_id='off-air' and v.label='OFF AIR final source report — 3 December 2026'
     and lower(btrim(r->>'Email'))=lower(btrim(p_email)))=1
 and exists(select 1 from portal_private.report_versions v
   cross join lateral jsonb_array_elements(v.records) r
   where v.event_id='off-air' and v.label='OFF AIR final source report — 3 December 2026'
     and lower(btrim(r->>'Email'))=lower(btrim(p_email))
     and lower(btrim(r->>'Attendance status'))='attended');
$$;
create function portal_private.offair_replay_verified_email() returns text
language sql stable security definer set search_path='' as $$
 select lower(btrim(email)) from auth.users where id=auth.uid() and email_confirmed_at is not null;
$$;
create function portal_private.offair_replay_panels() returns text[]
language sql stable security definer set search_path='' as $$
 select array(select panel from unnest(array['the-debrief','ai-survival-guide','faultline-futures']) p(panel)
 where (select count(*) from storage.objects where bucket_id='offair-panel-recordings'
 and name in(panel||'.m4a',panel||'.docx'))=2);
$$;
revoke all on function portal_private.offair_replay_attended(text),portal_private.offair_replay_verified_email(),portal_private.offair_replay_panels() from public,anon,authenticated,service_role;

create function public.offair_replay_available() returns boolean
language sql stable security definer set search_path='' as $$
 select coalesce((select enabled from portal_private.offair_replay_settings where singleton),false);
$$;
create function public.offair_replay_status() returns jsonb
language plpgsql security definer set search_path='' as $$
declare email text; completed boolean;
begin
 email:=portal_private.offair_replay_verified_email();
 if not coalesce(portal_private.offair_replay_attended(email),false) then
   return jsonb_build_object('eligible',false,'completed',false,'panels','[]'::jsonb);
 end if;
 completed:=exists(select 1 from portal_private.offair_replay_responses
   where user_id=auth.uid() and verified_email=email and questionnaire_version='offair-2026-v1');
 return jsonb_build_object('eligible',true,'completed',completed,'panels',
   case when completed then to_jsonb(portal_private.offair_replay_panels()) else '[]'::jsonb end);
end $$;
-- A complete server-validated response, not a browser flag or a marketing opt-in.
create function public.offair_replay_submit(p_answers jsonb) returns jsonb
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
   max_index:=case k when 'values' then 11 when 'topics' then 9 when 'formats' then 14 when 'channels' then 5 else 7 end;
   max_items:=case when k in ('values','topics') then 3 else max_index+1 end;
   if jsonb_typeof(p_answers->k) is distinct from 'array' then raise exception 'incomplete_questionnaire';end if;
   if jsonb_array_length(p_answers->k)>max_items then raise exception 'invalid_questionnaire';end if;
   for item in select value from jsonb_array_elements(p_answers->k) loop
     if jsonb_typeof(item)<>'number' or item::text !~ '^[0-9]{1,2}$' or (item::text)::int>max_index then raise exception 'invalid_questionnaire';end if;
   end loop;
   if (select count(distinct value) from jsonb_array_elements(p_answers->k))<>jsonb_array_length(p_answers->k) then raise exception 'invalid_questionnaire';end if;
 end loop;
 insert into portal_private.offair_replay_responses(user_id,verified_email,questionnaire_version,answers)
 values(auth.uid(),email,'offair-2026-v1',p_answers)
 on conflict(user_id) do update set verified_email=excluded.verified_email,questionnaire_version=excluded.questionnaire_version,answers=excluded.answers,completed_at=now();
 return public.offair_replay_status();
end $$;
-- Only the trusted email gateway may check eligibility for sending codes.
create function public.offair_replay_code_route(p_email text,p_email_hash text,p_ip_hash text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if p_email_hash !~ '^[a-f0-9]{64}$' or p_ip_hash !~ '^[a-f0-9]{64}$' then return false;end if;
 perform pg_advisory_xact_lock(712019);
 delete from portal_private.offair_replay_code_attempts where attempted_at<now()-interval '24 hours';
 if (select count(*) from portal_private.offair_replay_code_attempts where email_hash=p_email_hash and attempted_at>now()-interval '15 minutes')>=3
 or (select count(*) from portal_private.offair_replay_code_attempts where ip_hash=p_ip_hash and attempted_at>now()-interval '15 minutes')>=12 then return false;end if;
 insert into portal_private.offair_replay_code_attempts(email_hash,ip_hash) values(p_email_hash,p_ip_hash);
 return coalesce(portal_private.offair_replay_attended(p_email),false);
end $$;
-- Existing private owner media remains available for administration. All non-owner delivery
-- goes through the new authenticated response-checking gateway. Existing issued links expire.
create or replace function portal_private.can_read_offair_recording(p_name text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if p_name !~ '^(the-debrief|ai-survival-guide|faultline-futures)\.(m4a|docx)$' then return false;end if;
 if not exists(select 1 from portal_private.owners where user_id=auth.uid() and active) then return false;end if;
 perform portal_private.require_gallery_reader(null);
 return split_part(p_name,'.',1)=any(portal_private.offair_replay_panels());
exception when insufficient_privilege then return false;
end $$;
create or replace function public.portal_offair_panel_recordings(p_partner uuid) returns text[]
language plpgsql security definer set search_path='' as $$
begin
 perform portal_private.require_gallery_reader(p_partner);
 if p_partner is not null then return array[]::text[];end if;
 return portal_private.offair_replay_panels();
end $$;
revoke all on function public.offair_replay_available(),public.offair_replay_status(),public.offair_replay_submit(jsonb),public.offair_replay_code_route(text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.offair_replay_available() to anon,authenticated;
grant execute on function public.offair_replay_status(),public.offair_replay_submit(jsonb) to authenticated;
grant execute on function public.offair_replay_code_route(text,text,text) to service_role;
commit;
