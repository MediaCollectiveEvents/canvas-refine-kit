import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { describeResource, encodeEvidence, qualitySummary, resourceKind, results, safeResourceUrl } from '@/lib/control-centre/presentation';
import { Button } from '@/components/ui/button';
import {getWorkQueue} from '@/lib/control-centre/work-queue';
import ControlCentreHome from './ControlCentreHome';
import GuidedOwnerAcceptance from './GuidedOwnerAcceptance';
import {acceptanceTask, encodeOwnerAnswer, type OwnerAnswer, type OwnerStep} from '@/lib/control-centre/owner-acceptance';
import { taskStatuses, type Register, type Task, type TaskStatus } from '@/lib/control-centre/types';
import type { FrankfurtOwnerClient } from '@/lib/sponsor-reports/supabase-connection';

export default function ControlCentre({client}: {client: FrankfurtOwnerClient}) {
  const [params, setParams] = useSearchParams();
  const dedicated = params.get('task')?.trim() ?? '';
  const managing = params.get('view') === 'manage';
  const trigger = useRef<HTMLElement | null>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const registerHeading = useRef<HTMLHeadingElement>(null);
  const scrollPosition = useRef(0);
  const [recentIds, setRecentIds] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(sessionStorage.getItem('control-centre-recent') ?? '[]');
      return Array.isArray(saved) ? saved.filter(id => typeof id === 'string' && /^MC-\d+$/.test(id)).slice(0, 5) : [];
    } catch { return []; }
  });
  const [registerOpen, setRegisterOpen] = useState(false);
  const [register, setRegister] = useState<Register>();
  const [selected, select] = useState('');
  const [query, setQuery] = useState('');
  const [status, filterStatus] = useState('');
  const [stream, filterStream] = useState('');
  const [resource, setResource] = useState('');
  const [resourceName, setResourceName] = useState('');
  const [resourceType, setResourceType] = useState('');
  const [qualityDirty, setQualityDirty] = useState(false);
  const dirty = Boolean(resource.trim() || resourceName.trim() || resourceType || qualityDirty);
  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = ''; }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let current = true;
    client.controlCentreList().then(data => { if (current) setRegister(data); })
      .catch(() => { if (current) setMessage('The private task register is unavailable.'); });
    return () => { current = false; };
  }, [client]);

  async function save(action: 'status' | 'related_resource', task: Task, value: string) {
    setBusy(true);
    setMessage('');
    try {
      const updated = await client.controlCentreUpdate(action, task.id, value);
      setRegister(previous => previous && {
        ...previous, tasks: previous.tasks.map(row => row.id === task.id ? updated : row),
      });
      if (action === 'related_resource') { setResource(''); setResourceName(''); setResourceType(''); }
      setMessage('Task saved.');
    } catch {
      setMessage('The task could not be saved. Check the sign-in and preview status.');
    } finally {
      setBusy(false);
    }
  }

  const viewedId = dedicated || selected;
  const viewed = Boolean(register?.tasks.some(task => task.id === viewedId));
  useEffect(() => {
    if (!viewed) return;
    setRecentIds(previous => [viewedId, ...previous.filter(id => id !== viewedId)].slice(0, 5));
  }, [viewed, viewedId]);
  useEffect(() => {
    try { sessionStorage.setItem('control-centre-recent', JSON.stringify(recentIds)); } catch { /* Optional history. */ }
  }, [recentIds]);

  if (!register) return <p role="status">{message || 'Loading Control Centre…'}</p>;
  const {tasks, mode, metadata, features, quality} = register;
  const editable = mode === 'private_preview';
  const byId = new Map(tasks.map(task => [task.id, task]));
  const blockers = (task: Task) => task.dependencies.filter(id => byId.get(id)?.status !== 'completed');
  const filtered = tasks.filter(task =>
    (!status || task.status === status) && (!stream || task.workstream === stream)
    && `${task.id} ${task.title}`.toLowerCase().includes(query.trim().toLowerCase()));
  const task = byId.get(dedicated || selected);
  const groups = [
    ['Needs attention', filtered.filter(row => row.status === 'blocked' || (row.status !== 'completed' && blockers(row).length))],
    ['In progress', filtered.filter(row => row.status === 'in_progress' && !blockers(row).length)],
    ['Planned', filtered.filter(row => row.status === 'planned' && !blockers(row).length)],
    ['Completed', filtered.filter(row => row.status === 'completed')],
  ] as const;
  function canLeave() {
    return !busy && (!dirty || window.confirm('Leave this task and discard your unsaved changes?'));
  }

  function resetTaskDraft() {
    setResource('');
    setResourceName('');
    setResourceType('');
    setQualityDirty(false);
    setMessage('');
  }

  function changePage(id?: string) {
    setParams(previous => {
      const updated = new URLSearchParams(previous);
      updated.set('section', 'control-centre');
      if (id) updated.set('task', id); else updated.delete('task');
      return updated;
    });
  }

  function open(id: string) {
    if (id === task?.id || !canLeave()) return;
    resetTaskDraft();
    if (dedicated) {
      changePage(id);
      requestAnimationFrame(() => detailHeading.current?.focus());
    } else {
      if (!selected) trigger.current = document.activeElement as HTMLElement;
      select(id);
      if (selected) requestAnimationFrame(() => detailHeading.current?.focus());
    }
  }

  function close() {
    if (!canLeave()) return;
    resetTaskDraft();
    select('');
    if (dedicated) {
      changePage();
      requestAnimationFrame(() => {
        registerHeading.current?.focus({preventScroll: true});
        window.scrollTo(0, scrollPosition.current);
      });
    }
  }

  function openTaskPage() {
    if (!task || !canLeave()) return;
    scrollPosition.current = window.scrollY;
    resetTaskDraft();
    select('');
    changePage(task.id);
    requestAnimationFrame(() => detailHeading.current?.focus());
  }

  const summary = task ? qualitySummary(task, quality) : null;
  const taskBody = task && summary && <div className="space-y-5">
    <section className="rounded-lg border border-primary/40 p-4">
      <h3 className="font-semibold">Next recommended action</h3>
      <p className="mt-1">{task.next_action || 'No next action recorded.'}</p>
    </section>
    <p>{task.objective ?? task.title}</p>
    {editable && <label>Task status <select className="m-1 rounded border bg-background px-2 py-1" value={task.status}
      disabled={busy} onChange={event => void save('status', task, event.target.value)}>
      {Object.entries(taskStatuses).map(([id,label]) => <option key={id} value={id}>{label}</option>)}
    </select></label>}
    {message && <p role="status">{message}</p>}
    <section>
      <h3 className="font-semibold">Related resources</h3>
      <ul className="mt-2 space-y-2">
        {task.resources.map((item,index) => {
          const link = describeResource(item);
          return <li key={index}>{link.href ? <a className="underline" href={link.href} target="_blank"
              rel="noopener noreferrer">{link.label}<span className="sr-only"> (opens in a new tab)</span></a> : link.label}
            <span className="ml-2 text-sm text-muted-foreground">{link.kind}</span></li>;
        })}
        {task.dependencies.map(id => <li key={id}>
          <button type="button" className="text-left underline" onClick={() => open(id)}>{id} · {byId.get(id)?.title ?? 'Task'}</button>
          <span className="ml-2 text-sm text-muted-foreground">{blockers(task).includes(id) ? 'Required · outstanding' : 'Required · completed'}</span>
        </li>)}
        {tasks.filter(row => row.dependencies.includes(task.id)).map(row => <li key={row.id}>
          <button type="button" className="text-left underline" onClick={() => open(row.id)}>{row.id} · {row.title}</button>
          <span className="ml-2 text-sm text-muted-foreground">Depends on this task</span>
        </li>)}
      </ul>
      {editable && <details className="mt-3"><summary>Add a related link</summary>
        <form className="mt-3 grid gap-3" onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          const href = safeResourceUrl(resource);
          if (!href) { setMessage('Enter a valid HTTPS link.'); return; }
          const suggested = describeResource(href);
          void save('related_resource', task, JSON.stringify({
            url: href, label: resourceName.trim() || suggested.label, kind: resourceType || suggested.kind,
          }));
        }}>
          <label>Link <input className="block w-full rounded border bg-background p-2" type="url"
            value={resource} onChange={event => setResource(event.target.value)} maxLength={2048} required /></label>
          <label>Name <input className="block w-full rounded border bg-background p-2" value={resourceName}
            onChange={event => setResourceName(event.target.value)} maxLength={180}
            placeholder={safeResourceUrl(resource) ? describeResource(resource).label : 'Suggested from the link'} /></label>
          <label>Resource type <select className="ml-2 rounded border bg-background p-1" value={resourceType}
            onChange={event => setResourceType(event.target.value)}>
            <option value="">Suggested: {resourceKind(resource)}</option>
            {['Document','File','Website','Plugin','Development task','Conversation'].map(kind => <option key={kind}>{kind}</option>)}
          </select></label>
          <div><Button type="submit" disabled={busy}>Save link</Button></div>
        </form>
      </details>}
    </section>
    <section className="space-y-3">
      <h3 className="font-semibold">Testing and acceptance</h3>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">{(['fail','blocked','pending','deferred','pass'] as const).map(result =>
        <div key={result} className="rounded border p-2"><dt>{results[result]}</dt>
          <dd className="text-xl font-semibold">{summary.counts[result]}</dd></div>)}</dl>
      {summary.ordered.length === 0 && <p>No results have been recorded for this task.</p>}
      {summary.ordered.map(test => <article key={test.key} className="rounded border p-3">
        <p><strong>{results[test.result]}</strong> · {test.testCase}</p>
        <p className="text-sm text-muted-foreground">{test.details.method || 'Test method not recorded'} · {test.details.environment || 'Environment not recorded'} · {test.details.date || 'Date not recorded'}</p>
        {(test.baseline || test.details.origin) && <p className="text-sm">{test.baseline ? 'Pre-existing problem' : test.details.origin}</p>}
        <p>{test.details.outcome || 'No outcome recorded.'}</p>
        {test.details.next && <p><strong>Next step</strong> {test.details.next}</p>}
        <details className="mt-2"><summary>Technical evidence</summary>
          <dl>{Object.entries(test.technical).map(([key,value]) => <div key={key}>
            <dt className="inline font-semibold">{key} </dt><dd className="inline break-words">
              {value == null ? 'Not recorded' : typeof value === 'string' ? value : JSON.stringify(value)}</dd>
          </div>)}</dl>
        </details>
      </article>)}
      {editable && <details><summary>Record a test result</summary>
        <form key={task.id} className="mt-3 grid gap-3" onChange={event => {
          const data = new FormData(event.currentTarget);
          setQualityDirty(['test_case','outcome','date','environment','next','version','method','origin'].some(key =>
            String(data.get(key) ?? '').trim() !== '') || data.get('result') !== 'pass');
        }} onSubmit={async event => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          const field = (key: string) => String(data.get(key) ?? '').trim();
          setBusy(true);
          setMessage('');
          try {
            const entry = await client.controlCentreRecordQuality(task.id, {
              test_case: field('test_case'), result: field('result'), version: field('version'),
              evidence: encodeEvidence({outcome: field('outcome'), date: field('date'),
                environment: field('environment'), method: field('method'), origin: field('origin'), next: field('next')}),
            });
            setRegister(previous => previous && {...previous, quality: [...previous.quality, entry]});
            form.reset();
            setQualityDirty(false);
            setMessage('Test result saved.');
          } catch {
            setMessage('The test result could not be saved. Your entries are still here.');
          } finally {
            setBusy(false);
          }
        }}>
          <label>What was tested? <input className="block w-full rounded border bg-background p-2" name="test_case" maxLength={180} required /></label>
          <label>Result <select className="ml-2 rounded border bg-background p-1" name="result">
            {Object.entries(results).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
          <label>What happened? <textarea className="block w-full rounded border bg-background p-2" name="outcome" maxLength={1300} required /></label>
          <label>Next step <input className="block w-full rounded border bg-background p-2" name="next" maxLength={400} /></label>
          <div className="flex flex-wrap gap-3"><label>Date <input className="ml-2 rounded border bg-background p-1" type="date" name="date" /></label>
            <label>Environment <input className="ml-2 rounded border bg-background p-1" name="environment" maxLength={120} placeholder="Rehearsal" /></label></div>
          <label>How it was checked <select className="ml-2 rounded border bg-background p-1" name="method">
            <option value="">Not recorded</option><option>Automated test</option><option>Owner acceptance</option><option>Manual check</option>
          </select></label>
          <label>Problem origin <select className="ml-2 rounded border bg-background p-1" name="origin">
            <option value="">Not applicable or unknown</option><option>Pre-existing problem</option><option>Introduced by this change</option>
          </select></label>
          <label>Version or reference <input className="ml-2 rounded border bg-background p-1" name="version" maxLength={200} /></label>
          <div><Button type="submit" disabled={busy}>Save test result</Button></div>
        </form>
      </details>}
    </section>
    <details><summary>Acceptance criteria and decisions</summary>
      <ul className="mt-2 list-disc pl-6">{task.acceptance_criteria.map(criterion => <li key={criterion}>{criterion}</li>)}</ul>
      {(task.decisions ?? []).map(decision => <p key={decision.id}>{decision.text}</p>)}
    </details>
  </div>;

  function navigateWorkflow(destination: OwnerStep['destination']) {
    if (!canLeave()) return;
    resetTaskDraft();
    select('');
    if (destination === 'manage') setRegisterOpen(true);
    setParams(previous => {
      const next = new URLSearchParams(previous);
      next.set('section','control-centre');
      next.delete('task');
      next.delete('view');
      if (destination === 'task') next.set('task',acceptanceTask);
      if (destination === 'manage') next.set('view','manage');
      return next;
    });
  }

  async function saveOwnerAnswer(step: OwnerStep, answer: OwnerAnswer, notes: string) {
    if (busy || !editable) return false;
    setBusy(true);
    setMessage('');
    try {
      const entry = await client.controlCentreRecordQuality(acceptanceTask, {
        test_case: `${step.id} · ${step.title}`,
        result: answer === 'yes' ? 'pass' : answer === 'no' ? 'fail' : 'blocked',
        evidence: encodeOwnerAnswer(step, answer, notes, new Date()),
        version: 'MC-001 guided owner acceptance',
      });
      setRegister(previous => previous && {...previous, quality: [...previous.quality, entry]});
      return true;
    } catch {
      setMessage('Your answer could not be saved. Check your connection and try again. This step is still open.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  const accepted = Boolean(byId.get(acceptanceTask)?.workflow_acceptance);
  async function approveWorkflow() {
    if (busy || !editable) return;
    setBusy(true);
    try {
      const approved = await client.controlCentreUpdate('approve_workflow', acceptanceTask, '');
      setRegister(previous => previous && {...previous, tasks: previous.tasks.map(row => row.id === approved.id ? approved : row)});
      setMessage('Acceptance saved.');
    } catch {
      setMessage('Approval could not be saved. Confirm that all four checks have passed and try again.');
    } finally { setBusy(false); }
  }
  if (!dedicated && !managing) return <div className="my-8">
    <GuidedOwnerAcceptance quality={quality} editable={editable} busy={busy}
      onNavigate={navigateWorkflow} onSave={saveOwnerAnswer}
      accepted={accepted} next={accepted ? getWorkQueue(tasks,quality).next?.task : undefined}
      onApprove={() => void approveWorkflow()} onNext={id => changePage(id)} />
    {message && <p className="mt-3" role="status">{message}</p>}
  </div>;

  return <section className="my-8 space-y-6">
    {dedicated ? <section className="space-y-5" aria-label="Task page">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => navigateWorkflow('guide')}>Owner acceptance</Button>
        <Button type="button" variant="outline" onClick={() => navigateWorkflow('manage')}>Back to task register</Button>
      </div>
      {task ? <><h2 ref={detailHeading} tabIndex={-1} className="font-display text-3xl">{task.id} · {task.title}</h2>
        <p>{task.workstream} · {taskStatuses[task.status]}</p>{taskBody}</>
        : <p role="status">This task could not be found.</p>}
    </section> : <>
      <header><h2 ref={registerHeading} tabIndex={-1} className="font-display text-3xl">Control Centre</h2>
        <p>{editable ? 'Private preview' : 'Shadow preview · read-only'}</p>
        <Button type="button" variant="outline" onClick={() => navigateWorkflow('guide')}>Owner acceptance</Button></header>
      <ControlCentreHome register={register} recentIds={recentIds} onOpen={open} />
      <details className="rounded-lg border p-4" open={registerOpen} onToggle={event=>setRegisterOpen(event.currentTarget.open)}>
        <summary className="font-semibold">Full task register ({tasks.length})</summary>
      <div className="my-4 flex flex-wrap gap-4">
        <label>Find a task <input type="search" className="m-1 rounded border bg-background px-2 py-1" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <label>Filter by status <select className="bg-background" value={status} onChange={event => filterStatus(event.target.value)}>
          <option value="">All statuses</option>{Object.entries(taskStatuses).map(([id,label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
        <label>Workstream <select className="bg-background" value={stream} onChange={event => filterStream(event.target.value)}>
          <option value="">All workstreams</option>{[...new Set(tasks.map(row => row.workstream))].sort().map(workstream =>
            <option key={workstream}>{workstream}</option>)}
        </select></label>
      </div>
      {!filtered.length && <p role="status">No matching tasks.</p>}
      <div className="grid gap-4 sm:grid-cols-2">{groups.map(([label, rows]) => <section key={label} className="rounded-lg border p-4">
        <h3 className="font-semibold">{label} ({rows.length})</h3>
        <ul>{rows.map(row => <li key={row.id}><button type="button" className="text-left underline" onClick={() => open(row.id)}>{row.id} · {row.title}</button></li>)}</ul>
      </section>)}</div>
      </details>
      <Dialog open={Boolean(task)} onOpenChange={value => { if (!value) close(); }}>
        {task && <DialogContent className="flex max-h-[92dvh] w-[calc(100%-1rem)] max-w-4xl flex-col overflow-hidden p-0"
          onOpenAutoFocus={event => { event.preventDefault(); detailHeading.current?.focus(); }}
          onCloseAutoFocus={event => { event.preventDefault(); (trigger.current?.isConnected ? trigger.current : registerHeading.current)?.focus({preventScroll: true}); }}>
          <header className="space-y-2 border-b p-5 pr-14">
            <DialogTitle ref={detailHeading} tabIndex={-1} className="text-2xl">{task.id} · {task.title}</DialogTitle>
            <DialogDescription>{task.workstream} · {taskStatuses[task.status]}</DialogDescription>
            <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={openTaskPage}>Open task page</Button>
              <Button type="button" variant="ghost" onClick={close}>Close task</Button></div>
          </header>
          <div key={task.id} className="min-h-0 overflow-y-auto overscroll-contain p-5">{taskBody}</div>
        </DialogContent>}
      </Dialog>
    </>}
    <details><summary>Programme decisions</summary><ul>{(task?.decisions ?? metadata?.decisions ?? []).map(decision =>
      <li key={decision.id}>{decision.id} · {decision.text}</li>)}</ul></details>
    <section><h3 className="font-semibold">Feature registry</h3><ul>{features.map(feature =>
      <li key={feature.key}>{feature.key} · {feature.stage.replaceAll('_', ' ')} · {feature.enabled ? 'Enabled' : 'Disabled'}</li>)}</ul></section>
  </section>;
}
