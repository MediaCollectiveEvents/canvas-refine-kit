#!/usr/bin/env python3
"""Generate an MC-014 Rehearsal SQL bundle from the private master ZIP."""
import argparse
import csv
import hashlib
import io
import json
import os
from pathlib import Path
import zipfile

SOURCE = "mc014-master-20261214"
INPUTS = {
    "02_external_relationships.csv": ("external_relationship", 205),
    "03_company_profile_observations.csv": ("company_profile", 77),
    "04_monitoring_sources.csv": ("monitoring_source", 57),
    "05_corporate_relationships.csv": ("corporate_relationship", 12),
    "06_identity_link_proposals.csv": ("identity_proposal", 9),
    "10_additional_contact_evidence.csv": ("supplemental_contact", 5),
    "15_company_keyword_crosswalk.csv": ("company_keyword", 283),
    "16_commercial_prospect_review.csv": ("commercial_prospect", 143),
    "17_2027_verification_queue.csv": ("event_verification", 2),
    "18_classification_conflicts.csv": ("classification_conflict", 20),
}
SCHEMA = Path(__file__).resolve().parents[2] / "supabase/migrations/202612140001_owner_commercial_intelligence.sql"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def json_sql(value):
    payload = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    if "$mc014_json$" in payload:
        raise ValueError("SQL delimiter in source data")
    return f"$mc014_json${payload}$mc014_json$::jsonb"


def read_csv(archive, name):
    return list(csv.DictReader(io.TextIOWrapper(archive.open(name), encoding="utf-8-sig")))


