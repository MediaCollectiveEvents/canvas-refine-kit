-- Run only against an isolated test database with Phase 5A installed.
-- All test fixtures and report changes are rolled back.
begin;
do $$
declare
 owner_id uuid:=gen_random_uuid(); owner_session uuid:=gen_random_uuid();
 a uuid:=gen_random_uuid(); a_session uuid:=gen_random_uuid(); a_team uuid:=gen_random_uuid();
 b uuid:=gen_random_uuid(); b_session uuid:=gen_random_uuid(); b_team uuid:=gen_random_uuid();
 profile text:='phase5-test-'||gen_random_uuid()::text;
 url text:='https://www.linkedin.com/in/'||profile;
 other_url text:=url||'-other';
 receipt jsonb:='{"received":true}';
 review jsonb; revision bigint;
 report_before uuid; people_before bigint; interests_before bigint;
begin
 if has_function_privilege('anon','public.portal_mpts_recruitment_nominate(uuid,text)','EXECUTE')
 or has_function_privilege('anon','public.portal_owner_mpts_recruitment_nominations()','EXECUTE')
 or has_table_privilege('authenticated','portal_private.partner_recruitment_nominations','SELECT')
 or has_table_privilege('authenticated','portal_private.partner_recruitment_nominations','INSERT')
 or has_table_privilege('authenticated','portal_private.partner_recruitment_nominations','UPDATE')
 or has_table_privilege('authenticated','portal_private.partner_recruitment_nominations','DELETE')
 then raise exception 'Recruitment direct access exposed';end if;

 insert into auth.users(id,email,email_confirmed_at,aud,role)
 values(owner_id,owner_id||'@example.invalid',now(),'authenticated','authenticated'),
       (a,a||'@example.invalid',now(),'authenticated','authenticated'),
       (b,b||'@example.invalid',now(),'authenticated','authenticated');
 insert into auth.sessions(id,user_id,created_at,updated_at)
 values(owner_session,owner_id,now(),now()),(a_session,a,now(),now()),(b_session,b,now(),now());
 insert into portal_private.owners(user_id) values(owner_id);
 insert into portal_private.sponsors(id,name)
 values(a_team,'Recruitment test A '||a_team),(b_team,'Recruitment test B '||b_team);
 insert into portal_private.memberships(user_id,sponsor_id) values(a,a_team),(b,b_team);
 insert into portal_private.event_access(sponsor_id,event_id,expires_at)
 values(b_team,'off-air',now()+interval '1 day');

 perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'session_id',owner_session,'role','authenticated','aal','aal2')::text,true);
 perform public.portal_mpts_report('grant_team',null,jsonb_build_object('sponsor',a_team,'expiresAt',now()+interval '1 day'));
 revision:=(public.portal_mpts_report('owner_settings')->>'revision')::bigint;
 perform public.portal_mpts_report('publish',null,jsonb_build_object('filename','Synthetic recruitment test CSV','revision',revision,'agreed',true,'rows',
 jsonb_build_array(jsonb_build_object('attendeeId',profile,'firstName','Synthetic','lastName','Guest','email',profile||'@example.invalid','company','Example','jobTitle','Director','linkedin',url))));
 select version_id into report_before from portal_private.report_current where event_id='mpts-reception-2027' and source_kind='enriched';
 select count(*) into people_before from portal_private.native_people;
 select count(*) into interests_before from portal_private.meeting_interests;

 begin
  perform public.portal_mpts_recruitment_nominate(null,url);
  raise exception 'Owner null sponsor accepted';
 exception when insufficient_privilege then null;end;

 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'session_id',b_session,'role','authenticated','aal','aal1')::text,true);
 begin
  perform public.portal_mpts_recruitment_nominate(b_team,url);
  raise exception 'OFF AIR-only access accepted';
 exception when insufficient_privilege then null;end;
 begin
  perform public.portal_mpts_recruitment_nominate(a_team,url);
  raise exception 'Cross-team submission accepted';
 exception when insufficient_privilege then null;end;

 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'session_id',a_session,'role','authenticated','aal','aal1')::text,true);
 begin
  perform public.portal_mpts_recruitment_nominate(a_team,url);
  raise exception 'Missing terms accepted';
 exception when insufficient_privilege then if sqlerrm<>'terms_required' then raise;end if;end;
 perform public.portal_mpts_report('accept',a_team,'{"agreed":true,"version":"mpts-reception-2027-v1"}');

 begin
  perform public.portal_owner_mpts_recruitment_nominations();
  raise exception 'Partner accessed owner review';
 exception when insufficient_privilege then null;end;
 begin
  perform public.portal_mpts_recruitment_nominate(a_team,'https://linkedin.com.evil.invalid/in/test');
  raise exception 'Invalid host accepted';
 exception when invalid_parameter_value then null;end;
 begin
  perform public.portal_mpts_recruitment_nominate(a_team,'https://www.linkedin.com/company/test');
  raise exception 'Company profile accepted';
 exception when invalid_parameter_value then null;end;

 if public.portal_mpts_recruitment_nominate(a_team,url) is distinct from receipt
 or public.portal_mpts_recruitment_nominate(a_team,'https://uk.linkedin.com/in/'||upper(profile)||'/?trk=test') is distinct from receipt
 or public.portal_mpts_recruitment_nominate(a_team,other_url) is distinct from receipt
 then raise exception 'Receipt distinguishes existing, repeated or new profiles';end if;

 perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'session_id',owner_session,'role','authenticated','aal','aal2')::text,true);
 perform public.portal_mpts_report('grant_team',null,jsonb_build_object('sponsor',b_team,'expiresAt',now()+interval '1 day'));
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'session_id',b_session,'role','authenticated','aal','aal1')::text,true);
 perform public.portal_mpts_report('accept',b_team,'{"agreed":true,"version":"mpts-reception-2027-v1"}');
 if public.portal_mpts_recruitment_nominate(b_team,url) is distinct from receipt
 then raise exception 'Cross-team receipt differs';end if;

 perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'session_id',owner_session,'role','authenticated','aal','aal2')::text,true);
 review:=public.portal_owner_mpts_recruitment_nominations();
 if review->>'report_available' is distinct from 'true' then raise exception 'Report availability incorrect';end if;
 if (select count(*) from jsonb_array_elements(review->'nominations') n where n->>'linkedin_url'=url and n->>'nominating_teams'='2' and n->>'current_report_url_match'='true')<>2
 then raise exception 'Cross-team counts, deduplication or report URL evidence incorrect';end if;
 if (select count(*) from jsonb_array_elements(review->'nominations') n where n->>'linkedin_url'=other_url and n->>'nominating_teams'='1' and n->>'current_report_url_match'='false')<>1
 then raise exception 'Unmatched URL evidence incorrect';end if;
 if (select count(*) from portal_private.partner_recruitment_nominations where sponsor_id in(a_team,b_team))<>3
 then raise exception 'Unexpected nomination count';end if;
 if (select version_id from portal_private.report_current where event_id='mpts-reception-2027' and source_kind='enriched') is distinct from report_before
 or (select count(*) from portal_private.native_people)<>people_before
 or (select count(*) from portal_private.meeting_interests)<>interests_before
 then raise exception 'Nomination changed an unrelated record';end if;

 perform public.portal_mpts_report('revoke_team',null,jsonb_build_object('sponsor',a_team));
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'session_id',a_session,'role','authenticated','aal','aal1')::text,true);
 begin
  perform public.portal_mpts_recruitment_nominate(a_team,url);
  raise exception 'Revoked access still permits nomination';
 exception when insufficient_privilege then null;end;
end $$;
rollback;
select 'PASS: MPTS nomination isolation, consent, deduplication, uniform receipts and read-only owner review' as result;
