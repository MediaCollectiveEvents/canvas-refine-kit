import type {Register} from './types';

export const acceptanceTask = 'MC-001';
export const ownerSteps = [
  {
    id: 'MC-001-OWNER-01',
    title: 'Check that the homepage shows one action',
    action: 'Open the guided homepage',
    instructions: ['Look at the first card on this page.', 'Check that the step number, the instructions and the answer choices are easy to find.'],
    expected: 'One step is visible. The register and technical details are behind a separate link.',
    question: 'Is there one clear step to follow on this page?',
    destination: 'guide',
  },
  {
    id: 'MC-001-OWNER-02',
    title: 'Check that you can open and return from a task',
    action: 'Open the task register',
    instructions: ['In the management view, expand Full task register and search for MC-001.', 'Open MC-001. Press Escape or select Close task.', 'Check that the search and task list are still where you left them. Select Owner acceptance to return here.'],
    expected: 'MC-001 opens in a dialog. Closing it returns you to the same filtered list.',
    question: 'Did the task open and return you to the same place?',
    destination: 'manage',
  },
  {
    id: 'MC-001-OWNER-03',
    title: 'Check that related resources are easy to find',
    action: 'Open MC-001',
    instructions: ['Find Related resources on the task page.', 'Open the website repository link. It opens in a new tab.', 'Return to the task and select Owner acceptance.'],
    expected: 'The resource has a recognisable name and opens the Media Collective website repository.',
    question: 'Could you identify and open the correct resource?',
    destination: 'task',
  },
  {
    id: 'MC-001-OWNER-04',
    title: 'Check that you can understand the evidence',
    action: 'Open MC-001 test results',
    instructions: ['On the task page, go to Testing and acceptance.', 'Find the recorded test results. Check that outstanding checks appear before passed checks and technical evidence is collapsed.', 'Select Owner acceptance to return.'],
    expected: 'The summary tells you what passed and what still needs attention without opening technical evidence.',
    question: 'Can you tell what passed and what still needs attention?',
    destination: 'task',
  },
] as const;
export type OwnerStep = typeof ownerSteps[number];
export type OwnerAnswer = 'yes' | 'no' | 'unable';
type SavedAnswer = {step: string; answer: OwnerAnswer; recordedAt: string; notes: string};

export function encodeOwnerAnswer(step: OwnerStep, answer: OwnerAnswer, notes: string, date: Date) {
  return JSON.stringify({
    format: 'control-centre-evidence-v1', workflow: 'mc001-owner-acceptance-v1',
    step: step.id, answer, recordedAt: date.toISOString(), date: date.toISOString().slice(0,10),
    notes, method: 'Owner acceptance', environment: 'Private preview',
    outcome: answer === 'yes' ? 'Owner confirmed the expected result.' : notes,
    next: answer === 'yes' ? '' : 'Resolve the issue, then repeat this step.',
  });
}

export function ownerProgress(rows: Register['quality']) {
  const latest = new Map<string, SavedAnswer>();
  for (const row of rows) {
    if (row.task_id !== acceptanceTask || !row.evidence) continue;
    try {
      const answer = JSON.parse(row.evidence);
      if (answer?.workflow !== 'mc001-owner-acceptance-v1' || !ownerSteps.some(step => step.id === answer.step)
          || !['yes','no','unable'].includes(answer.answer)
          || typeof answer.recordedAt !== 'string' || !Number.isFinite(Date.parse(answer.recordedAt))
          || typeof answer.notes !== 'string') continue;
      const previous = latest.get(answer.step);
      if (!previous || Date.parse(answer.recordedAt) > Date.parse(previous.recordedAt)) latest.set(answer.step, answer);
    } catch { /* Earlier free-text evidence is independent of this workflow. */ }
  }
  const index = ownerSteps.findIndex(step => latest.get(step.id)?.answer !== 'yes');
  const step = ownerSteps[index];
  return {index, step, answer: step ? latest.get(step.id) : undefined};
}

export function developmentPrompt(step: OwnerStep) {
  return `Continue MC-001 only in the MediaCollectiveEvents/canvas-refine-kit website repository. Fix the issue recorded for owner check ${step.id} in the private Rehearsal Control Centre. Expected result: ${step.expected} Read the saved owner response in the task's test evidence, make the smallest change, and test this step again. Keep public access and MC-002 on hold. Report the fix and the exact steps for the owner to repeat.`;
}
