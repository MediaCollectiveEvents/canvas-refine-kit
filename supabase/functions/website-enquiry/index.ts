const projectUrl = Deno.env.get("SUPABASE_URL");
const siteOrigin = projectUrl === "https://ioynilkvrfujnmudaped.supabase.co"
  ? "https://staging.mediacollective.events"
  : projectUrl === "https://qtmbioguefmtwtngbava.supabase.co"
    ? "https://www.mediacollective.events"
    : undefined;
const responseHeaders = {
  "Access-Control-Allow-Origin": siteOrigin ?? "null",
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

function receipt(success: boolean, outcomeUnknown = false) {
  return Response.json({ success, outcomeUnknown }, { headers: responseHeaders });
}

async function rpc(name: string, args: Record<string, unknown>, key: string) {
  const response = await fetch(projectUrl + "/rest/v1/rpc/" + name, {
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
  if (!serviceKey || Deno.env.get("HUBSPOT_EVENT_UPDATES_ENABLED") !== "true") return receipt(false);

  const result = await rpc("portal_begin_event_update_consent", {
    p_request_id: requestId, p_email: email, p_version: consentVersion,
  }, serviceKey);
  if (result !== "started") return result === "accepted" ? receipt(true) : receipt(false, true);

  let status: number | null = null;
  try {
    const provider = await fetch("https://api.hsforms.com/submissions/v3/integration/submit/139602049/8c503e92-d086-4931-bacb-ab3ccde5dbfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        fields: [{ objectTypeId: "0-1", name: "email", value: email }],
        legalConsentOptions: { consent: {
          consentToProcess: true,
          text: consentText,
          communications: [{ value: true, subscriptionTypeId: 183441347, text: consentText }],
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

function singleLine(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max &&
    value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

Deno.serve(async (request) => {
  if (!siteOrigin || request.headers.get("origin") !== siteOrigin) return new Response(null, { status: 403 });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: responseHeaders });
  if (request.method !== "POST") return receipt(false);

  let data;
  try {
    const body = await request.text();
    if (body.length > 20000) return receipt(false);
    data = JSON.parse(body);
  } catch {
    return receipt(false);
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) return receipt(false);
  const updates = data.formType === "event-updates";
  const about = siteOrigin === "https://www.mediacollective.events" && data.formType === "about-enquiry";
  const contact = siteOrigin === "https://www.mediacollective.events" && data.formType === "contact";
  const usesEnquiryNotice = siteOrigin === "https://www.mediacollective.events" &&
    data.formType === undefined && data.privacyNoticeVersion === enquiryNoticeVersion;
  if (data.privacyNoticeVersion !== undefined && !usesEnquiryNotice) return receipt(false);
  const token = data["g-recaptcha-response"];
  if (!singleLine(token, 4096) || !singleLine(data.emailAddress, 255) || !emailPattern.test(data.emailAddress.trim()) ||
    !singleLine(data.fullName, 100)) return receipt(false);

  if (contact) {
    if (typeof data.message !== "string" || data.message.length > 5000 || !data.message.trim() ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(data.message)) return receipt(false);
  } else {
    if (!singleLine(data.companyName, 100) || !singleLine(data.event, 1000) ||
      !singleLine(data.howEngage, 500) || (!usesEnquiryNotice && data.consent !== "Y")) return receipt(false);
    const choices = data.howEngage.split(", ");
    if (updates) {
      if (data.consentVersion !== consentVersion || typeof data.requestId !== "string" ||
        !requestIdPattern.test(data.requestId) || data.howEngage !== "Receive new event notifications") return receipt(false);
    } else if ((about ? choices.includes("Attend") : data.formType !== undefined || !choices.includes("Attend")) ||
      choices.some((choice: string) => !engagementOptions.includes(choice)) || new Set(choices).size !== choices.length) return receipt(false);
  }

  const secret = Deno.env.get("WEBSITE_ENQUIRY_RECAPTCHA_SECRET");
  const key = Deno.env.get("WEBSITE_INVITATION_WRITE_KEY");
  const publishableKey = Deno.env.get("WEBSITE_INVITATION_PUBLISHABLE_KEY");
  const serviceKey = about || contact ? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") : undefined;
  if (!secret || ((about || contact) && !serviceKey) ||
    (!updates && !about && !contact && (!key || !publishableKey))) return receipt(false);

  try {
    const verification = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    if (!verification.ok) return receipt(false);
    const captcha = await verification.json();
    if (captcha.success !== true || captcha.hostname !== new URL(siteOrigin).hostname) return receipt(false);
  } catch {
    return receipt(false);
  }

  try {
    const email = data.emailAddress.trim().toLowerCase();
    if (updates) return await subscribe(email, data.requestId);
    if (contact && serviceKey) {
      const saved = await rpc("portal_record_contact_website_enquiry", {
        p_name: data.fullName.trim(), p_email: email, p_message: data.message.trim(),
      }, serviceKey);
      return saved === true ? receipt(true) : receipt(false, true);
    }
    if (about && serviceKey) {
      const saved = await rpc("portal_record_about_website_enquiry", {
        p_name: data.fullName.trim(), p_email: email, p_company: data.companyName.trim(),
        p_event: data.event.trim(), p_engagement: data.howEngage,
      }, serviceKey);
      return saved === true ? receipt(true) : receipt(false, true);
    }
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    const sourceRef = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    const saved = await rpc(usesEnquiryNotice ? "portal_record_website_invitation_with_notice" : "portal_record_website_invitation", {
      p_key: key, p_source_ref: sourceRef, p_name: data.fullName.trim(),
      p_company: data.companyName.trim(), p_email: email, p_event: data.event.trim(), p_engagement: data.howEngage,
      ...(usesEnquiryNotice ? { p_notice_version: enquiryNoticeVersion } : {}),
    }, publishableKey!);
    return saved === true ? receipt(true) : receipt(false, true);
  } catch {
    return receipt(false, true);
  }
});
