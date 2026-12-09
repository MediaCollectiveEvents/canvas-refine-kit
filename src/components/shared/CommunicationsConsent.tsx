import { useId } from "react";
import { consentWording, communicationPurposes, purposeKeys, type ConsentSelection } from "../../../supabase/functions/_shared/communications-consent";

export default function CommunicationsConsent({ checked, onChange, className = "" }: {
  checked: ConsentSelection;
  onChange: (checked: ConsentSelection) => void;
  className?: string;
}) {
  const description = useId();
  return (
    <fieldset className={`space-y-2 ${className}`}>
      <legend className="font-semibold">Stay connected</legend>
      <p>Keep up to date with The Media Collective and the wider media industry.</p>
      <label className="flex items-start gap-3">
        <input type="checkbox" checked={checked.length === purposeKeys.length} onChange={event => onChange(event.target.checked ? [...purposeKeys] : [])}
          aria-describedby={description} className="mt-1 size-5 shrink-0 accent-primary" />
        <span>All communications</span>
      </label>
      <details className="pl-8">
        <summary className="cursor-pointer">Choose individual topics</summary>
        <div className="mt-2 space-y-2">
          {purposeKeys.map(key => <label key={key} className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 size-5 shrink-0 accent-primary" aria-describedby={description}
              checked={checked.includes(key)}
              onChange={event => onChange(event.target.checked ? [...checked, key] : checked.filter(item => item !== key))} />
            {communicationPurposes[key]}
          </label>)}
        </div>
      </details>
      <div id={description}>
        <p>{consentWording}</p><p>
        You can unsubscribe at any time. For more information about how we use your personal data, please see our{" "}
        <a href="/privacy-policy" className="underline underline-offset-4">Privacy Policy</a>.
      </p></div>
    </fieldset>
  );
}
