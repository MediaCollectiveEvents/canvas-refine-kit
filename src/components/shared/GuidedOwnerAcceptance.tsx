import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {
  developmentPrompt, ownerProgress, ownerSteps, type OwnerAnswer, type OwnerStep,
} from '@/lib/control-centre/owner-acceptance';
import type {Register, Task} from '@/lib/control-centre/types';

type Props = {
  onApprove: () => void;
  accepted: boolean;
  next?: Task;
  onNext: (id:string) => void;
  quality: Register['quality']; editable: boolean; busy: boolean;
  onNavigate: (destination: OwnerStep['destination']) => void;
  onSave: (step: OwnerStep, answer: OwnerAnswer, notes: string) => Promise<boolean>;
};

export default function GuidedOwnerAcceptance({quality, editable, busy, onNavigate, onSave, onApprove, accepted, next, onNext}: Props) {
  const {step, index, answer} = ownerProgress(quality);
  const [choice, setChoice] = useState<Exclude<OwnerAnswer,'yes'> | null>(null);
  const [notes, setNotes] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [retry, setRetry] = useState(false);
  const blocked = Boolean(answer && answer.answer !== 'yes' && !retry);
  const progress = step ? index + 1 : ownerSteps.length;

  async function save(value: OwnerAnswer, details = '') {
    if (step && await onSave(step, value, details)) {
      setChoice(null);
      setNotes('');
      setRetry(false);
      setCopyStatus('');
    }
  }

  return <section aria-labelledby="owner-acceptance-title" className="mx-auto max-w-3xl space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="owner-acceptance-title" className="font-display text-3xl">Control Centre</h2>
      <Button type="button" variant="ghost" onClick={() => onNavigate('manage')}>Management tools</Button>
    </div>
    <section className="space-y-5 rounded-xl border border-primary/40 p-5 sm:p-7" aria-live="polite">
      <div className="space-y-2">
        <label htmlFor="owner-check-progress" className="text-sm text-muted-foreground">
          {step ? `Owner acceptance · Step ${progress} of ${ownerSteps.length}` : `Owner acceptance · ${ownerSteps.length} of ${ownerSteps.length} complete`}
        </label>
        <progress id="owner-check-progress" className="block h-2 w-full accent-primary" value={progress} max={ownerSteps.length} />
      </div>
      {!step ? <>
        <h3 className="font-display text-2xl">{accepted ? 'MC-001 accepted' : 'Approve MC-001'}</h3>
        {accepted ? next ? <>
          <p><strong>Next action · {next.id}</strong> {next.title}</p>
          <p>{next.next_action || 'Open the task to review the next action.'}</p>
          <Button type="button" onClick={() => onNext(next.id)}>Open next task · {next.id}</Button>
        </> : <><p>No task is ready to start. Open the register to see what is outstanding.</p>
          <Button type="button" onClick={() => onNavigate('manage')}>Review outstanding work</Button></>
          : <><p>All four checks passed. Approve MC-001 to record your acceptance and see the next action.</p>
          <Button type="button" disabled={!editable || busy} onClick={onApprove}>Approve MC-001</Button></>}
      </> : <>
        <h3 className="font-display text-2xl">{step.title}</h3>
        {blocked ? <>
          <p><strong>{answer?.answer === 'no' ? 'This check did not pass.' : 'This check could not be completed.'}</strong> {answer?.notes}</p>
          <p>{answer?.answer === 'no'
            ? 'If the issue needs a website change, use the development prompt below. Once it is fixed, repeat this check.'
            : 'Resolve the access or information problem above, then repeat this check. If it needs a website change, use the development prompt below.'}</p>
          <Button type="button" disabled={!editable} onClick={() => {setRetry(true); setCopyStatus('');}}>Repeat this check</Button>
          <details><summary>Development prompt</summary>
            <p className="my-2">Open a Codex chat in the Media Collective website repository. Use the default coding model with medium reasoning. Paste this prompt, then return here after the fix and repeat the check.</p>
            <p className="rounded border p-3">{developmentPrompt(step)}</p>
            <Button type="button" variant="outline" onClick={async () => {
              try { await navigator.clipboard.writeText(developmentPrompt(step)); setCopyStatus('Prompt copied.'); }
              catch { setCopyStatus('Select the prompt text and copy it manually.'); }
            }}>Copy development prompt</Button>
            {copyStatus && <p role="status">{copyStatus}</p>}
          </details>
        </> : <>
          <ol className="list-decimal space-y-2 pl-5">{step.instructions.map(line => <li key={line}>{line}</li>)}</ol>
          {step.destination !== 'guide' && <Button type="button" variant="outline" onClick={() => onNavigate(step.destination)}>{step.action}</Button>}
          <p><strong>Expected result</strong> {step.expected}</p>
          <fieldset className="space-y-3" disabled={!editable || busy}>
            <legend className="font-semibold">{step.question}</legend>
            {!choice ? <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => void save('yes')}>Yes</Button>
              <Button type="button" variant="outline" onClick={() => setChoice('no')}>No</Button>
              <Button type="button" variant="outline" onClick={() => setChoice('unable')}>Unable to complete</Button>
            </div> : <form className="space-y-3" onSubmit={event => {
              event.preventDefault();
              if (notes.trim()) void save(choice, notes.trim());
            }}>
              <label className="block">{choice === 'no' ? 'What happened instead?' : 'What prevented you from finishing?'}
                <textarea className="mt-1 block w-full rounded border bg-background p-2" required maxLength={500}
                  value={notes} onChange={event => setNotes(event.target.value)} /></label>
              <div className="flex gap-2"><Button type="submit" disabled={!notes.trim()}>Save answer</Button>
                <Button type="button" variant="ghost" onClick={() => {setChoice(null); setNotes('');}}>Back to answers</Button></div>
            </form>}
          </fieldset>
          {!editable && <p>This shadow preview is read-only. Answers cannot be saved here.</p>}
        </>}
      </>}
    </section>
  </section>;
}
