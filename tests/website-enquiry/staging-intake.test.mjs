import assert from "node:assert/strict";
import test from "node:test";
import { buildSync } from "esbuild";
const project = "https://ioynilkvrfujnmudaped.supabase.co";
const origin = "https://staging.mediacollective.events";
const outputText = buildSync({ entryPoints: ["supabase/functions/website-enquiry/index.ts"], bundle: true, write: false }).outputFiles[0].text;
const registration = { fullName: "QA", emailAddress: "QA@example.com", companyName: "QA", event: "MPTS", consent: "Y" };
const contact = { formType: "contact", fullName: "QA", emailAddress: "QA@example.com", message: "Test enquiry" };

function mount({ hostname = new URL(origin).hostname, verified = true, mail = false, save = true, mailStatus = 200, marketingSave = true, plannerEnabled = false } = {}) {
  const calls = [];
  let handler;
  const env = {
    SUPABASE_URL: project, SUPABASE_SERVICE_ROLE_KEY: "fixture", WEBSITE_ENQUIRY_RECAPTCHA_SECRET: "fixture",
    WEBSITE_INVITATION_WRITE_KEY: "fixture", WEBSITE_INVITATION_PUBLISHABLE_KEY: "fixture",
    ...(mail ? { STAGING_ENQUIRY_TEST_RECIPIENT: "qa@example.com", STAGING_ENQUIRY_RESEND_API_KEY: "fixture" } : {}),
    HUBSPOT_EVENT_UPDATES_ENABLED: "true", STAGING_HUBSPOT_PORTAL_ID: "139602049",
    STAGING_PLANNER_DOWNLOAD_ENABLED: plannerEnabled ? "true" : "false",
  };
  const deno = { env: { get: name => env[name] }, serve: callback => { handler = callback; } };
  async function fakeFetch(url, options) {
    calls.push({ url, options });
    if (url === "https://www.google.com/recaptcha/api/siteverify") return Response.json({ success: verified, hostname });
    if (url.endsWith("/portal_issue_communications_link")) return Response.json(marketingSave);
    if (url.startsWith(project + "/rest/v1/rpc/")) return Response.json(save);
    if (url === "https://api.resend.com/emails") return Response.json({}, { status: mailStatus });
    throw new Error("Unexpected outbound request");
  }
  new Function("Deno", "fetch", outputText)(deno, fakeFetch);
  const submit = (fields, requestOrigin = origin) => handler(new Request(project + "/functions/v1/website-enquiry", {
    method: "POST", headers: { Origin: requestOrigin },
    body: JSON.stringify({ "g-recaptcha-response": "fixture", ...fields }),
  }));
  return { calls, submit };
}

test("verified contact and commercial enquiries only write to isolated intake", async () => {
  for (const [payload, kind] of [[contact, "contact"], [{ ...registration, howEngage: "Sponsor, Co-host" }, "commercial"]]) {
    const { submit, calls } = mount();
    assert.equal((await (await submit(payload)).json()).success, true);
    assert.equal(calls.length, 2);
    assert.equal(calls[1].url, project + "/rest/v1/rpc/portal_record_staging_website_enquiry");
    assert.equal(JSON.parse(calls[1].options.body).p_kind, kind);
  }
});

test("attendance continues through the invitation workflow", async () => {
  const { submit, calls } = mount();
  assert.equal((await (await submit({ ...registration, howEngage: "Attend" })).json()).success, true);
  assert.equal(calls[1].url, project + "/rest/v1/rpc/portal_record_website_invitation");
});

test("invalid verification and production origin cannot write enquiries", async () => {
  for (const options of [{ verified: false }, { hostname: "www.mediacollective.events" }]) {
    const { submit, calls } = mount(options);
    assert.equal((await (await submit(contact)).json()).success, false);
    assert.equal(calls.length, 1);
  }
  const { submit, calls } = mount();
  assert.equal((await submit(contact, "https://www.mediacollective.events")).status, 403);
  assert.equal(calls.length, 0);
});

