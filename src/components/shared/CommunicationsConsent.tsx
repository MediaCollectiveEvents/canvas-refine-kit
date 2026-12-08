import { useId } from "react";
import { consentWording } from "../../../supabase/functions/_shared/communications-consent";

export default function CommunicationsConsent({ checked, onChange, className = "" }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}) {
  const description = useId();
  return (
    <fieldset className={`space-y-2 ${className}`}>
      <legend className="font-semibold">Stay connected</legend>
      <p>Keep up to date with The Media Collective and the wider media industry.</p>
      <label className="flex items-start gap-3">
        <input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)}
          aria-describedby={description} className="mt-1 size-5 shrink-0 accent-primary" />
        <span>{consentWording}</span>
      </label>
      <p id={description}>
        You can unsubscribe at any time. For more information about how we use your personal data, please see our{" "}
        <a href="/privacy-policy" className="underline underline-offset-4">Privacy Policy</a>.
      </p>
    </fieldset>
  );
}
