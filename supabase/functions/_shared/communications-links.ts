export async function linkHash(token: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function sendCommunicationsLink({
  email, requestId, source, eventId, purposes, recipient, mailKey, rpc, deliver = fetch,
}: {
  email: string; requestId: string; source: string; eventId: string | null; purposes: string[] | null;
  recipient: string | undefined; mailKey: string | undefined;
  rpc: (name: string, body: Record<string, unknown>) => Promise<unknown>; deliver?: typeof fetch;
}) {
  // Staging only. Never send to an address outside the configured rehearsal inbox.
  if (!recipient || email !== recipient.trim().toLowerCase() || !mailKey) return false;
  const token = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
  if (await rpc("portal_issue_communications_link", {
    p_hash: await linkHash(token), p_email: email, p_request: requestId, p_source: source,
    p_event: eventId, p_purposes: purposes,
  }) !== true) return false;
  const url = `https://staging.mediacollective.events/communication-preferences#${token}`;
  const response = await deliver("https://api.resend.com/emails", {
    method: "POST", signal: AbortSignal.timeout(5000),
    headers: { Authorization: "Bearer " + mailKey, "Content-Type": "application/json",
      "Idempotency-Key": "communications-link-" + requestId },
    body: JSON.stringify({
      from: "The Media Collective <chris@mediacollective.events>", to: [email],
      subject: purposes ? "Confirm your email preferences" : "Your email preferences link",
      text: `Someone requested to ${purposes ? "confirm email choices" : "manage email choices"} for this address. Open the link to continue: ${url}\n\nThis link expires in 30 minutes. If you did not request it, ignore this message.`,
    }),
  });
  return response.ok;
}
