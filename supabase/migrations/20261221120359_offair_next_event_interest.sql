-- Separate optional 2027 interest from the questionnaire, marketing and ticketing.
-- A row means attendance interest; bring_guest is an optional additional choice.
create table portal_private.offair_next_event_interest (
  user_id uuid primary key references portal_private.offair_replay_completions(user_id) on delete cascade,
  bring_guest boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table portal_private.offair_next_event_interest enable row level security;
revoke all on table portal_private.offair_next_event_interest from public, anon, authenticated, service_role;

create or replace function public.offair_next_event_interest(p_attend boolean default null,p_guest boolean default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare account_id uuid; replay jsonb; result jsonb;
begin
 account_id:=auth.uid();
 replay:=public.offair_replay_status();
 if account_id is null or not coalesce((replay->>'eligible')::boolean,false) or not coalesce((replay->>'completed')::boolean,false) then
   raise exception using errcode='42501',message='attendee_access_required';
 end if;
 if (p_attend is null) <> (p_guest is null) or (p_attend is false and p_guest is true) then
   raise exception using errcode='22023',message='invalid_interest_selection';
 end if;
 if p_attend is true then
   insert into portal_private.offair_next_event_interest(user_id,bring_guest,updated_at)
   values(account_id,p_guest,now())
   on conflict(user_id) do update set bring_guest=excluded.bring_guest,updated_at=excluded.updated_at;
 elsif p_attend is false then
   delete from portal_private.offair_next_event_interest where user_id=account_id;
 end if;
 select jsonb_build_object('attend',true,'guest',bring_guest,'updatedAt',updated_at) into result
 from portal_private.offair_next_event_interest where user_id=account_id and updated_at>now()-interval '12 months';
 return coalesce(result,jsonb_build_object('attend',false,'guest',false,'updatedAt',null));
end $$;
revoke all on function public.offair_next_event_interest(boolean,boolean) from public,anon,authenticated,service_role;
grant execute on function public.offair_next_event_interest(boolean,boolean) to authenticated;

create or replace function public.portal_owner_offair_next_event_interest()
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 perform portal_private.require_owner();
 select coalesce(jsonb_agg(jsonb_build_object('email',c.verified_email,'attend',true,'guest',i.bring_guest,'updatedAt',i.updated_at) order by c.verified_email),'[]'::jsonb) into result
 from portal_private.offair_next_event_interest i
 join portal_private.offair_replay_completions c on c.user_id=i.user_id
 join portal_private.offair_replay_cohort() eligible on eligible.email=c.verified_email
 where c.questionnaire_version='offair-2026-v1' and i.updated_at>now()-interval '12 months';
 return result;
end $$;
revoke all on function public.portal_owner_offair_next_event_interest() from public,anon,authenticated,service_role;
grant execute on function public.portal_owner_offair_next_event_interest() to authenticated;

-- Keep the existing scheduled retention return contract and additionally expire interest.
create or replace function portal_private.offair_replay_retention()
returns jsonb language plpgsql set search_path='' as $$
declare expired_answers integer; expired_attempts integer;
begin
 delete from portal_private.offair_replay_responses where completed_at<=now()-interval '12 months';
 get diagnostics expired_answers=row_count;
 delete from portal_private.offair_replay_code_attempts where attempted_at<=now()-interval '24 hours';
 get diagnostics expired_attempts=row_count;
 delete from portal_private.offair_replay_pending where created_at<=now()-interval '24 hours';
 delete from portal_private.offair_next_event_interest where updated_at<=now()-interval '12 months';
 return jsonb_build_object('deletedFeedback',expired_answers,'deletedCodeAttempts',expired_attempts);
end $$;
revoke all on function portal_private.offair_replay_retention() from public,anon,authenticated,service_role;
