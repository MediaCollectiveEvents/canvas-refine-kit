import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  offAirAttendanceSummaryCsv, offAirFinalReportCsv, summariseOffAirAttendance,
  type OffAirFinalReportRow,
} from '@/lib/sponsor-reports/owner-registrants-csv';
import type { FrankfurtOwnerClient } from '@/lib/sponsor-reports/supabase-connection';
import { saveCsv } from './OwnerRegistrantDownload';

export default function OwnerOffAirReport({ client }: { client: FrankfurtOwnerClient }) {
  const [rows, setRows] = useState<OffAirFinalReportRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const summary = rows && summariseOffAirAttendance(rows);

  async function load() {
    setBusy(true);
    setError('');
    try {
      setRows(await client.offAirFinalReport());
    } catch {
      setError('The OFF AIR report could not be loaded. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="my-8 space-y-6 rounded-xl border border-white/15 bg-[#102630] p-6">
      <header>
        <h2 className="font-display text-2xl">OFF AIR post-event report</h2>
        <p className="mt-2 text-sm text-white/70">24 November 2026 · White City House, London</p>
      </header>
      <div className="flex flex-wrap gap-3">
        <Button variant="brand" disabled={busy} onClick={() => void load()}>
          {busy ? 'Loading…' : rows ? 'Refresh report' : 'View report'}
        </Button>
        {rows && <>
          <Button variant="outline" disabled={busy} onClick={() => saveCsv(offAirAttendanceSummaryCsv(rows), 'OFF_AIR_Attendance_Summary')}>
            Download summary (CSV)
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => saveCsv(offAirFinalReportCsv(rows), 'OFF_AIR_Final_Report')}>
            Download detailed report with emails (CSV)
          </Button>
        </>}
      </div>
      {error && <p role="alert" className="text-red-200">{error}</p>}
      {summary && <>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[{ label: 'Registrations', count: summary.total }, ...summary.attendance].map(({ label, count }) => (
            <div key={label} className="rounded-lg border border-white/15 p-4">
              <dt className="text-sm text-white/70">{label}</dt>
              <dd className="mt-2 text-2xl font-semibold">{count}</dd>
            </div>
          ))}
        </dl>
        <div className="grid gap-6 md:grid-cols-2">
          <section>
            <h3 className="text-lg font-semibold">Organisations represented</h3>
            <p className="mt-1 text-sm text-white/70">{summary.companies.length} among confirmed attendees</p>
            <dl className="mt-3 max-h-72 space-y-2 overflow-y-auto">
              {summary.companies.map(({ name, count }) => (
                <div key={name} className="flex justify-between gap-4">
                  <dt>{name}</dt><dd>{count}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h3 className="text-lg font-semibold">Attendee seniority</h3>
            <p className="mt-1 text-sm text-white/70">Estimated from job titles</p>
            <dl className="mt-3 space-y-2">
              {summary.seniority.map(({ label, count }) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt>{label}</dt><dd>{count}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        {summary.additionalRecords > 0 && (
          <p className="text-sm text-white/70">The detailed download includes {summary.additionalRecords} additional Eventbrite records for email coverage. They are excluded from the attendance totals.</p>
        )}
      </>}
    </section>
  );
}
