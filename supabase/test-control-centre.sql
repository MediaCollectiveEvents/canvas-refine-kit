-- Isolated database only. Synthetic identities and all writes roll back.
begin;
do $$
declare
  owner_id uuid := gen_random_uuid();
  owner_session uuid := gen_random_uuid();
  partner_id uuid := gen_random_uuid();
  partner_session uuid := gen_random_uuid();
  task_data jsonb;
begin
  insert into auth.users(id,email,email_confirmed_at) values
    (owner_id,'owner-mc001@example.invalid',now()),(partner_id,'partner-mc001@example.invalid',now());
  insert into auth.sessions(id,user_id,created_at) values
    (owner_session,owner_id,now()),(partner_session,partner_id,now());
  insert into portal_private.owners(user_id) values(owner_id);
  if has_function_privilege('anon','public.portal_owner_control_centre(text,text,text)','execute')
     or has_table_privilege('authenticated','portal_private.control_centre_tasks','select') then
    raise exception 'MC-001 exposed an anonymous endpoint or direct table access';
  end if;

  perform set_config('request.jwt.claims',jsonb_build_object('sub',partner_id,'session_id',partner_session,'aal','aal2')::text,true);
  begin
    perform public.portal_owner_control_centre('access');
    raise exception 'Partner access was allowed';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'session_id',owner_session,'aal','aal1')::text,true);
  begin
    perform public.portal_owner_control_centre('access');
    raise exception 'Owner without MFA was allowed';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'session_id',owner_session,'aal','aal2')::text,true);
  if public.portal_owner_control_centre('access')->>'mode' is not null then raise exception 'Default enabled'; end if;
  begin
    perform public.portal_owner_control_centre('status','MC-001','completed');
    raise exception 'Disabled feature allowed a mutation';
  exception when insufficient_privilege then null; end;

  update portal_private.control_centre_features set enabled=true,stage='private_preview' where key='control-centre';
  if jsonb_array_length(public.portal_owner_control_centre('list')->'tasks')<>13 then raise exception 'Seed mismatch'; end if;
  begin
    perform public.portal_owner_control_centre('approve_workflow','MC-001');
    raise exception 'Approval allowed before checks passed';
  exception when insufficient_privilege then null; end;
  perform public.portal_owner_control_centre('status','MC-001','in_progress');
  perform public.portal_owner_control_centre('resource','MC-001','https://example.invalid/evidence');
  perform public.portal_owner_control_centre('resource','MC-001','https://example.invalid/evidence');
  select task into task_data from portal_private.control_centre_tasks where id='MC-001';
  if task_data->>'status'<>'in_progress' or jsonb_array_length(task_data->'resources')<>1 then raise exception 'Persistence failed'; end if;
  perform public.portal_owner_control_centre('quality','MC-001',
    '{"test_case":"Synthetic test","result":"pass","evidence":"Verified fixture","version":"fixture"}');
  if not exists(select from portal_private.control_centre_quality where task_id='MC-001'
    and test_case='Synthetic test' and result='pass' and baseline is null) then
    raise exception 'Quality evidence did not persist';
  end if;
  perform public.portal_owner_control_centre('related_resource','MC-001',
    '{"url":"https://example.invalid/evidence","label":"Existing evidence","kind":"Document"}');
  perform public.portal_owner_control_centre('related_resource','MC-001',
    '{"url":"https://example.invalid/spec","label":"Test specification","kind":"Document"}');
  if (select jsonb_array_length(task->'resources') from portal_private.control_centre_tasks where id='MC-001')<>2
     or not exists(select from portal_private.control_centre_tasks where id='MC-001'
       and task->'resources' @> '[{"label":"Test specification","kind":"Document"}]') then
    raise exception 'Named resource or duplicate protection failed';
  end if;
  perform public.portal_owner_control_centre('quality','MC-001',
    '{"test_case":"Deferred check","result":"deferred","evidence":"Awaiting owner review"}');
  perform public.portal_owner_control_centre('quality','MC-001',
    '{"test_case":"Pending check","result":"pending","evidence":"Not run yet"}');
  if (select count(*) from portal_private.control_centre_quality where task_id='MC-001'
       and result in ('deferred','pending'))<>2 then raise exception 'Additional test statuses did not persist'; end if;
  if not exists (select 1 from portal_private.control_centre_features where stage='private_preview') then
    raise exception 'Task completion activated a feature';
  end if;
  begin
    perform public.portal_owner_control_centre('resource','MC-001','javascript:alert(1)');
    raise exception 'Invalid resource accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.portal_owner_control_centre('publish','MC-001','live');
    raise exception 'Publish action was accepted';
  exception when insufficient_privilege then null; end;

  insert into portal_private.control_centre_quality(id,task_id,test_case,result,evidence)
  select 'approval-fixture-'||i,'MC-001','MC-001-OWNER-0'||i||' · Fixture','pass',
    '{"workflow":"mc001-owner-acceptance-v1","recordedAt":"2026-12-11T12:00:00.000Z"}'
  from generate_series(1,4) i;
  task_data := public.portal_owner_control_centre('approve_workflow','MC-001');
  if task_data->>'status'<>'completed' or not (task_data ? 'workflow_acceptance') then
    raise exception 'Guided approval was not saved';
  end if;
  if public.portal_owner_control_centre('approve_workflow','MC-001')<>task_data then
    raise exception 'Guided approval was not idempotent';
  end if;

  update portal_private.control_centre_features set stage='shadow_testing' where key='control-centre';
  begin
    perform public.portal_owner_control_centre('quality','MC-001',
      '{"test_case":"Denied test","result":"pass","evidence":"Must not write"}');
    raise exception 'Shadow quality write was accepted';
  exception when insufficient_privilege then null; end;
  if public.portal_owner_control_centre('list')->>'mode'<>'shadow_testing' then raise exception 'Shadow mode hidden'; end if;
  begin
    perform public.portal_owner_control_centre('status','MC-001','planned');
    raise exception 'Shadow write was accepted';
  exception when insufficient_privilege then null; end;
  update portal_private.control_centre_features set stage='live' where key='control-centre';
  if public.portal_owner_control_centre('access')->>'mode' is not null then raise exception 'Live activation permitted'; end if;

  delete from auth.sessions where id=owner_session;
  begin
    perform public.portal_owner_control_centre('access');
    raise exception 'Revoked session was accepted';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
