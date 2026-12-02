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
  const attendees = rows?.filter(row => row.attendance === 'attended') ?? [];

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
        <h3 className="text-lg font-semibold">Turnout</h3>
        <p className="text-sm text-white/70">
          {attendees.length} confirmed attendees out of {summary.total} registrations
          {summary.total > 0 && ` (${Math.round(attendees.length / summary.total * 100)}%)`}.
        </p>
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
        <section>
          <h3 className="text-lg font-semibold">Who attended</h3>
          {attendees.length === 0 ? <p className="mt-2 text-sm text-white/70">No attendees have been confirmed.</p> : (
            <div className="mt-3 max-h-96 overflow-auto rounded-lg border border-white/15">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Confirmed OFF AIR attendees</caption>
                <thead className="sticky top-0 bg-[#102630]">
                  <tr>{['Name', 'Job title', 'Company', 'LinkedIn', 'Email'].map(label => (
                    <th key={label} scope="col" className="px-3 py-2">{label}</th>
                  ))}</tr>
                </thead>
                <tbody>{attendees.map((row, index) => (
                  <tr key={index} className="border-t border-white/15">
                    <td className="px-3 py-2">{[row.firstName, row.lastName].filter(Boolean).join(' ') || '—'}</td>
                    <td className="px-3 py-2">{row.jobTitle || '—'}</td>
                    <td className="px-3 py-2">{row.company || '—'}</td>
                    <td className="px-3 py-2">{row.linkedin || '—'}</td>
                    <td className="break-words px-3 py-2">{row.email || '—'}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
        {summary.additionalRecords > 0 && (
          <p className="text-sm text-white/70">The detailed download includes {summary.additionalRecords} additional Eventbrite records for email coverage. They are excluded from the attendance totals.</p>
        )}
      </>}
    </section>
  );
}
