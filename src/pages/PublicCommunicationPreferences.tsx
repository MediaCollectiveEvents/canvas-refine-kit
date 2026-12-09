import { useEffect, useRef, useState, type FormEvent } from "react";
import ReCAPTCHA from "react-google-recaptcha";
import { initialCommunicationLink } from "@/lib/public-communications-link";
import { Button } from "@/components/ui/button";
import CommunicationPreferences from "@/components/shared/CommunicationPreferences";
import { getEnquirySiteKey } from "@/lib/enquiryVerification";
import { sendEnquiry } from "@/lib/enquiryTransport";
import { communicationPurposes, type ConsentSelection, type CommunicationPurpose } from "../../supabase/functions/_shared/communications-consent";

const endpoint = "https://ioynilkvrfujnmudaped.supabase.co/functions/v1/website-enquiry";
type Choices = Partial<Record<CommunicationPurpose, boolean>>;
type LinkResult = { preferences?: Choices; confirmation?: ConsentSelection | null; saved?: boolean; conflict?: boolean };

async function useLink(token: string, action: "read" | "confirm" | "save", choices?: Choices): Promise<LinkResult> {
  const response = await fetch(endpoint, {
    method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, credentials: "omit",
    cache: "no-store", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ formType: "communications-link-use", link: token, action, choices }),
  });
  const { result } = await response.json();
  if (!response.ok || !result) throw Error("This link is invalid, expired or already used. Request a new one.");
  if (result.conflict) throw Error("Your choices changed after this link was sent. Request a new link.");
  return result;
}

export default function PublicCommunicationPreferences() {
  const captcha = useRef<ReCAPTCHA>(null);
  const [token, setToken] = useState(initialCommunicationLink);
  const [link, setLink] = useState<LinkResult>();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const siteKey = getEnquirySiteKey(import.meta.env.DEV, import.meta.env.VITE_RECAPTCHA_SITE_KEY);

  useEffect(() => {
    if (!token) return;
    let active = true;
    useLink(token, "read").then(result => { if (active) setLink(result); }).catch(error => {
      if (active) { setMessage(error.message); setToken(""); }
    });
    return () => { active = false; };
  }, [token]);

  async function requestLink(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const proof = await captcha.current?.executeAsync();
      if (!proof) throw Error();
      await sendEnquiry({ formType: "communications-link-request", fullName: "Email preferences", emailAddress: email,
        "g-recaptcha-response": proof });
      setMessage("If this address is eligible on staging, a preference link will be sent shortly.");
      setEmail("");
    } catch { setMessage("Your request could not be completed. Try again or contact us."); }
    finally { captcha.current?.reset(); setBusy(false); }
  }

  async function confirm() {
    if (busy) return;
    setBusy(true);
    try { await useLink(token, "confirm"); setDone(true); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Confirmation failed."); }
    finally { setBusy(false); }
  }

  return <main className="mx-auto min-h-screen max-w-2xl space-y-5 px-6 py-12">
    <h1 className="font-display text-3xl">Email preferences</h1>
    {done ? <p role="status">Your email preferences have been saved.</p> : token ? !link ? <p role="status">Checking your link…</p> :
      link.confirmation ? <section className="space-y-4">
        <h2 className="font-semibold">Confirm the email choices you requested</h2>
        <ul className="list-disc pl-5">{link.confirmation.map(key => <li key={key}>{communicationPurposes[key]}</li>)}</ul>
        <Button type="button" disabled={busy} onClick={() => void confirm()}>Confirm my email choices</Button>
      </section> : <CommunicationPreferences update={async choices => {
        if (!choices) return link.preferences ?? {};
        await useLink(token, "save", choices);
        setDone(true);
        return { ...link.preferences, ...choices };
      }} /> :
      <form onSubmit={requestLink} className="space-y-4">
        <p>Request a secure link to manage your choices or withdraw permission. You do not need an Event Hub account.</p>
        <label className="block">Email address<input className="mt-1 block w-full rounded border bg-background p-3" type="email"
          required maxLength={254} autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
        {siteKey && <ReCAPTCHA ref={captcha} sitekey={siteKey} size="invisible" badge="inline" />}
        <Button disabled={busy || !siteKey}>Send my preference link</Button>
      </form>}
    <p role="status">{message}</p>
    <p>For help, email <a className="underline" href="mailto:chris@mediacollective.events">chris@mediacollective.events</a>. Read our <a className="underline" href="/privacy-policy">Privacy Policy</a>.</p>
  </main>;
}
