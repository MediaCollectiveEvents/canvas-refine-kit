import assert from 'node:assert/strict';
import test from 'node:test';
import {encodeOwnerAnswer, ownerProgress, ownerSteps, type OwnerAnswer, type OwnerStep} from '../src/lib/control-centre/owner-acceptance';
import type {Register} from '../src/lib/control-centre/types';

function response(step: OwnerStep, answer: OwnerAnswer, order: number): Register['quality'][number] {
  return {id:String(order), task_id:'MC-001', test_case:step.id, result:answer === 'yes' ? 'pass' : answer === 'no' ? 'fail' : 'blocked',
    evidence:encodeOwnerAnswer(step,answer,answer === 'yes' ? '' : 'The expected result was unavailable.',new Date(1800000000000+order)),
    baseline:null, metric_definition:null, version:null,cost:null,duration_ms:null};
}
test('Saved yes responses advance in order after reload; all yes ends this workflow',()=>{
  const records: Register['quality']=[];
  assert.equal(ownerProgress(records).step,ownerSteps[0]);
  ownerSteps.forEach((step,index)=>{
    records.push(response(step,'yes',index));
    assert.equal(ownerProgress(JSON.parse(JSON.stringify(records))).step,ownerSteps[index+1]);
  });
  assert.equal(ownerProgress(records).index,-1);
});
test('No and unable answers hold the current step, and a later yes advances',()=>{
  const step=ownerSteps[0];
  const failed=response(step,'no',1), blocked=response(step,'unable',2), passed=response(step,'yes',3);
  assert.equal(ownerProgress([failed]).answer?.answer,'no');
  assert.equal(ownerProgress([blocked,failed]).answer?.answer,'unable');
  assert.equal(ownerProgress([blocked,failed]).step,step);
  assert.equal(ownerProgress([passed,failed,blocked]).step,ownerSteps[1]);
});
test('A different task or historical evidence does not count toward this workflow',()=>{
  const passed=response(ownerSteps[0],'yes',1);
  assert.equal(ownerProgress([{...passed,task_id:'MC-002'},{...passed,evidence:'Earlier approval'}]).step,ownerSteps[0]);
});
