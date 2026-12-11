begin;
update portal_private.control_centre_tasks set task=task||jsonb_build_object(
 'guided_acceptance_steps','["MC-001-OWNER-01","MC-001-OWNER-02","MC-001-OWNER-03","MC-001-OWNER-04"]'::jsonb,
 'guided_acceptance_workflow','mc001-owner-acceptance-v1')
where id='MC-001';
create or replace function public.portal_owner_control_centre(p_action text, p_task_id text default null, p_value text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare mode text; task_data jsonb; test_data jsonb; resource_data jsonb; resource_url text; actor uuid; required_steps jsonb;
begin
  actor := portal_private.require_owner();
  select stage into mode from portal_private.control_centre_features where key='control-centre'
    and enabled and stage in ('private_preview','shadow_testing');
  if p_action='access' then return jsonb_build_object('mode',mode); end if;
  if mode is null then raise exception using errcode='42501',message='control_centre_disabled'; end if;
  if p_action='list' then
    return jsonb_build_object('mode',mode,
      'tasks',coalesce((select jsonb_agg(task order by id) from portal_private.control_centre_tasks),'[]'::jsonb),
      'metadata',(select metadata from portal_private.control_centre_register_metadata where id),
      'features',(select jsonb_agg(to_jsonb(f) order by key) from portal_private.control_centre_features f),
      'quality',coalesce((select jsonb_agg(to_jsonb(q) order by id) from portal_private.control_centre_quality q),'[]'::jsonb));
  end if;

  -- Shadow is read-only. This private preview has no publish, CRM or activation actions.
  if mode <> 'private_preview' or coalesce(p_action,'') not in ('status','resource','related_resource','quality','approve_workflow') then
    raise exception using errcode='42501',message='control_centre_action_denied';
  end if;
  if p_action='approve_workflow' then
    select task into task_data from portal_private.control_centre_tasks where id=p_task_id for update;
    if task_data ? 'workflow_acceptance' then return task_data; end if;
    required_steps := task_data->'guided_acceptance_steps';
    if coalesce(jsonb_array_length(required_steps),0)=0 or exists (
      select from jsonb_array_elements_text(required_steps) required(step)
      where coalesce((select q.result from portal_private.control_centre_quality q
        where q.task_id=p_task_id and split_part(q.test_case,' · ',1)=required.step
        and q.evidence like '%"workflow":"' || (task_data->>'guided_acceptance_workflow') || '"%'
        order by substring(q.evidence from '"recordedAt":"([^"]+)"') desc nulls last,q.id desc limit 1),'') <> 'pass'
    ) or exists (
      select from jsonb_array_elements_text(task_data->'dependencies') d(dependency_id)
      where not exists(select from portal_private.control_centre_tasks t
        where t.id=d.dependency_id and t.task->>'status'='completed')
    ) then raise exception using errcode='42501',message='workflow_checks_incomplete'; end if;
    update portal_private.control_centre_tasks set task=task||jsonb_build_object(
      'status','completed','workflow_acceptance',jsonb_build_object('approved_at',now(),'approved_by',actor))
      where id=p_task_id returning task into task_data;
    return task_data;
  end if;
  if p_action='quality' then
    if p_value is null or length(p_value)>5000 then
      raise exception using errcode='22023',message='invalid_test_evidence';
    end if;
    test_data := p_value::jsonb;
    if jsonb_typeof(test_data) <> 'object'
       or coalesce(length(btrim(test_data->>'test_case')),0) not between 1 and 180
       or coalesce(test_data->>'result','') not in ('pass','fail','blocked','pending','deferred')
       or coalesce(length(btrim(test_data->>'evidence')),0) not between 1 and 3000
       or coalesce(length(test_data->>'version'),0)>200
       or not exists(select from portal_private.control_centre_tasks where id=p_task_id) then
      raise exception using errcode='22023',message='invalid_test_evidence';
    end if;
    insert into portal_private.control_centre_quality(id,task_id,test_case,result,evidence,version)
    values (gen_random_uuid()::text,p_task_id,btrim(test_data->>'test_case'),test_data->>'result',
      btrim(test_data->>'evidence'),nullif(btrim(test_data->>'version'),''))
    returning to_jsonb(control_centre_quality) into task_data;
    return task_data;
  end if;
  if p_action='status' then
    if p_value is null or p_value not in ('planned','blocked','in_progress','completed') then
      raise exception using errcode='22023',message='invalid_task_status';
    end if;
    if exists(select from portal_private.control_centre_tasks where id=p_task_id
      and ((p_value='completed' and task ? 'guided_acceptance_steps') or task ? 'workflow_acceptance')) then
      raise exception using errcode='42501',message='use_guided_workflow_approval';
    end if;
    update portal_private.control_centre_tasks set task=jsonb_set(task,'{status}',to_jsonb(p_value))
      where id=p_task_id returning task into task_data;
  else
    if p_action='related_resource' then
      if p_value is null or length(p_value)>2500 then
        raise exception using errcode='22023',message='invalid_resource_url';
      end if;
      resource_data := p_value::jsonb;
      resource_url := resource_data->>'url';
      if coalesce(length(btrim(resource_data->>'label')),0) not between 1 and 180
        or coalesce(resource_data->>'kind','') not in ('Document','File','Website','Plugin','Development task','Conversation') then
        raise exception using errcode='22023',message='invalid_resource_url';
      end if;
      resource_data := jsonb_build_object('url',resource_url,'label',btrim(resource_data->>'label'),'kind',resource_data->>'kind');
    else
      resource_url := p_value;
      resource_data := to_jsonb(p_value);
    end if;
    if resource_url is null or length(resource_url)>2048 or resource_url !~ '^https://[^[:space:]/?#@]+[^[:space:]]*$' then
      raise exception using errcode='22023',message='invalid_resource_url';
    end if;
    update portal_private.control_centre_tasks
      set task=case when exists (
        select 1 from jsonb_array_elements(task->'resources') r(value)
        where r.value=to_jsonb(resource_url) or r.value->>'url'=resource_url
      ) then task
        else jsonb_set(task,'{resources}',task->'resources'||jsonb_build_array(resource_data)) end
      where id=p_task_id returning task into task_data;
  end if;
  if not found then raise exception using errcode='22023',message='unknown_task'; end if;
  return task_data;
end $$;
commit;
