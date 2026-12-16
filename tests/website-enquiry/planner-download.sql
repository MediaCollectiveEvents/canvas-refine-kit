-- Run only on isolated Rehearsal after the dedicated migration. All fixture writes roll back.
begin;
do $$
declare
  f text := 'public.portal_record_staging_planner_download(uuid,text,text,text,text,integer,text,text)';
  id uuid := '11111111-1111-4111-8111-111111111111';
begin
  if has_function_privilege('anon', f, 'EXECUTE') or has_function_privilege('authenticated', f, 'EXECUTE')
    or not has_function_privilege('service_role', f, 'EXECUTE') then raise exception 'unexpected intake grants'; end if;
  if has_table_privilege('anon', 'portal_private.planner_download_requests', 'SELECT')
    or has_table_privilege('authenticated', 'portal_private.planner_download_requests', 'SELECT')
    or has_table_privilege('service_role', 'portal_private.planner_download_requests', 'INSERT')
    then raise exception 'unexpected table grants'; end if;
  if not public.portal_record_staging_planner_download(id,'QA','Tester','Fixture','qa@example.invalid',2027,'xlsx','planner-download-privacy-v1') then raise exception 'valid intake rejected'; end if;
  if not public.portal_record_staging_planner_download(id,'QA','Tester','Fixture','QA@example.invalid',2027,'xlsx','planner-download-privacy-v1') then raise exception 'exact retry rejected'; end if;
  if public.portal_record_staging_planner_download(id,'QA','Changed','Fixture','qa@example.invalid',2027,'xlsx','planner-download-privacy-v1') then raise exception 'mismatched retry accepted'; end if;
  if (select count(*) from portal_private.planner_download_requests where request_id=id) <> 1 then raise exception 'duplicate created'; end if;
  begin
    perform public.portal_record_staging_planner_download(gen_random_uuid(),'QA','Tester','Fixture','qa@example.invalid',2027,'xlsx','incorrect');
    raise exception 'invalid notice accepted';
  exception when check_violation then null;
  end;
end $$;
rollback;
