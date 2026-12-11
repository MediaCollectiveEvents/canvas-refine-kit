import assert from 'node:assert/strict';
import test from 'node:test';
import { describeResource, encodeEvidence, qualitySummary, resourceKind, safeResourceUrl } from '../src/lib/control-centre/presentation';
import type { Register, Task } from '../src/lib/control-centre/types';

const task: Task = {
  id:'MC-001', title:'Control Centre', status:'in_progress', workstream:'Control Centre', priority:'P0',
  next_action:'Review the preview', dependencies:[], acceptance_criteria:[], resources:[],
  test_results:[{case:'Earlier failing check',result:'fail',baseline:true}], measurement_baseline:null,
};

test('Named and earlier links have descriptive labels and safe destinations',()=>{
  assert.equal(describeResource('https://github.com/example/repository').label,'repository (GitHub)');
  assert.equal(describeResource({url:'https://example.com/report.pdf',label:'Final report'}).label,'Final report');
  assert.equal(resourceKind('https://chatgpt.com/c/example'),'Conversation');
  assert.equal(resourceKind('https://chatgpt.com/plugins/example'),'Plugin');
  assert.equal(resourceKind('https://github.com/example/repository/pull/1'),'Development task');
  assert.equal(safeResourceUrl('https://name:password@example.com/'),null);
  assert.equal(describeResource('javascript:alert(1)').href,null);
});

test('Quality totals use recorded results and order outstanding work first',()=>{
  const evidence=encodeEvidence({outcome:'Saved',date:'2026-12-11',environment:'Rehearsal',
    method:'Owner acceptance',origin:'',next:'Review'});
  const rows: Register['quality']=['pass','pending','blocked','deferred'].map((result,index)=>({
    id:String(index), task_id:task.id, test_case:result, result, evidence, version:null,
    baseline:null, metric_definition:null, cost:null, duration_ms:null,
  }));
  const {counts,ordered}=qualitySummary(task,rows);
  assert.deepEqual(counts,{pass:1,fail:1,pending:1,blocked:1,deferred:1});
  assert.deepEqual(ordered.map(row=>row.result),['fail','blocked','pending','deferred','pass']);
  assert.equal(ordered[0].baseline,true);
  assert.equal(ordered[4].details.method,'Owner acceptance');
  assert.equal(ordered[4].details.date,'2026-12-11');
});