test("staging subscriptions cannot fall back to the production CRM", async () => {
  const { submit, calls } = mount();
  const response = await submit({ ...registration, formType: "event-updates",
    requestId: crypto.randomUUID(), consentVersion: "event-updates-v1", howEngage: "Receive new event notifications" });
  assert.equal((await response.json()).success, false);
  assert.equal(calls.length, 1);
});

test("acknowledgements follow accepted intake and only go to the configured test inbox", async () => {
  for (const [payload, subject] of [
    [contact, "enquiry"],
    [{ ...registration, howEngage: "Sponsor" }, "partnership enquiry"],
    [{ ...registration, howEngage: "Attend" }, "invitation request"],
  ]) {
    const { submit, calls } = mount({ mail: true });
    assert.equal((await (await submit(payload)).json()).success, true);
    assert.equal(calls.length, 3);
    assert.match(calls[1].url, /\/rpc\//);
    assert.equal(calls[2].url, "https://api.resend.com/emails");
    const message = JSON.parse(calls[2].options.body);
    assert.deepEqual(message.to, ["qa@example.com"]);
    assert.equal(message.subject, "[Staging test] We received your " + subject);
    if (subject === "invitation request") assert.match(message.text, /awaiting review/);
    await submit({ ...payload, "g-recaptcha-response": "retry-token" });
    assert.equal(calls[2].options.headers["Idempotency-Key"], calls[5].options.headers["Idempotency-Key"]);
  }
  const { submit, calls } = mount({ mail: true });
  await submit({ ...contact, emailAddress: "other@example.com" });
  assert.equal(calls.length, 2);
});

test("rejected persistence never emails and provider failure preserves a saved receipt", async () => {
  const rejected = mount({ mail: true, save: false });
  assert.equal((await (await rejected.submit(contact)).json()).success, false);
  assert.equal(rejected.calls.length, 2);
  const unavailable = mount({ mail: true, mailStatus: 503 });
  assert.equal((await (await unavailable.submit(contact)).json()).success, true);
  assert.equal(unavailable.calls.length, 3);
});

test("versioned invitation and partnership notices are recorded without marketing consent", async () => {
  const { consent, ...details } = registration;
  for (const [howEngage, rpc] of [
    ["Attend", "portal_record_website_invitation_with_notice"],
    ["Sponsor", "portal_record_staging_enquiry_with_notice"],
  ]) {
    const { submit, calls } = mount();
    const response = await submit({ ...details, howEngage, privacyNoticeVersion: "enquiry-privacy-v1" });
    assert.equal((await response.json()).success, true);
    assert.equal(calls.length, 2);
    assert.equal(calls[1].url, project + "/rest/v1/rpc/" + rpc);
    assert.equal(JSON.parse(calls[1].options.body).p_notice_version, "enquiry-privacy-v1");
  }
});

test("an unknown notice or a notice in place of email opt-in cannot create a submission", async () => {
  const { consent, ...details } = registration;
  for (const payload of [
    { ...details, howEngage: "Sponsor", privacyNoticeVersion: "unknown-notice" },
    { ...details, howEngage: "Receive new event notifications", formType: "event-updates",
      privacyNoticeVersion: "enquiry-privacy-v1", consentVersion: "event-updates-v1", requestId: crypto.randomUUID() },
  ]) {
    const { submit, calls } = mount();
    assert.equal((await (await submit(payload)).json()).success, false);
    assert.equal(calls.length, 0);
  }
});


test("staging captures an explicit email choice without sending it to HubSpot", async () => {
  const { submit, calls } = mount({ mail: true });
  const marketing = { version: "communications-email-v1", purposes: ["events"], requestId: "11111111-1111-4111-8111-111111111111" };
  assert.equal((await (await submit({ ...contact, marketing })).json()).marketingSaved, true);
  const saved = calls.find(call => call.url.endsWith("portal_issue_communications_link"));
  assert.equal(JSON.parse(saved.options.body).p_email, "qa@example.com");
  assert.equal(JSON.parse(saved.options.body).p_source, "contact");
  assert.deepEqual(JSON.parse(saved.options.body).p_purposes, ["events"]);
  const verification = calls.map(call => JSON.parse(call.options.body instanceof URLSearchParams ? "{}" : call.options.body ?? "{}"))
    .find(body => body.subject === "Confirm your email preferences");
  const token = verification.text.match(/#([a-f0-9]{64})/)[1];
  assert.notEqual(JSON.parse(saved.options.body).p_hash, token);
  assert.ok(!calls.some(call => call.url.includes("hubapi") || call.url.includes("hsforms")));
});

test("an unavailable marketing store does not reject an accepted enquiry", async () => {
  const { submit } = mount({ marketingSave: false });
  const marketing = { version: "communications-email-v1", requestId: "11111111-1111-4111-8111-111111111111" };
  assert.deepEqual(await (await submit({ ...contact, marketing })).json(),
    { success: true, outcomeUnknown: false, marketingSaved: false });
});

test("an unticked staging newsletter choice creates no consent event or subscription", async () => {
  const { submit, calls } = mount();
  const payload = { ...registration, formType: "communications-newsletter", privacyNoticeVersion: "enquiry-privacy-v1" };
  assert.equal((await (await submit(payload)).json()).success, true);
  assert.equal(calls.length, 1);
});

const plannerDownload = {
  formType: "planner-download", firstName: "QA", lastName: "Tester", companyName: "Fixture",
  emailAddress: "QA@example.com", year: 2027, format: "xlsx",
  requestId: "11111111-1111-4111-8111-111111111111",
  privacyNoticeVersion: "planner-download-privacy-v1",
};

test("planner download intake is disabled by default", async () => {
  const {submit, calls} = mount();
  assert.equal((await (await submit(plannerDownload)).json()).success, false);
  assert.equal(calls.length, 0);
});
test("verified planner registration writes only to dedicated rehearsal RPC, without consent, invitation or email side effects", async () => {
  for (const format of ["xlsx", "ics"]) {
    const {submit, calls} = mount({plannerEnabled: true, mail: true});
    assert.equal((await (await submit({...plannerDownload, format})).json()).success, true);
    assert.equal(calls.length, 2);
    assert.equal(calls[1].url, project + "/rest/v1/rpc/portal_record_staging_planner_download");
    assert.deepEqual(JSON.parse(calls[1].options.body), {
      p_request_id: plannerDownload.requestId, p_first_name: "QA", p_last_name: "Tester",
      p_company: "Fixture", p_email: "qa@example.com", p_year: 2027,
      p_format: format, p_notice_version: "planner-download-privacy-v1",
    });
  }
});
test("planner intake rejects invalid details and any marketing or enquiry fields before verification", async () => {
  for (const change of [{firstName: ""}, {lastName: ""}, {companyName: ""}, {emailAddress: "not email"},
    {year: 2027.5}, {format: "pdf"}, {requestId: "bad"}, {privacyNoticeVersion: "enquiry-privacy-v1"},
    {marketing: {purposes: ["events"]}}, {consent: "Y"}, {howEngage: "Attend"}]) {
    const {submit, calls} = mount({plannerEnabled: true});
    assert.equal((await (await submit({...plannerDownload,...change})).json()).success, false);
    assert.equal(calls.length, 0);
  }
});
test("planner intake cannot acknowledge unverified or unsaved requests", async () => {
  for (const options of [{verified: false}, {hostname: "www.mediacollective.events"}, {save: false}]) {
    const {submit, calls} = mount({plannerEnabled: true, ...options});
    assert.equal((await (await submit(plannerDownload)).json()).success, false);
    assert.ok(calls.length <= 2);
  }
  const {submit, calls} = mount({plannerEnabled: true});
  assert.equal((await submit(plannerDownload, "https://www.mediacollective.events")).status, 403);
  assert.equal(calls.length, 0);
});
