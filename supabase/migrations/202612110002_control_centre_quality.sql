begin;
create or replace function public.portal_owner_control_centre(p_action text, p_task_id text default null, p_value text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare mode text; task_data jsonb; test_data jsonb;
begin
  perform portal_private.require_owner();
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
  if mode <> 'private_preview' or coalesce(p_action,'') not in ('status','resource','quality') then
    raise exception using errcode='42501',message='control_centre_action_denied';
  end if;
  if p_action='quality' then
    if p_value is null or length(p_value)>5000 then
      raise exception using errcode='22023',message='invalid_test_evidence';
    end if;
    test_data := p_value::jsonb;
    if jsonb_typeof(test_data) <> 'object'
       or coalesce(length(btrim(test_data->>'test_case')),0) not between 1 and 180
       or coalesce(test_data->>'result','') not in ('pass','fail','blocked')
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
    update portal_private.control_centre_tasks set task=jsonb_set(task,'{status}',to_jsonb(p_value))
      where id=p_task_id returning task into task_data;
  else
    if p_value is null or length(p_value)>2048 or p_value !~ '^https://[^[:space:]/?#]+[^[:space:]]*$' then
      raise exception using errcode='22023',message='invalid_resource_url';
    end if;
    update portal_private.control_centre_tasks
      set task=case when exists (
        select 1 from jsonb_array_elements(task->'resources') r(value)
        where r.value=to_jsonb(p_value) or r.value->>'url'=p_value
      ) then task
        else jsonb_set(task,'{resources}',task->'resources'||jsonb_build_array(p_value)) end
      where id=p_task_id returning task into task_data;
  end if;
  if not found then raise exception using errcode='22023',message='unknown_task'; end if;
  return task_data;
end $$;
commit;
