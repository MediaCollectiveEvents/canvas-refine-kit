import {qualitySummary} from './presentation';
import type {Register, Task} from './types';

function priority(task: Task) {
  return /^P\d+$/.test(task.priority) ? Number(task.priority.slice(1)) : Number.POSITIVE_INFINITY;
}

export function getWorkQueue(tasks: Task[], quality: Register['quality']) {
  const byId = new Map(tasks.map(task => [task.id, task]));
  const entries = tasks.filter(task => task.status !== 'completed').map(task => {
    const dependencies = task.dependencies.filter(id => byId.get(id)?.status !== 'completed');
    const results = qualitySummary(task, quality).ordered;
    const passed = new Set(results.filter(result => result.result === 'pass').map(result => result.testCase));
    const ownerCheck = results.find(result => result.details.method === 'Owner acceptance'
      && (result.result === 'pending' || result.result === 'blocked' || result.result === 'fail')
      && !passed.has(result.testCase));
    const state = dependencies.length ? 'dependency'
      : ownerCheck && ownerCheck.result === 'pending' && task.status !== 'blocked' ? 'owner'
      : task.status === 'blocked' || ownerCheck?.result === 'blocked' ? 'blocked' : 'development';
    return {task, dependencies, state, ownerCheck} as const;
  });
  entries.sort((a,b) => (priority(a.task) - priority(b.task) || 0)
    || Number(b.state === 'owner') - Number(a.state === 'owner')
    || Number(b.task.status === 'in_progress') - Number(a.task.status === 'in_progress')
    || a.task.id.localeCompare(b.task.id, 'en', {numeric:true}));

  const owner = entries.filter(entry => entry.state === 'owner');
  const development = entries.filter(entry => entry.state === 'development');
  const waiting = entries.filter(entry => entry.state === 'dependency');
  const blocked = entries.filter(entry => entry.state === 'blocked');
  const next = entries.find(entry => entry.state === 'owner' || entry.state === 'development');
  const nextUp = next
    ? waiting.find(entry => entry.dependencies.includes(next.task.id)) ?? waiting[0]
    : waiting[0];
  const unlocks = next ? waiting.filter(entry => entry.dependencies.includes(next.task.id)) : [];
  return {byId, owner, development, waiting, blocked, next, nextUp, unlocks};
}
