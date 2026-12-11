export type PreviewMode = 'private_preview' | 'shadow_testing';
export type TaskStatus = 'planned' | 'blocked' | 'in_progress' | 'completed';
export const taskStatuses: Record<TaskStatus, string> = {
  planned: 'Planned', blocked: 'Blocked', in_progress: 'In progress', completed: 'Completed',
};
export type Task = {
  id: string;
  title: string;
  workstream: string;
  status: TaskStatus;
  priority: string;
  next_action: string;
  objective?: string;
  workflow_acceptance?: {approved_at: string};
  dependencies: string[];
  decisions?: { id: string; text: string }[];
  resources: (string | { label: string; url: string; kind?: string })[];
  acceptance_criteria: string[];
  test_results: unknown[];
  measurement_baseline: unknown;
};
export type Register = {
  mode: PreviewMode;
  tasks: Task[];
  metadata: { decisions: { id: string; text: string }[] };
  features: { key: string; enabled: boolean; stage: string }[];
  quality: {
    id: string; task_id: string; test_case: string; result: string | null;
    baseline: unknown; metric_definition: string | null; evidence: string | null;
    version: string | null; cost: number | null; duration_ms: number | null;
  }[];
};
