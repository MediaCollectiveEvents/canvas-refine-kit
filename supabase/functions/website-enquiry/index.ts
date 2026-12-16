import { linkHash, sendCommunicationsLink } from "../_shared/communications-links.ts";
import { consentVersion as communicationsVersion, isConsentSelection, purposeKeys } from "../_shared/communications-consent.ts";

const stagingOrigin = "https://staging.mediacollective.events";
const responseHeaders = {
  "Access-Control-Allow-Origin": stagingOrigin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json",
  "Vary": "Origin",
};

const enquiryNoticeVersion = "enquiry-privacy-v1";
const consentVersion = "event-updates-v1";
const consentText = "I agree to receive emails about new Media Collective events and to the processing of my details for this purpose. I can withdraw consent at any time.";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const engagementOptions = ["Attend", "Sponsor", "Co-host", "Receive new event notifications"];
const rehearsalUrl = "https://ioynilkvrfujnmudaped.supabase.co";

function receipt(success: boolean, outcomeUnknown = false, marketingSaved?: boolean) {
  return Response.json({ success, outcomeUnknown, marketingSaved }, { headers: responseHeaders });
}

async function rpc(name: string, args: Record<string, unknown>, key: string) {
  const response = await fetch(rehearsalUrl + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: {
      "Content-Type": "application/json", apikey: key,
      ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}),
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Supabase request failed");
  return await response.json();
}

