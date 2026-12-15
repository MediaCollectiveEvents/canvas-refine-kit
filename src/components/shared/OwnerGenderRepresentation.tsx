import {useOwnerEventBlock} from './owner-event-work';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { RepresentationCategory, RepresentationEvent } from '@/lib/sponsor-reports/gender-representation';
import type { FrankfurtOwnerClient } from '@/lib/sponsor-reports/supabase-connection';

const fields = [
  ['panellists', 'Panellists count'], ['panellistsPercent', 'Panellists %'],
  ['combined', 'Panellists and moderators count'], ['combinedPercent', 'Panellists and moderators %'],
] as const;
const fieldClass = 'mt-1 block min-h-11 w-full rounded-lg border border-white/25 bg-[#102630] px-3';
const emptyRow = (): RepresentationCategory => ({ label: '', panellists: 0, panellistsPercent: 0, combined: 0, combinedPercent: 0 });

export default function OwnerGenderRepresentation({ client, scope }: { client: FrankfurtOwnerClient; scope?: string }) {
  const [events, setEvents] = useState<RepresentationEvent[]>([]);
  const [eventId, setEventId] = useState('off-air');
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    client.representationEvents().then(({ events }) => {
      if (!active) return;
      const allowed = scope ? events.filter(event => event.id === scope) : events;
      setEvents(allowed);
      setEventId(current => allowed.some(event => event.id === current) ? current : allowed[0]?.id ?? '');
    }).catch(() => {
      if (active) setError('Gender representation settings could not be loaded.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [client, attempt, scope]);

  const event = events.find(item => item.id === eventId);
  return <section aria-label="Gender Representation settings" className="my-6 rounded-xl border border-white/15 bg-[#122630] p-5">
    <h2 className="font-display text-2xl font-semibold">Gender Representation</h2>
    <p className="mt-2 text-sm text-white/75">Enter declared aggregate programme counts and rounded percentages. Confirm the figures with the organiser before approving them for partner reports.</p>
    {loading ? <p role="status" className="mt-3">Loading event settings…</p> : error ? <>
      <p role="alert" className="mt-3 text-amber-200">{error}</p>
      <Button type="button" variant="outline" className="mt-3" onClick={() => setAttempt(value => value + 1)}>Retry</Button>
    </> : event && <>
      {!scope&&<label className="mt-4 block max-w-lg">Event<select className={fieldClass} value={eventId} onChange={e => setEventId(e.target.value)}>
        {events.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
      </select></label>}
      <RepresentationEditor key={event.id + ':' + attempt} client={client} event={event}
        onSaved={saved => setEvents(current => current.map(item => item.id === saved.id ? saved : item))}
        onReload={() => setAttempt(value => value + 1)} />
    </>}
  </section>;
}

function RepresentationEditor({ client, event, onSaved, onReload }: {
  client: FrankfurtOwnerClient;
  event: RepresentationEvent;
  onSaved: (event: RepresentationEvent) => void;
  onReload: () => void;
}) {
  const [rows, setRows] = useState<RepresentationCategory[]>(event.draft ?? [emptyRow()]);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const dirty=JSON.stringify(rows)!==JSON.stringify(event.draft??[emptyRow()]);
  useOwnerEventBlock(pending||dirty);
  const update = (index: number, patch: Partial<RepresentationCategory>) => {
    setConfirmed(false);
    setRows(items => items.map((row, i) => i === index ? { ...row, ...patch } : row));
  };

  async function save(action: 'draft' | 'approve' | 'unpublish') {
    if (action === 'approve' && !confirmed) return;
    setPending(true);
    setMessage('');
    setError('');
    try {
      const saved = await client.saveRepresentation(event, action, rows.map(row => ({ ...row, label: row.label.trim() })));
      onSaved(saved);
      setRows(saved.draft ?? [emptyRow()]);
      setConfirmed(false);
      setMessage(action === 'approve' ? 'Approved figures are available to authorised partners.' : action === 'unpublish' ? 'Figures are hidden from partner reports.' : 'Draft saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the figures.');
    } finally {
      setPending(false);
    }
  }

  return <form className="mt-5 space-y-4" onSubmit={e => { e.preventDefault(); void save('draft'); }}>
    <p className="text-sm text-white/75">{event.approved ? 'Approved figures are visible in partner reports. Saving a draft keeps the current approved version.' : 'No figures are visible in partner reports.'}</p>
    {rows.map((row, index) => <fieldset key={index} disabled={pending} className="rounded-lg border border-white/15 p-3">
      <legend className="px-1 text-sm font-medium">Category {index + 1}</legend>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <label className="text-sm">Category label<input className={fieldClass} value={row.label} onChange={e => update(index, { label: e.target.value })} maxLength={60} required /></label>
        {fields.map(([key, label]) => <label className="text-sm" key={key}>{label}
          <input type="number" className={fieldClass} min={0} max={key.endsWith('Percent') ? 100 : 99999} step={1} value={Number.isNaN(row[key]) ? '' : row[key]} onChange={e => update(index, { [key]: e.target.valueAsNumber })} required />
        </label>)}
      </div>
      {rows.length > 1 && <Button type="button" variant="ghost" className="mt-2" onClick={() => { setConfirmed(false); setRows(items => items.filter((_, i) => i !== index)); }}>Remove category</Button>}
    </fieldset>)}
    <Button type="button" variant="outline" disabled={pending || rows.length >= 12} onClick={() => { setConfirmed(false); setRows(items => [...items, emptyRow()]); }}>Add category</Button>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} disabled={pending} onChange={e => setConfirmed(e.target.checked)} />The organiser has confirmed these figures.</label>
    <div className="flex flex-wrap gap-2">
      <Button type="submit" variant="outline" disabled={pending}>Save draft</Button>
      <Button type="button" variant="brand" disabled={pending || !confirmed} onClick={e => { if (e.currentTarget.form?.reportValidity()) void save('approve'); }}>Approve for partner reports</Button>
      {event.approved && <Button type="button" variant="outline" disabled={pending} onClick={() => void save('unpublish')}>Hide from partners</Button>}
      <Button type="button" variant="ghost" disabled={pending} onClick={onReload}>Reload saved figures</Button>
    </div>
    {message && <p role="status" className="text-sm text-primary">{message}</p>}
    {error && <p role="alert" className="text-sm text-amber-200">{error}</p>}
  </form>;
}
