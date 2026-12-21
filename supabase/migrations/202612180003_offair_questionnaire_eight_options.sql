begin;
-- Pre-launch revision only. Refuse to relabel or reinterpret existing submissions.
lock table portal_private.offair_replay_responses in share row exclusive mode;
lock table portal_private.offair_replay_settings in share row exclusive mode;
do $$begin
 if public.offair_replay_available() or exists(select 1 from portal_private.offair_replay_responses) then
  raise exception 'questionnaire_already_in_use_requires_versioned_migration';
 end if;
end$$;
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
 insert into portal_private.offair_replay_responses(user_id,verified_email,questionnaire_version,answers)
 values(auth.uid(),email,'offair-2026-v1',p_answers)
 on conflict(user_id) do update set verified_email=excluded.verified_email,questionnaire_version=excluded.questionnaire_version,answers=excluded.answers,completed_at=now();
 return public.offair_replay_status();
end $$;

revoke all on function public.offair_replay_submit(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.offair_replay_submit(jsonb) to authenticated;
commit;
