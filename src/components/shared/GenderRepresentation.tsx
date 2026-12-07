import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { representationCsv, representationGroups } from '@/lib/sponsor-reports/gender-representation';
import type { RepresentationCategory } from '@/lib/sponsor-reports/gender-representation';
import type { FrankfurtOwnerClient } from '@/lib/sponsor-reports/supabase-connection';
import StackedPercentageBar from './StackedPercentageBar';

const colors = ['#9de2de', '#25a8a5', '#8198d4', '#e2ae74', '#aea3d7', '#a2c785', '#cd8aa4', '#6ab4d7', '#c9c772', '#a88173', '#c3cbd3', '#70b790'];
export type RepresentationSource = { client: FrankfurtOwnerClient; eventId: string; sponsor: string | null };

export default function GenderRepresentation({ source, eventName, downloadsOpen }: {
  source: RepresentationSource;
  eventName: string;
  downloadsOpen: boolean;
}) {
  const { client, eventId, sponsor } = source;
  const [rows, setRows] = useState<RepresentationCategory[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const refresh = () => client.genderRepresentation(eventId, sponsor)
      .then(result => { if (active) setRows(result.rows); })
      .catch(() => { if (active) setRows(null); });
    setRows(null);
    void refresh();
    const timer = setInterval(refresh, 60_000);
    return () => { active = false; clearInterval(timer); };
  }, [client, eventId, sponsor]);

  async function download() {
    setBusy(true);
    setError('');
    try {
      const result = await client.genderRepresentation(eventId, sponsor, true);
      if (!result.rows?.length) {
        setRows(null);
        return;
      }
      const url = URL.createObjectURL(new Blob(['\ufeff' + representationCsv(eventName, result.rows)], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${eventId}-gender-representation.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError('Gender representation could not be downloaded. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!rows?.length) return null;
  return <section aria-label="Gender Representation" className="mt-10 rounded-2xl border border-white/10 bg-[#122630] p-5 sm:p-7">
    <h2 className="font-display text-2xl font-semibold">Gender Representation</h2>
    <p className="mt-2 text-sm text-white/75">Organiser-confirmed figures for the event programme.</p>
    <ul aria-label="Gender categories" className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/85">
      {rows.map((row, index) => <li key={row.label} className="flex items-center gap-2">
        <span aria-hidden="true" className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: colors[index] }} />{row.label}
      </li>)}
    </ul>
    <div className="mt-5 space-y-5">
      {representationGroups.map(group => <div key={group.count}>
        <h3 className="mb-2 font-semibold">{group.label}</h3>
        <StackedPercentageBar label={group.label} segments={rows.map((row, index) => ({ id: row.label, percent: row[group.percent], color: colors[index] }))} />
        <p className="mt-2 text-sm text-white/80">{rows.map(row => `${row.label} ${row[group.percent]}%`).join(' · ')}</p>
      </div>)}
    </div>
    {downloadsOpen && <Button type="button" variant="outline" className="mt-5" disabled={busy} onClick={() => void download()}>
      <Download aria-hidden="true" />{busy ? 'Preparing…' : 'Download gender representation CSV'}
    </Button>}
    {error && <p role="alert" className="mt-3 text-sm text-amber-200">{error}</p>}
  </section>;
}
