import {Button} from '@/components/ui/button';
import {describeResource} from '@/lib/control-centre/presentation';
import {getWorkQueue} from '@/lib/control-centre/work-queue';
import type {Register} from '@/lib/control-centre/types';

type Props = {register: Register; recentIds: string[]; onOpen: (id: string) => void};

export default function ControlCentreHome({register, recentIds, onOpen}: Props) {
  const {byId, owner, development, waiting, blocked, next, nextUp, unlocks} =
    getWorkQueue(register.tasks, register.quality);
  const recent = recentIds.flatMap(id => {
    const task = byId.get(id);
    return task ? [task] : [];
  });
  const groups = [
    {label:'Needs owner attention', rows:owner},
    {label:'Awaiting development', rows:development},
    {label:'Waiting for other tasks', rows:waiting},
    {label:'Other blocked tasks', rows:blocked},
  ];

  function taskButton(id: string, title: string) {
    return <button type="button" className="text-left underline underline-offset-2" onClick={() => onOpen(id)}>
      {id} · {title}
    </button>;
  }

  function dependencyLinks(ids: readonly string[]) {
    return ids.map((id,index) => <span key={id}>{index > 0 && ', '}{byId.has(id)
      ? taskButton(id, byId.get(id)!.title) : `${id} (task unavailable)`}</span>);
  }

  return <>
    <section aria-labelledby="control-centre-next" className="space-y-4 rounded-xl border border-primary/50 bg-primary/5 p-5 sm:p-7">
      <h3 id="control-centre-next" className="font-display text-3xl sm:text-4xl">Your next action</h3>
      {next ? <>
        <div>
          <p className="text-sm text-muted-foreground">{next.task.id}{next.task.priority === 'P0' ? ' · Highest priority' : ''}</p>
          <h4 className="mt-1 text-xl font-semibold">{next.task.title}</h4>
        </div>
        <dl className="grid gap-3">
          <div><dt className="font-semibold">What needs to happen</dt><dd>{next.task.next_action || (next.state === 'owner' ? next.ownerCheck?.details.next : '') || 'Open the task to review its requirements.'}</dd></div>
          <div><dt className="font-semibold">Why it matters</dt><dd>{next.task.objective
            || (unlocks.length ? 'This clears a requirement for the next work in the programme.'
              : next.state === 'owner' ? 'The task is waiting for the owner to confirm that the result meets their needs.'
              : 'This is the highest-priority work that can move forward now.')}</dd></div>
          <div><dt className="font-semibold">Who needs to act</dt><dd>{next.state === 'owner' ? 'Site owner' : 'Development team'}</dd></div>
        </dl>
        <Button type="button" onClick={() => onOpen(next.task.id)}>
          {next.state === 'owner' ? 'Open owner review' : 'Open task'} · {next.task.id}
        </Button>
      </> : <p>{waiting.length || blocked.length ? 'No task can move forward yet. Check what is holding up the next task below.' : 'There are no outstanding actions.'}</p>}
    </section>
    {nextUp && <section className="space-y-2" aria-labelledby="control-centre-up-next">
      <h3 id="control-centre-up-next" className="text-lg font-semibold">What comes next</h3>
      <p>{taskButton(nextUp.task.id, nextUp.task.title)}</p>
      <p className="text-muted-foreground">This can start after {dependencyLinks(nextUp.dependencies)} {nextUp.dependencies.length === 1 ? 'is' : 'are'} complete.</p>
    </section>}
    <section className="space-y-2" aria-labelledby="control-centre-queues">
      <h3 id="control-centre-queues" className="text-lg font-semibold">Who or what is needed</h3>
      <div className="grid gap-2 sm:grid-cols-2">{groups.map(group => <details key={group.label} className="rounded border p-3">
        <summary className="font-medium">{group.label} ({group.rows.length})</summary>
        {group.rows.length ? <ul className="mt-2 space-y-2">{group.rows.map(entry => <li key={entry.task.id}>
          {taskButton(entry.task.id, entry.task.title)}
          {entry.dependencies.length > 0 && <p className="text-sm text-muted-foreground">Waiting for {dependencyLinks(entry.dependencies)}</p>}
          {entry.state === 'blocked' && entry.task.next_action && <p className="text-sm text-muted-foreground">{entry.task.next_action}</p>}
        </li>)}</ul> : <p className="mt-2 text-sm text-muted-foreground">None.</p>}
      </details>)}</div>
    </section>
    {recent.length > 0 && <section className="space-y-2" aria-labelledby="control-centre-recent">
      <h3 id="control-centre-recent" className="text-lg font-semibold">Recently viewed</h3>
      <ul className="space-y-2">{recent.map(task => <li key={task.id}>
        {taskButton(task.id, task.title)}
        {task.resources.map(describeResource).filter(resource => resource.href).slice(0,2).map(resource =>
          <a key={resource.href} href={resource.href!} className="ml-3 text-sm underline" target="_blank" rel="noopener noreferrer">
            {resource.label}<span className="sr-only"> (opens in a new tab)</span>
          </a>)}
      </li>)}</ul>
    </section>}
  </>;
}
