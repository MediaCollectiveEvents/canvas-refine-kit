import assert from 'node:assert/strict';
import test from 'node:test';
import {renderToStaticMarkup} from 'react-dom/server';
import ControlCentreHome from '../src/components/shared/ControlCentreHome';
import {encodeEvidence} from '../src/lib/control-centre/presentation';
import {getWorkQueue} from '../src/lib/control-centre/work-queue';
import type {Register, Task} from '../src/lib/control-centre/types';

function task(id: string, overrides: Partial<Task> = {}): Task {
  return {
    id, title: `Task ${id}`, workstream: 'Control Centre', priority: 'P1', status: 'planned',
    next_action: 'Review the result.', dependencies: [], acceptance_criteria: [], resources: [],
    test_results: [], measurement_baseline: null, ...overrides,
  };
}

function review(id: string, result: string): Register['quality'][number] {
  return {
    id:`${id}-${result}`, task_id:id, test_case:'Owner review', result, version:null, baseline:null,
    metric_definition:null, cost:null, duration_ms:null, evidence:encodeEvidence({
      outcome:'Ready for the owner', date:'2026-12-11', environment:'Private preview',
      method:'Owner acceptance', origin:'', next:'Check the task homepage.',
    }),
  };
}

test('Recommendations use priority, dependencies, and actual owner-review results', () => {
  const ownerTask = task('MC-003', {priority:'P0', status:'in_progress'});
  const dependent = task('MC-004', {priority:'P0', dependencies:['MC-003']});
  const urgentDevelopment = task('MC-005', {priority:'P0'});
  const unresolved = task('MC-006', {priority:'P0', status:'blocked'});
  const completed = task('MC-007', {priority:'P0', status:'completed'});
  const queue = getWorkQueue([dependent, urgentDevelopment, unresolved, completed, ownerTask],
    [review(ownerTask.id,'pending')]);
  assert.equal(queue.next?.task.id, ownerTask.id);
  assert.equal(queue.nextUp?.task.id, dependent.id);
  assert.deepEqual(queue.owner.map(entry => entry.task.id), [ownerTask.id]);
  assert.deepEqual(queue.development.map(entry => entry.task.id), [urgentDevelopment.id]);
  assert.deepEqual(queue.blocked.map(entry => entry.task.id), [unresolved.id]);
  assert.deepEqual(queue.waiting.map(entry => entry.task.id), [dependent.id]);
});

test('A passed owner review does not keep a task in the owner queue', () => {
  const ready = task('MC-010',{priority:'P1'});
  const lower = task('MC-011',{priority:'P2',status:'in_progress'});
  const missing = task('MC-012',{priority:'P0',dependencies:['MC-999']});
  const queue = getWorkQueue([lower, missing, ready],[review(ready.id,'pending'),review(ready.id,'pass')]);
  assert.equal(queue.owner.length,0);
  assert.equal(queue.next?.task.id,ready.id);
  assert.deepEqual(queue.waiting[0].dependencies,['MC-999']);
});

test('Action-first home shows real queue counts and links to recent task resources', () => {
  const ready = task('MC-001',{priority:'P0',resources:[{url:'https://example.com/report',label:'Review notes'}]});
  const blocked = task('MC-002',{dependencies:[ready.id]});
  const register: Register = {mode:'private_preview', tasks:[ready,blocked], metadata:{decisions:[]}, features:[], quality:[review(ready.id,'pending')]};
  const html = renderToStaticMarkup(<ControlCentreHome register={register} recentIds={[ready.id]} onOpen={()=>{}} />);
  assert.match(html,/Your next action.*What comes next.*Who or what is needed.*Recently viewed/);
  assert.match(html,/Site owner/);
  assert.match(html,/Needs owner attention \(1\)/);
  assert.match(html,/Waiting for other tasks \(1\)/);
  assert.match(html,/href="https:\/\/example.com\/report"[^>]*>Review notes/);
});
