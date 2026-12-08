import { useState } from "react";
import { Button } from "@/components/ui/button";
import { communicationPurposes, preferenceWording, type CommunicationPurpose } from "../../../supabase/functions/_shared/communications-consent";

type Choices = Partial<Record<CommunicationPurpose, boolean>>;
const purposes = Object.keys(communicationPurposes) as CommunicationPurpose[];

export default function CommunicationPreferences({ update }: {
  update: (choices?: Choices, requestId?: string) => Promise<Choices>;
}) {
  const [current, setCurrent] = useState<Choices | null>(null);
  const [changes, setChanges] = useState<Choices>({});
  const [pending, setPending] = useState<{ choices: Choices; requestId: string }>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(choices?: Choices) {
    if (busy) return;
    const attempt = choices ? pending && pending.choices === choices ? pending
      : { choices, requestId: crypto.randomUUID() } : undefined;
    setBusy(true);
    setPending(attempt);
    setMessage("");
    try {
      setCurrent(await update(attempt?.choices, attempt?.requestId));
      setChanges({});
      setPending(undefined);
      if (attempt) setMessage("Email preferences saved.");
    } catch {
      setMessage("Email preferences could not be confirmed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="my-6 space-y-3 rounded-lg border border-white/20 p-4">
      <h2 className="font-display text-xl">Communication preferences</h2>
      <p>Choose which marketing emails you receive. Essential event and account messages are handled separately.</p>
      {current === null ? <Button type="button" disabled={busy} onClick={() => void submit()}>Load preferences</Button> : (
        <>
          <fieldset disabled={busy} className="space-y-2">
            <legend className="sr-only">Marketing email purposes</legend>
            {purposes.map(purpose => (
              <label key={purpose} className="flex items-start gap-3">
                <input type="checkbox" className="mt-1 size-5 accent-primary"
                  checked={changes[purpose] ?? current[purpose] ?? false}
                  onChange={event => { setPending(undefined); setChanges({ ...changes, [purpose]: event.target.checked }); }} />
                {communicationPurposes[purpose]}
              </label>
            ))}
          </fieldset>
          <p className="text-sm">{preferenceWording} <a href="/privacy-policy" className="underline">Privacy Policy</a>.</p>
          <div className="flex flex-wrap gap-3">
            <Button type="button" disabled={busy || !Object.keys(changes).length}
              onClick={() => void submit(changes)}>Save preferences</Button>
            <Button type="button" variant="outline" disabled={busy}
              onClick={() => void submit(pending && purposes.every(p => pending.choices[p] === false)
                ? pending.choices : { events: false, insights: false, commercial: false })}>Withdraw all marketing consent</Button>
          </div>
        </>
      )}
      <p role="status" aria-live="polite">{message}</p>
    </section>
  );
}
