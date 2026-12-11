begin;
alter table portal_private.control_centre_quality drop constraint control_centre_quality_result_check;
alter table portal_private.control_centre_quality add constraint control_centre_quality_result_check
  check (result in ('pass','fail','blocked','pending','deferred'));

create or replace function public.portal_owner_control_centre(p_action text, p_task_id text default null, p_value text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare mode text; task_data jsonb; test_data jsonb; resource_data jsonb; resource_url text;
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
  if mode <> 'private_preview' or coalesce(p_action,'') not in ('status','resource','related_resource','quality') then
    raise exception using errcode='42501',message='control_centre_action_denied';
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
-- Retain the adopted requirements in the programme register without duplicating decisions.
update portal_private.control_centre_register_metadata
set metadata=jsonb_set(metadata,'{decisions}',coalesce(metadata->'decisions','[]'::jsonb)||(
  select coalesce(jsonb_agg(d),'[]'::jsonb) from jsonb_array_elements(jsonb_build_array(
  jsonb_build_object('id','MC-D005','text','Use plain English throughout Media Collective interfaces. Put outcomes and next actions first, explain why they matter, use consistent labels, and keep accurate technical details available on request.'),
  jsonb_build_object('id','MC-D006','text','Design for clarity, accessibility and recognition. Keep navigation consistent, show details progressively, avoid unnecessary scrolling, link related work directly, and preserve focus, filters and position when moving between tasks.')
)) d where not (coalesce(metadata->'decisions','[]'::jsonb)
    @> jsonb_build_array(jsonb_build_object('id',d->>'id')))
))
where id and not (coalesce(metadata->'decisions','[]'::jsonb) @> '[{"id":"MC-D005"},{"id":"MC-D006"}]'::jsonb);
commit;
