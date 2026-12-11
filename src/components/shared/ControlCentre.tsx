import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { taskStatuses, type Register, type Task, type TaskStatus } from '@/lib/control-centre/types';
import type { FrankfurtOwnerClient } from '@/lib/sponsor-reports/supabase-connection';

function resourceUrl(value: string) {
  try { return new URL(value).protocol === 'https:' ? value : null; }
  catch { return null; }
}

export default function ControlCentre({client}: {client: FrankfurtOwnerClient}) {
  const [register, setRegister] = useState<Register>();
  const [selected, select] = useState('');
  const [query, setQuery] = useState('');
  const [status, filterStatus] = useState('');
  const [stream, filterStream] = useState('');
  const [resource, setResource] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let current = true;
    client.controlCentreList().then(data => { if (current) setRegister(data); })
      .catch(() => { if (current) setMessage('The private task register is unavailable.'); });
    return () => { current = false; };
  }, [client]);

  async function save(action: 'status' | 'resource', task: Task, value: string) {
    setBusy(true);
    setMessage('');
    try {
      const updated = await client.controlCentreUpdate(action, task.id, value);
      setRegister(previous => previous && {
        ...previous, tasks: previous.tasks.map(row => row.id === task.id ? updated : row),
      });
      if (action === 'resource') setResource('');
      setMessage('Task saved.');
    } catch {
      setMessage('The task could not be saved. Check the sign-in and preview status.');
    } finally {
      setBusy(false);
    }
  }

  if (!register) return <p role="status">{message || 'Loading Control Centre…'}</p>;
  const {tasks, mode, metadata, features, quality} = register;
  const editable = mode === 'private_preview';
  const byId = new Map(tasks.map(task => [task.id, task]));
  const blockers = (task: Task) => task.dependencies.filter(id => byId.get(id)?.status !== 'completed');
  const actionable = tasks.filter(row => row.status !== 'completed' && !blockers(row).length);
  const next = actionable.find(row => row.id === 'MC-001') ?? actionable.find(row => row.status === 'in_progress')
    ?? actionable.find(row => row.status === 'planned') ?? actionable[0];
  const filtered = tasks.filter(task =>
    (!status || task.status === status) && (!stream || task.workstream === stream)
    && `${task.id} ${task.title}`.toLowerCase().includes(query.trim().toLowerCase()));
  const task = byId.get(selected);
  const groups = [
    ['Needs attention', filtered.filter(row => row.status === 'blocked' || (row.status !== 'completed' && blockers(row).length))],
    ['In progress', filtered.filter(row => row.status === 'in_progress' && !blockers(row).length)],
    ['Planned', filtered.filter(row => row.status === 'planned' && !blockers(row).length)],
    ['Completed', filtered.filter(row => row.status === 'completed')],
  ] as const;
  function open(id: string) {
    select(id);
    requestAnimationFrame(() => document.getElementById('control-centre-task')?.focus());
  }

  return <section className="my-8 space-y-6">
    <header><h2 className="font-display text-3xl">Control Centre</h2>
      <p>{editable ? 'Private preview' : 'Shadow testing · read-only'}</p></header>
    <section><h3 className="text-xl font-semibold">Next action</h3>
      {next ? <><p>{next.next_action}</p><Button type="button" onClick={() => open(next.id)}>Resume {next.id}</Button></>
        : <p>No next action recorded.</p>}</section>
    <div className="flex flex-wrap gap-4">
      <label>Find a task <input type="search" className="m-1 rounded border bg-background px-2 py-1" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <label>Status <select className="bg-background" value={status} onChange={e => filterStatus(e.target.value)}>
        <option value="">All statuses</option>{Object.entries(taskStatuses).map(([id,label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label>Workstream <select className="bg-background" value={stream} onChange={e => filterStream(e.target.value)}>
        <option value="">All workstreams</option>{[...new Set(tasks.map(row => row.workstream))].sort().map(workstream =>
          <option key={workstream}>{workstream}</option>)}
      </select></label>
    </div>
    {!filtered.length && <p role="status">No matching tasks.</p>}
    <div className="grid gap-4 sm:grid-cols-2">{groups.map(([label, rows]) => <section key={label} className="rounded-lg border p-4">
      <h3 className="font-semibold">{label} ({rows.length})</h3>
      <ul>{rows.map(row => <li key={row.id}><button type="button" className="text-left underline" onClick={() => open(row.id)}>{row.id} · {row.title}</button></li>)}</ul>
    </section>)}</div>
    {task && <section className="space-y-3 rounded-lg border p-4">
      <h3 id="control-centre-task" tabIndex={-1} className="text-xl font-semibold">{task.id} · {task.title}</h3>
      <p>{task.workstream} · {taskStatuses[task.status]}</p>
      <p><strong>Objective</strong> {task.objective ?? task.title}</p>
      <p><strong>Next action</strong> {task.next_action}</p>
      <p><strong>Dependencies</strong></p>
      {task.dependencies.length ? <ul>{task.dependencies.map(id => <li key={id}>
        <button type="button" className="underline" onClick={() => open(id)}>{id} · {byId.get(id)?.title ?? 'Unknown task'}</button>
        {blockers(task).includes(id) && ' · Outstanding'}
      </li>)}</ul> : <p>None recorded.</p>}
      <h4 className="font-semibold">Acceptance criteria</h4>
      <ul className="list-disc pl-6">{task.acceptance_criteria.map(criterion => <li key={criterion}>{criterion}</li>)}</ul>
      <h4 className="font-semibold">Resources</h4>
      <ul>{task.resources.map(item => {
        const link = typeof item === 'string' ? {label: item, url: item} : item;
        const href = resourceUrl(link.url);
        return <li key={link.url}>{href ? <a className="underline" href={href} rel="noreferrer">{link.label}</a> : link.label}</li>;
      })}</ul>
      {editable && <>
        <label>Status <select className="bg-background" value={task.status} disabled={busy}
          onChange={e => void save('status', task, e.target.value)}>{Object.entries(taskStatuses).map(([id,label]) =>
          <option key={id} value={id}>{label}</option>)}</select></label>
        <form onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          if (resourceUrl(resource)) void save('resource', task, resource);
          else setMessage('Enter a valid HTTPS resource link.');
        }}><label>Resource URL <input type="url" className="m-1 rounded border bg-background px-2 py-1" value={resource}
          onChange={e => setResource(e.target.value)} required /></label>
          <Button type="submit" disabled={busy}>Add resource</Button></form>
      </>}
      {message && <p role="status">{message}</p>}
      <h4 className="font-semibold">Test evidence</h4>
      {quality.filter(test => test.task_id === task.id).map(test => <article key={test.id}>
        <p>{test.test_case} · {test.result ?? 'Unknown'}</p>
        <dl>{Object.entries({Evidence: test.evidence, Version: test.version, Baseline: test.baseline,
          Metric: test.metric_definition, 'Duration (ms)': test.duration_ms, Cost: test.cost}).map(([key, value]) =>
          <div key={key}><dt className="inline font-semibold">{key} </dt><dd className="inline">{value == null ? 'Unknown' : typeof value === 'string' ? value : JSON.stringify(value)}</dd></div>)}</dl>
      </article>)}
      {!quality.some(test => test.task_id === task.id) && <p>No test evidence recorded.</p>}
      {editable && <details><summary>Record test evidence</summary>
        <form className="mt-3 grid gap-2" onSubmit={async event => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          setBusy(true);
          setMessage('');
          try {
            const entry = await client.controlCentreRecordQuality(task.id, {
              test_case: String(data.get('test_case') ?? ''),
              result: String(data.get('result') ?? ''),
              evidence: String(data.get('evidence') ?? ''),
              version: String(data.get('version') ?? ''),
            });
            setRegister(previous => previous && {...previous, quality: [...previous.quality, entry]});
            form.reset();
            setMessage('Test evidence saved.');
          } catch {
            setMessage('Test evidence could not be saved.');
          } finally {
            setBusy(false);
          }
        }}>
          <label>Test case <input className="bg-background" name="test_case" maxLength={180} required /></label>
          <label>Result <select className="bg-background" name="result" required>
            <option value="pass">Pass</option><option value="fail">Fail</option><option value="blocked">Blocked</option>
          </select></label>
          <label>Evidence <textarea className="block w-full bg-background" name="evidence" maxLength={3000} required /></label>
          <label>Version <input className="bg-background" name="version" maxLength={200} /></label>
          <Button type="submit" disabled={busy}>Save test evidence</Button>
        </form>
      </details>}

      {!!task.test_results.length && <ul>{task.test_results.map((result,index) =>
        <li key={index}>{typeof result === 'string' ? result : JSON.stringify(result)}</li>)}</ul>}
    </section>}
    <details><summary>Programme decisions</summary><ul>{(task?.decisions ?? metadata?.decisions ?? []).map(decision =>
      <li key={decision.id}>{decision.id} · {decision.text}</li>)}</ul></details>
    <section><h3 className="font-semibold">Feature registry</h3><ul>{features.map(feature =>
      <li key={feature.key}>{feature.key} · {feature.stage.replaceAll('_', ' ')} · {feature.enabled ? 'Enabled' : 'Disabled'}</li>)}</ul></section>
  </section>;
}