def build(archive_path, production=False):
    with zipfile.ZipFile(archive_path) as archive:
        manifest = json.loads(archive.read("manifest.json"))
        if len(manifest) != 22 or any(digest(archive.read(name)) != sha for name, sha in manifest.items()):
            raise ValueError("The master manifest did not verify")
        evidence = []
        for filename, (kind, expected) in INPUTS.items():
            records = read_csv(archive, filename)
            if len(records) != expected:
                raise ValueError(f"Unexpected count in {filename}")
            for ordinal, row in enumerate(records, 1):
                state = "source_only" if kind in {
                    "external_relationship", "corporate_relationship", "monitoring_source", "company_profile"
                } else "review"
                if kind == "external_relationship" and row["match_status"] == "unresolved or ambiguous":
                    state = "review"
                evidence.append({
                    "kind": kind, "source_file": filename, "source_row": ordinal,
                    "evidence": {key: value for key, value in row.items() if value != ""},
                    "disposition": "prospect" if kind == "commercial_prospect" else state,
                })
        keywords = read_csv(archive, "14_new_keyword_proposals.csv")
        if len({row["proposed_id"] for row in keywords}) != 29 or any(
            row["active"].lower() != "false" or row["status"] != "proposed" for row in keywords
        ):
            raise ValueError("Expected 29 distinct, inactive proposals")
        historical_review = len(read_csv(archive, "19_unresolved_historical_company_labels.csv"))
        if historical_review != 445:
            raise ValueError("Unexpected historical review count")
    metadata = {
        "release_sha": digest(archive_path.read_bytes()),
        "manifest": manifest,
        "unresolved_historical_company_labels": historical_review,
        "keyword_proposals": keywords,
    }
    release = metadata["release_sha"]
    scope = ", ".join(f"'{kind}'" for kind, _ in INPUTS.values())
    imports = f"""
insert into portal_private.taxonomy_sources(id,evidence)
values ('{SOURCE}',{json_sql(metadata)})
on conflict(id) do nothing;
do $scope$
begin
  if (select evidence->>'release_sha' from portal_private.taxonomy_sources where id='{SOURCE}')
      is distinct from '{release}' then
    raise exception 'MC-014 is registered for a different master';
  end if;
end $scope$;
insert into portal_private.commercial_import_evidence
  (release_sha,kind,source_file,source_row,evidence,disposition)
select '{release}',kind,source_file,source_row,evidence,disposition
from jsonb_to_recordset({json_sql(evidence)})
as i(kind text,source_file text,source_row int,evidence jsonb,disposition text)
on conflict(release_sha,kind,source_row) do nothing;
insert into portal_private.taxonomy_terms(id,kind,label,description,status,evidence_locator)
select k->>'proposed_id','keyword',k->>'name',k->>'definition','proposed','{SOURCE}'
from portal_private.taxonomy_sources s cross join lateral jsonb_array_elements(s.evidence->'keyword_proposals') k
where s.id='{SOURCE}'
on conflict(id) do nothing;
insert into portal_private.taxonomy_term_sources(term_id,source_id)
select id,'{SOURCE}' from portal_private.taxonomy_terms where evidence_locator='{SOURCE}' and status='proposed'
on conflict(term_id,source_id) do nothing;
"""
    guard = (
        "not exists(select from portal_private.report_versions "
        "where id='abe88d22-3b27-45c6-a934-76327381edf8' and event_id='off-air')"
        if production else
        "not exists(select from portal_private.control_centre_tasks where id='MC-014')"
    )
    prerequisites = Path(__file__).with_name("production_taxonomy_prerequisites.sql").read_text() if production else ""
    minimum_comparison = "<" if production else "<>"
    return f"""begin;
lock table portal_private.commercial_import_evidence in share row exclusive mode;
do $target$
begin
  if (select count(*) from portal_private.native_participation_evidence){minimum_comparison}2378
      or (select count(*) from portal_private.native_participation_evidence where source_status='Attended'){minimum_comparison}1704
      or (select count(distinct lower(btrim(a.name))) from portal_private.commercial_sponsorships s
          join portal_private.commercial_accounts a on a.id=s.account_id
          where s.event_id='off-air' and s.starts_on='2026-11-24'
            and lower(btrim(a.name)) in ('ateme','appear','norsk video','waldo consulting'))<>4
      or {guard} then
    raise exception 'MC-014 target prerequisites differ from the approved baseline';
  end if;
end $target$;
{prerequisites}
create temporary table mc014_baseline on commit drop as
select
  (select md5(jsonb_agg(to_jsonb(r) order by r.event_id,r.source_kind)::text) from portal_private.report_current r) pointers,
  (select md5(jsonb_agg(jsonb_build_array(source_company_id,market_side,approved_company_category)
       order by source_company_id)::text) from portal_private.native_company_classification_evidence) classifications,
  (select count(*) from portal_private.taxonomy_active_versions) active_terms,
  (select count(*) from portal_private.native_participation_evidence) participation,
  (select count(*) from portal_private.native_participation_evidence where source_status='Attended') attendance,
  (select count(*) from portal_private.commercial_accounts) accounts,
  (select count(*) from portal_private.commercial_opportunities) opportunities,
  (select count(*) from portal_private.commercial_sponsorships) sponsorships;
{SCHEMA.read_text()}
{imports}
-- Re-insert the stored keys through the same constraints and assert no changes.
do $repeat$
declare inserted int;
begin
  insert into portal_private.commercial_import_evidence
    (release_sha,kind,source_file,source_row,evidence,disposition)
  select release_sha,kind,source_file,source_row,evidence,disposition from portal_private.commercial_import_evidence
  where release_sha='{release}' and kind in ({scope})
  on conflict(release_sha,kind,source_row) do nothing;
  get diagnostics inserted=row_count;
  if inserted<>0 then raise exception 'Evidence repeat inserted % rows', inserted; end if;
  insert into portal_private.taxonomy_terms(id,kind,label,description,status,evidence_locator)
  select id,kind,label,description,status,evidence_locator from portal_private.taxonomy_terms
  where evidence_locator='{SOURCE}' on conflict(id) do nothing;
  get diagnostics inserted=row_count;
  if inserted<>0 then raise exception 'Keyword repeat inserted % rows', inserted; end if;
end $repeat$;
savepoint mc014_rollback_check;
delete from portal_private.commercial_import_evidence where release_sha='{release}' and kind in ({scope});
delete from portal_private.taxonomy_term_sources where source_id='{SOURCE}';
delete from portal_private.taxonomy_terms where evidence_locator='{SOURCE}' and status='proposed';
delete from portal_private.taxonomy_sources where id='{SOURCE}';
do $rollback$
begin
  if exists(select from portal_private.commercial_import_evidence where release_sha='{release}')
      or exists(select from portal_private.taxonomy_terms where evidence_locator='{SOURCE}')
      or (select count(*) from portal_private.commercial_sponsorships)<>(select sponsorships from mc014_baseline) then
    raise exception 'Scoped rollback verification failed';
  end if;
end $rollback$;
rollback to savepoint mc014_rollback_check;
do $verify$
begin
  if (select count(*) from portal_private.commercial_import_evidence where release_sha='{release}')<>813
      or (select count(*) from portal_private.taxonomy_terms where evidence_locator='{SOURCE}' and status='proposed')<>29
      or (select count(*) from portal_private.taxonomy_term_sources where source_id='{SOURCE}')<>29
      or (select count(*) from portal_private.taxonomy_active_versions)<>(select active_terms from mc014_baseline)
      or (select count(*) from portal_private.commercial_accounts)<>(select accounts from mc014_baseline)
      or (select count(*) from portal_private.commercial_opportunities)<>(select opportunities from mc014_baseline)
      or (select count(*) from portal_private.commercial_sponsorships)<>(select sponsorships from mc014_baseline)
      or (select count(*) from portal_private.native_participation_evidence)<>(select participation from mc014_baseline)
      or (select count(*) from portal_private.native_participation_evidence where source_status='Attended')<>(select attendance from mc014_baseline)
      or (select md5(jsonb_agg(to_jsonb(r) order by r.event_id,r.source_kind)::text) from portal_private.report_current r)
         is distinct from (select pointers from mc014_baseline)
      or (select md5(jsonb_agg(jsonb_build_array(source_company_id,market_side,approved_company_category)
           order by source_company_id)::text) from portal_private.native_company_classification_evidence)
         is distinct from (select classifications from mc014_baseline)
      or has_function_privilege('anon','public.portal_owner_commercial_intelligence()','execute')
      or has_table_privilege('authenticated','portal_private.commercial_import_evidence','select')
      or has_table_privilege('anon','portal_private.commercial_import_evidence','select') then
    raise exception 'MC-014 release validation failed';
  end if;
  begin
    perform public.portal_owner_commercial_intelligence();
    raise exception 'Owner RPC unexpectedly accepted a session without owner claims';
  exception when insufficient_privilege then
    null;
  end;
end $verify$;
notify pgrst,'reload schema';
commit;
select 813 evidence_rows,29 inactive_proposals,
       count(*) participation_rows,count(*) filter(where source_status='Attended') attendances,
       0 repeat_inserts,true scoped_rollback_passed,true access_checks_passed
from portal_private.native_participation_evidence;
"""


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("master_zip", type=Path)
    parser.add_argument("output_sql", type=Path)
    parser.add_argument("--production", action="store_true")
    args = parser.parse_args()
    sql = build(args.master_zip, production=args.production)
    fd = os.open(args.output_sql, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as output:
        output.write(sql)
