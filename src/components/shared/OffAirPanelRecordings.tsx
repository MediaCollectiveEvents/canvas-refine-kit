import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { FrankfurtOwnerClient } from '@/lib/sponsor-reports/supabase-connection';

type RecordingsClient = Pick<FrankfurtOwnerClient, 'panelRecordings' | 'panelFile'>;

const panels = [
  { slug: 'the-debrief', title: 'The Debrief', topic: 'The shift to internet-delivered TV, YouTube and media consolidation.' },
  { slug: 'ai-survival-guide', title: 'AI Survival Guide', topic: 'Practical uses of AI in media, with human oversight and measurable outcomes.' },
  { slug: 'faultline-futures', title: 'Faultline Futures', topic: 'What comes next for cloud infrastructure, creative AI and connectivity.' },
];

function Panel({ slug, title, topic, client }: { slug: string; title: string; topic: string; client: RecordingsClient }) {
  const [audio, setAudio] = useState('');
  const [metadataReady, setMetadataReady] = useState(false);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');

  async function open(format: 'm4a' | 'docx') {
    setPending(format);
    setError('');
    try {
      const url = await client.panelFile(slug, format);
      if (format === 'm4a') { setMetadataReady(false); setAudio(url); }
      else window.location.assign(url);
    } catch {
      setError('This file could not be opened. Please try again.');
    } finally {
      setPending('');
    }
  }

  return <li className="flex flex-col gap-3 rounded-xl border border-white/15 bg-[#122630] p-4">
    <h3 className="font-display text-xl">{title}</h3>
    <p className="text-sm text-white/75">{topic}</p>
    <div className="mt-auto flex flex-wrap items-center gap-3">
      {audio
        ? <><audio aria-label={`Recording of ${title}`} className="w-full max-w-md" src={audio} controls preload="metadata" onLoadedMetadata={() => setMetadataReady(true)}
            onError={() => { setAudio(''); setError('Playback stopped. Open the recording again to retry.'); }} />
          {!metadataReady && <p role="status" className="text-xs text-white/75">Loading audio details…</p>}</>
        : <Button type="button" variant="outline" disabled={!!pending} onClick={() => void open('m4a')}>
            {pending === 'm4a' ? 'Opening…' : 'Listen to panel'}
          </Button>}
      <Button type="button" variant="outline" disabled={!!pending} onClick={() => void open('docx')}>
        {pending === 'docx' ? 'Preparing…' : 'Download transcript (.docx)'}
      </Button>
    </div>
    {error && <p role="alert" className="text-sm text-red-200">{error}</p>}
  </li>;
}

export default function OffAirPanelRecordings({ client, sponsor }: { client: RecordingsClient; sponsor?: string }) {
  const [available, setAvailable] = useState<string[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setAvailable(null);
    setError(false);
    client.panelRecordings(sponsor).then(
      result => { if (current) setAvailable(result); },
      () => { if (current) setError(true); },
    );
    return () => { current = false; };
  }, [attempt, client, sponsor]);

  if (sponsor && !error && available?.length === 0) return null;

  return <section aria-labelledby="off-air-panel-recordings" className="my-8 space-y-4 border-t border-white/15 pt-6">
    <h2 id="off-air-panel-recordings" className="font-display text-2xl font-semibold">Panel recordings and transcripts</h2>
    <p className="text-sm text-white/75">Revisit the OFF AIR discussions. Listen to each panel or download its working transcript.</p>
    {error ? <div className="flex flex-wrap items-center gap-3">
      <p role="alert">Panel recordings could not be loaded.</p>
      <Button type="button" variant="outline" onClick={() => setAttempt(value => value + 1)}>Retry</Button>
    </div>
      : available === null ? <p role="status">Loading panel recordings…</p>
      : available.length === 0 ? <p>No panel recordings have been published.</p>
      : <ul className="grid gap-3 lg:grid-cols-3">
          {panels.filter(panel => available.includes(panel.slug)).map(panel => <Panel key={panel.slug} {...panel} client={client} />)}
        </ul>}
  </section>;
}
