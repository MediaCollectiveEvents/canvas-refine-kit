import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { randomUUID } from "node:crypto";

const { PGlite } = await import(process.env.PGLITE_MODULE ?? "@electric-sql/pglite");
const migration = await readFile("supabase/migrations/202612080062_communications_consent.sql", "utf8");
const copy = await readFile("supabase/functions/_shared/communications-consent.ts", "utf8");
const version = "communications-email-v1";

test("auditable consent, account isolation, withdrawals and public retries", async () => {
  assert.ok(migration.includes(copy.match(/consentWording = "([^"]+)"/)[1]));
  assert.ok(migration.includes(copy.match(/preferenceWording = "([^"]+)"/)[1]));
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema portal_private; create schema auth;
      create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql as
      $$ select nullif(current_setting('test.uid', true),'')::uuid $$;
      insert into auth.users values ('11111111-1111-4111-8111-111111111111','test@example.com',now());
    `);
    await db.exec(migration);
    const get = async (sql, args) => (await db.query(sql, args)).rows[0].value;
    const publicRequest = id => get(
      "select public.portal_record_communications_consent($1,$2,$3,$4,$5) value",
      [id, "Test@example.com", "invitation", "off-air", version]
    );
    const preferences = () => get("select public.portal_communications_preferences() value");
    const save = (choices, id = randomUUID()) => get(
      "select public.portal_communications_preferences($1,$2,$3) value",
      [id, JSON.stringify(choices), version]
    );

    await db.exec("set role anon");
    await assert.rejects(() => publicRequest(randomUUID()), /permission denied/);
    await assert.rejects(preferences, /permission denied/);
    await db.exec("reset role; set role service_role");
    const firstRequest = randomUUID();
    await publicRequest(firstRequest);
    await publicRequest(firstRequest);
    await db.exec("reset role; set role authenticated");
    await assert.rejects(preferences, /communications_sign_in_required/);
    await db.exec("select set_config('test.uid','11111111-1111-4111-8111-111111111111',false)");
    assert.deepEqual(await preferences(), {});
    assert.deepEqual(await save({ events: true, insights: true }), { events:true, insights:true });
    assert.deepEqual(await save({ events: false, insights: false, commercial: false }),
      { events:false, insights:false, commercial:false });
    await assert.rejects(() => db.exec("select * from portal_private.communication_consent_events"), /permission denied/);
    await db.exec("reset role; set role service_role");
    await publicRequest(randomUUID());
    await db.exec("reset role; set role authenticated");
    assert.deepEqual(await preferences(), { events:false, insights:false, commercial:false });
    assert.deepEqual(await save({ events: true }), { events:true, insights:false, commercial:false });
    await db.exec("reset role; update auth.users set email = 'different@example.com'; set role authenticated");
    assert.deepEqual(await preferences(), {});
    await db.exec("reset role");
    assert.equal(await get("select count(*)::int value from portal_private.communication_consent_events"), 12);
    assert.equal(await get("select count(*)::int value from portal_private.communication_consent_events where status='withdrawn'"), 3);
  } finally {
    await db.close();
  }
});
