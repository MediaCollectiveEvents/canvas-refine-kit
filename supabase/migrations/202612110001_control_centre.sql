begin;
create table portal_private.control_centre_tasks (
  id text primary key check (id ~ '^MC-[0-9]{3}$'),
  task jsonb not null check (jsonb_typeof(task) = 'object' and task->>'id' = id)
);
create table portal_private.control_centre_features (
  key text primary key,
  enabled boolean not null default false,
  stage text not null default 'proposed' check (stage in ('proposed','specified','in_development',
    'private_preview','shadow_testing','validated','approved','live','monitoring','retired'))
);
create table portal_private.control_centre_quality (
  id text primary key,
  task_id text not null references portal_private.control_centre_tasks(id),
  test_case text not null,
  result text check (result in ('pass','fail','blocked')),
  baseline jsonb,
  metric_definition text,
  evidence text,
  version text,
  cost numeric check (cost >= 0),
  duration_ms bigint check (duration_ms >= 0)
);
create table portal_private.control_centre_register_metadata (
  id boolean primary key default true check (id),
  metadata jsonb not null
);
alter table portal_private.control_centre_tasks enable row level security;
alter table portal_private.control_centre_features enable row level security;
alter table portal_private.control_centre_quality enable row level security;
alter table portal_private.control_centre_register_metadata enable row level security;
revoke all on portal_private.control_centre_tasks, portal_private.control_centre_features,
  portal_private.control_centre_quality, portal_private.control_centre_register_metadata
  from public, anon, authenticated;
insert into portal_private.control_centre_features(key) values ('control-centre');

create function public.portal_owner_control_centre(p_action text, p_task_id text default null, p_value text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare mode text; task_data jsonb;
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
  if mode <> 'private_preview' or coalesce(p_action,'') not in ('status','resource') then
    raise exception using errcode='42501',message='control_centre_action_denied';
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
revoke all on function public.portal_owner_control_centre(text,text,text) from public, anon;
grant execute on function public.portal_owner_control_centre(text,text,text) to authenticated;
commit;
