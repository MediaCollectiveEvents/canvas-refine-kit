import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import ts from 'typescript';

const db = new PGlite();
await db.exec(`
 create role anon;
 create role authenticated;
 create schema portal_private;
 create table portal_private.events(id text primary key,title text,event_date date);
 insert into portal_private.events values ('off-air','OFF AIR','2026-11-24'),('mpts-reception-2027','MPTS','2027-05-12');
 create table portal_private.audit(actor uuid,event_id text,action text);
 create table portal_private.terms_acceptance(user_id uuid,terms_version text);
 create function portal_private.require_owner() returns uuid language plpgsql as $$ begin
  if current_setting('test.owner',true) is distinct from 'yes' then raise exception 'owner_access_required'; end if;
  return '11111111-1111-4111-8111-111111111111';
 end $$;
 create function portal_private.require_sponsor(event_id text,sponsor uuid) returns uuid language plpgsql as $$ begin
  if sponsor::text <> '22222222-2222-4222-8222-222222222222' or event_id is distinct from current_setting('test.event',true) then
   raise exception 'sponsor_access_required';end if;
  return '22222222-2222-4222-8222-222222222222';
 end $$;
 create function portal_private.require_mpts_report(sponsor uuid) returns uuid language sql as $$
  select portal_private.require_sponsor('mpts-reception-2027',sponsor);
 $$;
 create function portal_private.assert_report_download_window() returns void language plpgsql as $$ begin
  if current_setting('test.exports',true) is distinct from 'yes' then raise exception 'report_download_closed';end if;
 end $$;
 create function portal_private.mpts_report_ends_at() returns timestamptz language sql as $$select now()+interval '1 day'$$;
 revoke all on schema portal_private from public,anon,authenticated;
`);
await db.exec(await fs.readFile('supabase/migrations/202612070061_gender_representation.sql','utf8'));
const scalar = async (sql, params) => (await db.query(sql, params)).rows[0].result;
const partner = '22222222-2222-4222-8222-222222222222';
const ownerState = () => scalar('select public.portal_owner_gender_representation() result');
const access = (event = 'off-air', exportCsv = false) =>
  scalar('select public.portal_gender_representation($1,$2,$3) result', [event, partner, exportCsv]);
const save = (action, rows, revision, event = 'off-air') =>
  scalar('select public.portal_owner_gender_representation($1,$2,$3,$4) result', [event, action, rows && JSON.stringify(rows), revision]);
await db.exec("set role anon");
await assert.rejects(() => access(), /permission denied/);
await assert.rejects(() => ownerState(), /permission denied/);
await db.exec("set role authenticated; select set_config('test.event','off-air',false)");
await assert.rejects(() => ownerState(), /owner_access_required/);
await assert.rejects(() => access(), /terms_required/);
await db.exec(`reset role; insert into portal_private.terms_acceptance values ('${partner}','off-air-2026-11-16-v2');set role authenticated`);
assert.deepEqual(await access(), { rows: null });
await assert.rejects(() => access('mpts-reception-2027'), /sponsor_access_required/);
await assert.rejects(() => save('approve', [], 0), /owner_access_required/);
await db.exec("select set_config('test.owner','yes',false)");
const original = (await ownerState()).events.find(event => event.id === 'off-air').draft;
assert.deepEqual(original.map(row => [row.panellists,row.combined,row.panellistsPercent,row.combinedPercent]), [[5,5,50,39],[5,8,50,61]]);
await assert.rejects(() => save('approve', [{...original[0],name:'Individual'}], 0), /invalid_representation/);
await assert.rejects(() => save('approve', original.map(row=>({...row,combinedPercent:50})), 0), /invalid_representation/);
await assert.rejects(() => save('approve', [original[0],{...original[1],label:'female'}], 0), /invalid_representation/);
const approved = await save('approve', original, 0);
assert.equal(approved.revision, 1);
assert.deepEqual(await access(), { rows: original });
await assert.rejects(() => access('off-air', true), /report_download_closed/);
await db.exec("select set_config('test.exports','yes',false)");
assert.deepEqual(await access('off-air', true), { rows: original });
const edited = [
  {label:'Female',panellists:5,combined:5,panellistsPercent:45,combinedPercent:36},
  {label:'Male',panellists:5,combined:8,panellistsPercent:46,combinedPercent:57},
  {label:'Non-binary',panellists:1,combined:1,panellistsPercent:9,combinedPercent:7},
];
await save('draft', edited, 1);
assert.deepEqual(await access(), { rows: original });
await assert.rejects(() => save('approve', edited, 1), /stale_representation/);
await save('approve', edited, 2);
assert.deepEqual(await access(), { rows: edited });
await save('unpublish', null, 3);
assert.deepEqual(await access(), { rows: null });
await db.exec("select set_config('test.event','mpts-reception-2027',false)");
assert.deepEqual(await access('mpts-reception-2027'), { rows: null });
await assert.rejects(() => access('mpts-reception-2027', true), /mpts_download_unavailable/);
await db.close();

const source = await fs.readFile('src/lib/sponsor-reports/gender-representation.ts','utf8');
const js = ts.transpileModule(source, { compilerOptions: { module:ts.ModuleKind.ESNext } }).outputText;
const {representationCsv} = await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const csv = representationCsv('OFF AIR', original);
assert.match(csv, /"Panellists and moderators combined","Female","5","39"/);
assert.match(csv, /"Panellists and moderators combined","Male","8","61"/);
assert.match(representationCsv('OFF AIR',[{...original[0],label:'=1+1'}]), /"'=1\+1"/);
console.log('PASS private draft, owner approval, permission isolation, original percentages, additional categories and CSV safety');
