"""Print private SQL for the approved MC-006 source projection."""

import csv
import hashlib
import io
import json
from pathlib import Path
import sys
import zipfile


def rows(archive, name):
    with archive.open(name) as raw:
        return list(csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig")))


def name_key(name):
    return " ".join(name.casefold().split())


def fingerprint(row, fields):
    values = [row[field] for field in fields]
    if any("\x1f" in value for value in values):
        raise ValueError("Unexpected source field separator")
    return hashlib.sha256("\x1f".join(values).encode()).hexdigest()


def sql_payload(records):
    payload = json.dumps(records, ensure_ascii=False, separators=(",", ":"))
    if "$mc006_source$" in payload:
        raise ValueError("Unexpected SQL delimiter in source")
    return "$mc006_source$" + payload + "$mc006_source$"


with zipfile.ZipFile(sys.argv[1]) as package:
    targets = rows(package, "imports/DPP_targets.csv")
    people = rows(package, "imports/linkedin_reconciliation_2026-12-11/contacts_latest.csv")
    with zipfile.ZipFile(io.BytesIO(package.read("reference/classification_provisional.zip"))) as data:
        classifications = rows(data, "historical_roles_classified.csv")
    with zipfile.ZipFile(io.BytesIO(package.read("reference/contact_linkedin.zip"))) as data:
        history = rows(data, "historical_event_observations.csv")

people_by_id = {row["candidate_contact_id"]: row for row in people}
history_keys = ("candidate_contact_id", "event", "company", "job_title", "attendance", "source", "source_row")
classified_by_source = {tuple(row[k] for k in history_keys): row for row in classifications}
if len(people_by_id) != 1428 or len(targets) != 521 or len(history) != 2378 or len(classified_by_source) != 2378:
    raise ValueError("Unexpected v3 source counts or duplicate identity/source keys")

details = []
for ordinal, row in enumerate(history, 1):
    classification = classified_by_source[tuple(row[k] for k in history_keys)]
    person = people_by_id[row["candidate_contact_id"]]
    if name_key(person["name"]) != name_key(row["name"]):
        raise ValueError("Historical name differs from candidate authority")
    details.append({
        "kind": "historical_participation", "ordinal": ordinal, "candidate_id": row["candidate_contact_id"],
        "display_name": row["name"], "function_area": classification["functional_area"],
        "evidence_hash": fingerprint(row, history_keys),
    })

for ordinal, row in enumerate(targets, 1):
    candidate = row["candidate_contact_id"] or None
    person = people_by_id.get(candidate)
    if person and name_key(person["name"]) != name_key(row["name"]):
        raise ValueError("Recruitment name differs from candidate authority")
    details.append({
        "kind": "recruitment_target", "ordinal": ordinal, "candidate_id": candidate,
        "display_name": row["name"], "source_company": row["target_list_companies"] or None,
        "source_title": row["target_list_job_titles"] or None,
        "evidence_hash": fingerprint(row, (
            "candidate_contact_id", "target_list", "source_rows",
            "target_list_companies", "target_list_job_titles",
        )),
    })

migration = (Path(__file__).resolve().parents[1] / "supabase/migrations/202612120003_owner_audience_explorer.sql").read_text()
production = sys.argv[2:] == ["--production"]
isolated_if = r"\if :mc006_isolated" if production else ""
isolated_endif = r"\endif" if production else ""
ddl = migration.split("-- MC-006 source projection start.", 1)[1].rsplit("commit;", 1)[0]
print("begin;")
if production:
    # Keep existing production view security and grants unchanged.
    print(migration.split("-- These native views", 1)[0].removeprefix("begin;"))
print(ddl[ddl.index("create table"):])
print(f"""
create temporary table audience_details_input on commit drop as
select * from jsonb_to_recordset({sql_payload(details)}::jsonb)
  as i(kind text,ordinal integer,candidate_id text,display_name text,function_area text,
    source_company text,source_title text,evidence_hash text);
alter table audience_details_input enable row level security;
lock table portal_private.native_audience_details in share row exclusive mode;
do $validate$
begin
  if has_table_privilege('authenticated','portal_private.native_audience_details','SELECT')
     or has_function_privilege('anon','public.portal_owner_audience(text,jsonb)','EXECUTE') then
    raise exception 'Audience Explorer data permissions exceed the owner-only scope';
  end if;
  if has_table_privilege('anon','portal_private.native_audience_details','SELECT')
     or has_table_privilege('authenticated','portal_private.audience_saved_profiles','SELECT')
     or not has_function_privilege('authenticated','public.portal_owner_audience(text,jsonb)','EXECUTE') then
    raise exception 'Audience Explorer owner permissions do not match the accepted configuration';
  end if;
  if (select count(*) from audience_details_input i
    join portal_private.native_import_observations o
      on (o.source_version,o.kind,o.ordinal)=('mc002-integration-v3',i.kind,i.ordinal)
    where i.evidence_hash = (
      select encode(sha256(convert_to(string_agg(coalesce(o.evidence->>f.key,''),chr(31) order by f.position),'UTF8')),'hex')
      from unnest(case i.kind
        when 'historical_participation' then array['candidate_contact_id','event','company','job_title','attendance','source','source_row']
        else array['candidate_contact_id','target_list','source_rows','target_list_companies','target_list_job_titles']
      end) with ordinality f(key,position)
    )) <> 2899 then
    raise exception 'Source evidence differs from the validated MC-002 observations';
  end if;
  if exists(select from audience_details_input i join portal_private.native_audience_details d
      on (d.source_version,d.kind,d.ordinal)=('mc002-integration-v3',i.kind,i.ordinal)
      where (d.candidate_id,d.display_name,d.function_area,d.source_company,d.source_title)
        is distinct from (i.candidate_id,i.display_name,i.function_area,i.source_company,i.source_title)) then
    raise exception 'Existing Audience Explorer source details conflict with this package';
  end if;
end $validate$;
insert into portal_private.native_audience_details
  (source_version,kind,ordinal,candidate_id,display_name,function_area,source_company,source_title)
select 'mc002-integration-v3',kind,ordinal,candidate_id,display_name,function_area,source_company,source_title
from audience_details_input on conflict do nothing;
{isolated_if}
{"savepoint isolated_owner_check;" if production else ""}
{'''insert into auth.sessions(id,user_id,aal,created_at,updated_at,tag)
select gen_random_uuid(),o.user_id,'aal2',now(),now(),'mc006-isolated-verification'
from portal_private.owners o join auth.users u on u.id=o.user_id
where o.active and u.email_confirmed_at is not null order by o.user_id limit 1;''' if production else ""}
select set_config('request.jwt.claims', (select jsonb_build_object(
  'sub',s.user_id,'session_id',s.id,'role','authenticated','aal',s.aal)::text
  from auth.sessions s join portal_private.owners o on o.user_id=s.user_id and o.active
  where s.created_at>now()-interval '8 hours' and (s.not_after is null or s.not_after>now())
  order by s.created_at desc limit 1), true) is not null as owner_session_present;
set local role authenticated;
do $postcheck$
declare
  result jsonb := public.portal_owner_audience('read','{{}}'::jsonb);
  totals jsonb;
begin
  select jsonb_object_agg(status,n) into totals from (
    select r->>'status' status,count(*) n from jsonb_array_elements(result->'attendance') r
    where r->>'event_id'='off-air' group by 1
  ) x;
  if totals is distinct from '{{"Attended":103,"No show":27,"Unable to attend":17,"Unconfirmed":6}}'::jsonb
     or jsonb_array_length(result->'attendance')<>2378
     or (select count(distinct r->>'event_id') from jsonb_array_elements(result->'attendance') r)<>22
     or jsonb_array_length(result->'recruitment')<>521
     or (select count(*) from jsonb_array_elements(result->'recruitment') r where nullif(r->>'display_name','') is not null)<>521 then
    raise exception 'Audience Explorer totals or permissions did not match the reviewed scope';
  end if;
end $postcheck$;
reset role;
{"rollback to isolated_owner_check;" if production else ""}
{isolated_endif}
select count(*) as imported_source_details from portal_private.native_audience_details
  where source_version='mc002-integration-v3';
commit;
""")
