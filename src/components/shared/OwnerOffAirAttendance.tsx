import {useOwnerEventBlock} from './owner-event-work';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { attendanceLabels, type AttendanceReport, type AttendanceStatus } from '@/lib/sponsor-reports/attendance';
import type { FrankfurtOwnerClient } from '@/lib/sponsor-reports/supabase-connection';

type Rows = Awaited<ReturnType<FrankfurtOwnerClient['offAirAttendanceRows']>>;

export default function OwnerOffAirAttendance({ client }: { client: FrankfurtOwnerClient }) {
  const [rows, setRows] = useState<Rows>([]);
  const [report, setReport] = useState<AttendanceReport | null>(null);
  const [query, setQuery] = useState('');
  const [guestRef, setGuestRef] = useState('');
  const [status, setStatus] = useState<AttendanceStatus>('unconfirmed');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const matches = rows.filter(row => `${row.firstName} ${row.lastName} ${row.company}`
    .toLowerCase().includes(query.trim().toLowerCase()));
  const selected = matches.find(row => row.guestRef === guestRef);
 useOwnerEventBlock(busy||!!selected&&status!==(report?.statuses[selected.guestRef]??'unconfirmed'));
  const controlClass = 'mt-1 min-h-11 w-full rounded-md border border-white/25 bg-[#102630] px-3';

  async function load() {
    setBusy(true);
    setError('');
    try {
      const [guests, attendance] = await Promise.all([client.offAirAttendanceRows(), client.attendance()]);
      const counts = new Map<string, number>();
      for (const guest of guests) counts.set(guest.guestRef, (counts.get(guest.guestRef) ?? 0) + 1);
      setRows(guests.filter(guest => counts.get(guest.guestRef) === 1));
      setReport(attendance);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Attendance could not be loaded.');
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || busy) return;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      setReport(await client.setOffAirAttendance(selected.guestRef, status));
      setMessage(`${selected.firstName} ${selected.lastName}: ${attendanceLabels[status]} saved.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Attendance could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="my-6 rounded-xl border border-white/15 p-5">
      <h2 className="text-xl">OFF AIR attendance</h2>
      <p className="my-3 text-sm text-white/70">Correct a guest’s status in the shared attendance report.</p>
      {report ? (
        <form onSubmit={save} className="max-w-xl space-y-4">
          <fieldset className="space-y-4" disabled={busy}>
            <label className="block">Find a guest
              <input className={controlClass} value={query} onChange={event => {
                setQuery(event.target.value);
                setGuestRef('');
                setMessage('');
              }} placeholder="Name or company" />
            </label>
            <label className="block">Guest
              <select className={controlClass} value={guestRef} onChange={event => {
                const ref = event.target.value;
                setGuestRef(ref);
                setStatus(report.statuses[ref] ?? 'unconfirmed');
                setMessage('');
              }}>
                <option value="">{matches.length ? 'Select a guest' : 'No matching guests'}</option>
                {matches.map(row => <option key={row.guestRef} value={row.guestRef}>
                  {`${row.firstName} ${row.lastName}${row.company ? ` · ${row.company}` : ''}`}
                </option>)}
              </select>
            </label>
            {selected && <label className="block">Attendance status
              <select className={controlClass} value={status} onChange={event => {
                setStatus(event.target.value as AttendanceStatus);
                setMessage('');
              }}>
                {Object.entries(attendanceLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>}
            <Button variant="brand" type="submit" disabled={!selected || status === (report.statuses[guestRef] ?? 'unconfirmed')}>
              {busy ? 'Saving…' : 'Save attendance'}
            </Button>
          </fieldset>
        </form>
      ) : <Button variant="brand" disabled={busy} onClick={() => void load()}>{busy ? 'Loading…' : 'Manage attendance'}</Button>}
      {message && <p role="status" className="mt-3 text-sm text-primary">{message}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-200">{error}</p>}
    </section>
  );
}
