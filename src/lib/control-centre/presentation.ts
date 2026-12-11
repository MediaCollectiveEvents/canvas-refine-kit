import type { Register, Task } from './types';

export const results = {
  pass: 'Passed', fail: 'Failed', blocked: 'Blocked', pending: 'Pending', deferred: 'Deferred',
} as const;
type Result = keyof typeof results;
const severity: Record<Result, number> = { fail: 0, blocked: 1, pending: 2, deferred: 3, pass: 4 };

export function safeResourceUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export function resourceKind(value: string) {
  const href = safeResourceUrl(value);
  if (!href) return 'Website';
  const url = new URL(href);
  if (/^chatgpt\.com$/.test(url.hostname)) {
    if (url.pathname.startsWith('/plugins/')) return 'Plugin';
    if (url.pathname.startsWith('/c/') || url.pathname.startsWith('/share/')) return 'Conversation';
  }
  if (url.hostname === 'docs.google.com') return 'Document';
  if (url.hostname === 'drive.google.com' || /\.(pdf|zip|docx?|xlsx?|csv|pptx?)$/i.test(url.pathname)) return 'File';
  if (url.hostname === 'github.com' && /\/(issues|pull)\/\d+/.test(url.pathname)) return 'Development task';
  return 'Website';
}

export function describeResource(item: Task['resources'][number]) {
  const value = typeof item === 'string' ? { url: item, label: undefined, kind: undefined } : item;
  const href = safeResourceUrl(value.url);
  const kind = value.kind ?? resourceKind(value.url);
  if (!href) return {href, kind, label: value.label && value.label !== value.url ? value.label : 'Saved reference'};
  const url = new URL(href);
  const parts = url.pathname.split('/').filter(Boolean);
  const fallback = url.hostname === 'github.com' && parts.length >= 2
    ? [parts[1], ...parts.slice(2, 4)].join(' · ') + ' (GitHub)'
    : `${kind} on ${url.hostname.replace(/^www\./, '')}`;
  return {href, kind, label: value.label && value.label !== value.url ? value.label : fallback};
}

export function encodeEvidence(details: {
  outcome: string; date: string; environment: string; method: string; origin: string; next: string;
}) {
  return JSON.stringify({format: 'control-centre-evidence-v1', ...details});
}

function evidenceDetails(value: string | null) {
  if (value?.startsWith('{')) {
    try {
      const parsed = JSON.parse(value);
      if (parsed?.format === 'control-centre-evidence-v1' && typeof parsed.outcome === 'string') {
        return Object.fromEntries(Object.entries(parsed).filter(([,v]) => typeof v === 'string')) as Record<string,string>;
      }
    } catch { /* Preserve earlier evidence as text. */ }
  }
  return {outcome: value ?? ''} as Record<string,string>;
}

export function qualitySummary(task: Task, quality: Register['quality']) {
  const entries: {key:string; testCase:string; status:string|null; details:Record<string,string>;
    baseline:boolean; technical:Record<string,unknown>}[] = quality.filter(row => row.task_id === task.id).map(row => ({
    key: row.id, testCase: row.test_case, status: row.result, details: evidenceDetails(row.evidence),
    baseline: false, technical: {Version: row.version, Baseline: row.baseline, Measure: row.metric_definition,
      'Duration (milliseconds)': row.duration_ms, Cost: row.cost},
  }));
  task.test_results.forEach((row, index) => {
    const record = row && typeof row === 'object' ? row as Record<string,unknown> : {};
    const baseline = record.baseline === true;
    entries.push({key: `recorded-${index}`, testCase: typeof record.case === 'string' ? record.case : 'Earlier test evidence',
      status: typeof record.result === 'string' ? record.result : null, baseline,
      details: {outcome: typeof row === 'string' ? row : baseline ? 'This check already failed in the unchanged website.' : '',
        method: baseline ? 'Automated test' : '', ...(baseline ? { environment: 'Baseline checkout' } : {})},
      technical: {Version: null, Baseline: null, Measure: row, 'Duration (milliseconds)': null, Cost: null},
    });
  });
  const counts: Record<Result, number> = {pass: 0, fail: 0, pending: 0, blocked: 0, deferred: 0};
  const ordered = entries.map(entry => {
    const result: Result = entry.status && Object.hasOwn(results, entry.status) ? entry.status as Result : 'pending';
    counts[result]++;
    return {...entry, result};
  }).sort((a,b) => severity[a.result] - severity[b.result]);
  return {counts, ordered};
}