async function subscribe(email: string, requestId: string) {
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const portal = Deno.env.get("STAGING_HUBSPOT_PORTAL_ID");
  const form = Deno.env.get("STAGING_HUBSPOT_FORM_ID");
  const subscription = Number(Deno.env.get("STAGING_HUBSPOT_SUBSCRIPTION_ID"));
  if (!serviceKey || Deno.env.get("HUBSPOT_EVENT_UPDATES_ENABLED") !== "true" ||
    !portal || !/^\d+$/.test(portal) || portal === "139602049" ||
    !form || !/^[0-9a-f-]{36}$/i.test(form) ||
    !Number.isSafeInteger(subscription) || subscription < 1) return receipt(false);

  const result = await rpc("portal_begin_event_update_consent", {
    p_request_id: requestId, p_email: email, p_version: consentVersion,
  }, serviceKey);
  if (result !== "started") return result === "accepted" ? receipt(true) : receipt(false, true);

  let status: number | null = null;
  try {
    const provider = await fetch(`https://api.hsforms.com/submissions/v3/integration/submit/${portal}/${form}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        fields: [{ objectTypeId: "0-1", name: "email", value: email }],
        legalConsentOptions: { consent: {
          consentToProcess: true,
          text: consentText,
          communications: [{ value: true, subscriptionTypeId: subscription, text: consentText }],
        } },
      }),
    });
    status = provider.status;
  } catch {
    // A timeout may occur after acceptance. Keep the recorded consent for review.
  }

  const recorded = await rpc("portal_finish_event_update_consent", {
    p_request_id: requestId, p_provider_status: status,
  }, serviceKey);
  return status === 200 && recorded === true ? receipt(true) : receipt(false, true);
}

const acknowledgementCopy = {
  contact: {
    subject: "We received your enquiry",
    text: "Thank you for contacting The Media Collective. We’ve received your enquiry and will review it.",
  },
  commercial: {
    subject: "We received your partnership enquiry",
    text: "Thank you for your interest in partnering with The Media Collective. We’ve received your enquiry and will review it before following up.",
  },
  invitation: {
    subject: "We received your invitation request",
    text: "Thank you for requesting an invitation. Your request is awaiting review. If we can offer you a place, we’ll send you a separate link to register.",
  },
} as const;

async function acknowledge(kind: keyof typeof acknowledgementCopy, email: string, reference: string[]) {
  const recipient = Deno.env.get("STAGING_ENQUIRY_TEST_RECIPIENT")?.trim().toLowerCase();
  const key = Deno.env.get("STAGING_ENQUIRY_RESEND_API_KEY")?.trim();
  if (!recipient || email !== recipient || !emailPattern.test(recipient) || !key) return;

  try {
    const fingerprint = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([kind, email, ...reference])));
    const id = Array.from(new Uint8Array(fingerprint), byte => byte.toString(16).padStart(2, "0")).join("");
    const copy = acknowledgementCopy[kind];
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        "Idempotency-Key": "staging-enquiry-" + id,
      },
      body: JSON.stringify({
        from: "The Media Collective <chris@mediacollective.events>",
        to: [recipient],
        subject: "[Staging test] " + copy.subject,
        text: copy.text + "\n\nThis is a staging test message.",
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.error("Staging enquiry acknowledgement rejected", { kind, status: response.status });
  } catch {
    console.error("Staging enquiry acknowledgement delivery could not be confirmed", { kind });
  }
}

function singleLine(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max &&
    value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

Deno.serve(async (request) => {
  if (request.headers.get("origin") !== stagingOrigin) return new Response(null, { status: 403 });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: responseHeaders });
  if (request.method !== "POST" || Deno.env.get("SUPABASE_URL") !== rehearsalUrl) return receipt(false);

  let data;
  try {
    const body = await request.text();
    if (body.length > 20000) return receipt(false);
    data = JSON.parse(body);
  } catch {
    return receipt(false);
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) return receipt(false);
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (data.formType === "communications-link-use") {
    if (!serviceKey || typeof data.link !== "string" || !/^[a-f0-9]{64}$/.test(data.link) ||
      !["read", "confirm", "save"].includes(data.action)) return receipt(false);
    try {
      const result = await rpc("portal_use_communications_link", {
        p_hash: await linkHash(data.link), p_action: data.action, p_choices: data.choices ?? null,
      }, serviceKey);
      return Response.json({ result }, { headers: { ...responseHeaders, "Cache-Control": "no-store" } });
    } catch { return receipt(false); }
  }
  const planner = data.formType === "planner-download";
  if (planner) {
    // Dedicated, fail-closed rehearsal intake. Never enter the enquiry,
    // invitation, acknowledgement, newsletter or marketing paths.
    const allowed = new Set(["formType", "firstName", "lastName", "companyName", "emailAddress",
      "year", "format", "requestId", "privacyNoticeVersion", "g-recaptcha-response"]);
    if (Deno.env.get("STAGING_PLANNER_DOWNLOAD_ENABLED") !== "true" ||
      Object.keys(data).some(field => !allowed.has(field)) ||
      !singleLine(data.firstName, 100) || !singleLine(data.lastName, 100) ||
      !singleLine(data.companyName, 100) ||
      !Number.isInteger(data.year) || data.year < 2023 || data.year > 2100 ||
      !["xlsx", "ics"].includes(data.format) ||
      typeof data.requestId !== "string" || !requestIdPattern.test(data.requestId) ||
      data.privacyNoticeVersion !== "planner-download-privacy-v1") return receipt(false);
  }
  const token = data["g-recaptcha-response"];
  if (!singleLine(token, 4096) || !singleLine(data.emailAddress, 255) || !emailPattern.test(data.emailAddress.trim()) ||
    (!planner && !singleLine(data.fullName, 100))) return receipt(false);

  const contact = data.formType === "contact";
  const updates = data.formType === "event-updates";
  const newsletter = data.formType === "communications-newsletter";
  const preferences = data.formType === "communications-link-request";
  const usesEnquiryNotice = !contact && !updates && data.privacyNoticeVersion === enquiryNoticeVersion;
  if (!planner && data.privacyNoticeVersion !== undefined && !usesEnquiryNotice) return receipt(false);
  let invitation = false;
  if (contact) {
    if (typeof data.message !== "string" || !data.message.trim() || data.message.length > 5000 ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(data.message)) return receipt(false);
  } else if (!planner && !newsletter && !preferences) {
    if (!singleLine(data.companyName, 100) || !singleLine(data.event, 1000) ||
      !singleLine(data.howEngage, 500) || (!usesEnquiryNotice && data.consent !== "Y")) return receipt(false);
    const choices = data.howEngage.split(", ");
    if (updates) {
      if (data.consentVersion !== consentVersion || typeof data.requestId !== "string" ||
        !requestIdPattern.test(data.requestId) || data.howEngage !== "Receive new event notifications") return receipt(false);
    } else {
      if (data.formType !== undefined || choices.some((choice: string) => !engagementOptions.includes(choice)) ||
        new Set(choices).size !== choices.length) return receipt(false);
      invitation = choices.includes("Attend");
    }
  }

  const secret = Deno.env.get("WEBSITE_ENQUIRY_RECAPTCHA_SECRET");
  const key = Deno.env.get("WEBSITE_INVITATION_WRITE_KEY");
  const publishableKey = Deno.env.get("WEBSITE_INVITATION_PUBLISHABLE_KEY");
  if (!secret || (invitation && (!key || !publishableKey)) || (!invitation && !serviceKey)) return receipt(false);

  try {
    const verification = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    if (!verification.ok) return receipt(false);
    const captcha = await verification.json();
    if (captcha.success !== true || captcha.hostname !== new URL(stagingOrigin).hostname) return receipt(false);
  } catch {
    return receipt(false);
  }

  try {
    const email = data.emailAddress.trim().toLowerCase();
    if (planner) {
      const saved = await rpc("portal_record_staging_planner_download", {
        p_request_id: data.requestId,
        p_first_name: data.firstName.trim(), p_last_name: data.lastName.trim(),
        p_company: data.companyName.trim(), p_email: email,
        p_year: data.year, p_format: data.format, p_notice_version: data.privacyNoticeVersion,
      }, serviceKey!);
      return receipt(saved === true, saved !== true);
    }
    if (updates) return await subscribe(email, data.requestId);
    async function emailLink(requestId: string, source: string, eventId: string | null, purposes: string[] | null) {
      return sendCommunicationsLink({ email, requestId, source, eventId, purposes,
        recipient: Deno.env.get("STAGING_ENQUIRY_TEST_RECIPIENT"),
        mailKey: Deno.env.get("STAGING_ENQUIRY_RESEND_API_KEY"),
        rpc: (name, args) => rpc(name, args, serviceKey!),
      });
    }
    if (preferences) {
      try { await emailLink(crypto.randomUUID(), "account", null, null); } catch { /* Do not disclose delivery or account status. */ }
      return receipt(true);
    }
    const marketing = data.marketing;
    async function recordMarketing() {
      if (marketing === undefined) return true;
      if (marketing?.version !== communicationsVersion || typeof marketing.requestId !== "string" || !requestIdPattern.test(marketing.requestId) ||
        (marketing.eventId != null && !singleLine(marketing.eventId, 1000)) || !serviceKey) return false;
      try {
        const purposes = marketing.purposes ?? purposeKeys;
        if (!isConsentSelection(purposes) || !purposes.length) return false;
        return await emailLink(marketing.requestId,
          newsletter ? "newsletter" : contact ? "contact" : invitation ? "invitation" : "commercial",
          invitation ? marketing.eventId ?? null : null, purposes);
      } catch {
        return false;
      }
    }
    if (newsletter) {
      const saved = await recordMarketing();
      return receipt(saved, !saved, saved);
    }
    if (!invitation) {
      const saved = await rpc(usesEnquiryNotice ? "portal_record_staging_enquiry_with_notice" : "portal_record_staging_website_enquiry", {
        p_kind: contact ? "contact" : "commercial", p_name: data.fullName.trim(), p_email: email,
        p_message: contact ? data.message.trim() : null,
        p_company: contact ? null : data.companyName.trim(),
        p_event: contact ? null : data.event.trim(),
        p_engagement: contact ? null : data.howEngage,
        ...(usesEnquiryNotice ? { p_notice_version: enquiryNoticeVersion } : {}),
      }, serviceKey!);
      if (saved !== true) return receipt(false, true);
      await acknowledge(contact ? "contact" : "commercial", email, contact
        ? [data.fullName.trim(), data.message.trim()]
        : [data.fullName.trim(), data.companyName.trim(), data.event.trim(), data.howEngage]);
      return receipt(true, false, await recordMarketing());
    }
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    const sourceRef = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    const saved = await rpc(usesEnquiryNotice ? "portal_record_website_invitation_with_notice" : "portal_record_website_invitation", {
      p_key: key, p_source_ref: sourceRef, p_name: data.fullName.trim(),
      p_company: data.companyName.trim(), p_email: email, p_event: data.event.trim(), p_engagement: data.howEngage,
      ...(usesEnquiryNotice ? { p_notice_version: enquiryNoticeVersion } : {}),
    }, publishableKey!);
    if (saved !== true) return receipt(false, true);
    await acknowledge("invitation", email, [data.fullName.trim(), data.companyName.trim(), data.event.trim(), data.howEngage]);
    return receipt(true, false, await recordMarketing());
  } catch {
    return receipt(false, true);
  }
});
