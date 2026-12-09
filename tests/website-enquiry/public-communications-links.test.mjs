import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createHash, randomUUID } from "node:crypto";
import { prepareEventbriteEvidence } from "../../scripts/prepare-eventbrite-communications-evidence.mjs";
const { PGlite } = await import(process.env.PGLITE_MODULE ?? "@electric-sql/pglite");

test("identity link is single use; stale grants cannot override withdrawals; Eventbrite uses original dates", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema portal_private; create schema auth;
      create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql as $$select null::uuid$$;`);
    for (const file of ["202612080062_communications_consent.sql","202612090063_public_communications_links.sql"]) {
      await db.exec(await readFile("supabase/migrations/"+file,"utf8"));
    }
    const get = async (query, args) => (await db.query(query,args)).rows[0].value;
    const address = "qa@example.invalid";
    const hash = () => createHash("sha256").update(randomUUID()).digest("hex");
    const issue = (key, purposes) => get("select public.portal_issue_communications_link($1,$2,$3,$4,null,$5) value",
      [key,address,randomUUID(),purposes ? "newsletter" : "account",purposes]);
    const use = (key, action, choices = null) => get("select public.portal_use_communications_link($1,$2,$3) value",
      [key,action,choices === null ? null : JSON.stringify(choices)]);
    const age = () => db.exec("update portal_private.communication_links set created_at=created_at-interval '2 minutes'");
    const first = hash(), stale = hash(), preferences = hash();
    await db.exec("set role anon");
    await assert.rejects(() => use(first,"read"),/permission denied/);
    await db.exec("reset role");
    assert.equal(await issue(first,["events"]),true);
    assert.equal(await issue(hash(),["insights"]),false);
    assert.deepEqual(await use(first,"read"),{preferences:{},confirmation:["events"]});
    assert.deepEqual(await use(first,"confirm"),{saved:true});
    assert.equal(await use(first,"confirm"),null);
    await age();
    assert.equal(await issue(stale,["events"]),true);
    await age();
    assert.equal(await issue(preferences,null),true);
    assert.deepEqual(await use(preferences,"save",{events:false}),{saved:true});
    assert.deepEqual(await use(stale,"confirm"),{conflict:true});

    const row = {eventId:"123",eventName:"OFF AIR",attendeeId:"456",questionId:"q1",wording:"I want event emails",
      response:"Yes",answeredByAttendee:true,email:address,respondentEmail:address,
      registeredAt:"2026-01-01T00:00:00Z",respondedAt:"2026-01-01T00:01:00Z"};
    const mapping = [{eventId:"123",questionId:"q1",wording:row.wording,affirmativeResponse:"Yes",purposes:["events"],version:"verified-v1"}];
    const proposal=prepareEventbriteEvidence([row,{...row,attendeeId:"789",bookerProvidedAnswer:true},{...row,response:"No"}],mapping);
    assert.equal(proposal.operations.length,1);
    assert.deepEqual(proposal.holds,{attendee_identity_not_evidenced:1,response_or_wording_not_approved:1});
    const operation=proposal.operations[0];
    const importQuery="select public.portal_import_eventbrite_communications_evidence("+Object.keys(operation).map((_,i)=>`$${i+1}`).join(",")+") value";
    assert.equal(await get(importQuery,Object.values(operation)),true);
    assert.equal(await get(importQuery,Object.values(operation)),false);
    const review = hash();
    await age();
    assert.equal(await issue(review,null),true);
    assert.deepEqual(await use(review,"read"),{preferences:{events:false},confirmation:null});
  } finally { await db.close(); }
});
