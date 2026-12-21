begin;
create table portal_private.offair_replay_pending (
 request_id uuid primary key,
 email text not null unique,
 answers jsonb not null,
 created_at timestamptz not null default now()
);
alter table portal_private.offair_replay_pending enable row level security;
revoke all on portal_private.offair_replay_pending from public,anon,authenticated,service_role;
create function portal_private.offair_validate_pending(p_answers jsonb) returns void
language plpgsql set search_path='' as $$
declare k text; item jsonb; max_items integer; max_index integer;
begin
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

end $$;
revoke all on function portal_private.offair_validate_pending(jsonb) from public,anon,authenticated,service_role;
create function public.offair_replay_stage(p_email text,p_request uuid,p_answers jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare addr text:=lower(btrim(p_email)); result uuid;
begin
 if not coalesce(portal_private.offair_replay_attended(addr),false) then return null; end if;
 perform pg_advisory_xact_lock(hashtextextended(addr,712021));
 delete from portal_private.offair_replay_pending where created_at<=now()-interval '24 hours';
 if p_answers is null then
   select request_id into result from portal_private.offair_replay_pending where email=addr;
   return result;
 end if;
 perform portal_private.offair_validate_pending(p_answers);
 if exists(select 1 from portal_private.offair_replay_completions where verified_email=addr) then return null; end if;
 insert into portal_private.offair_replay_pending(request_id,email,answers) values(p_request,addr,p_answers)
 on conflict(email) do update set request_id=excluded.request_id,answers=excluded.answers,created_at=now();
 return p_request;
end $$;
create function public.offair_replay_finalize(p_request uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare addr text:=portal_private.offair_replay_verified_email(); draft jsonb; result jsonb;
begin
 if not coalesce(portal_private.offair_replay_attended(addr),false) then return public.offair_replay_status(); end if;
 perform pg_advisory_xact_lock(hashtextextended(addr,712021));
 if p_request is not null then
   select answers into draft from portal_private.offair_replay_pending
   where email=addr and request_id=p_request and created_at>now()-interval '24 hours' for update;
   if draft is not null then
     result:=public.offair_replay_submit(draft);
     if (result->>'completed')::boolean then delete from portal_private.offair_replay_pending where email=addr and request_id=p_request; end if;
     return result;
   end if;
 end if;
 return public.offair_replay_status();
end $$;
revoke all on function public.offair_replay_stage(text,uuid,jsonb),public.offair_replay_finalize(uuid) from public,anon,authenticated,service_role;
grant execute on function public.offair_replay_stage(text,uuid,jsonb) to service_role;
grant execute on function public.offair_replay_finalize(uuid) to authenticated;
create or replace function portal_private.offair_replay_retention() returns jsonb
language plpgsql set search_path='' as $$
declare expired_answers integer; expired_attempts integer;
begin
 delete from portal_private.offair_replay_responses where completed_at<=now()-interval '12 months';
 get diagnostics expired_answers=row_count;
 delete from portal_private.offair_replay_code_attempts where attempted_at<=now()-interval '24 hours';
 get diagnostics expired_attempts=row_count;
 delete from portal_private.offair_replay_pending where created_at<=now()-interval '24 hours';
 return jsonb_build_object('deletedFeedback',expired_answers,'deletedCodeAttempts',expired_attempts);
end $$;
revoke all on function portal_private.offair_replay_retention() from public,anon,authenticated,service_role;
commit;
