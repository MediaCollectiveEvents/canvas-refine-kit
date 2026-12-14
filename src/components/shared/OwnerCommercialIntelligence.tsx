import {useState, type ReactNode} from 'react';
import {Button} from '@/components/ui/button';
import type {CommercialIntelligence} from '@/lib/commercial/types';
import type {FrankfurtOwnerClient} from '@/lib/sponsor-reports/supabase-connection';

const views = ['Company intelligence', 'External sponsorships', 'Prospects', 'Review exceptions'] as const;
const priorities = ['Confirmed OFF AIR sponsor', 'Historical sponsor', 'Repeat external sponsor',
  'External sponsor', 'Needs identity review'];
const exceptionLabels: Record<string,string> = {
  external_relationship:'External relationship', identity_proposal:'Identity proposal',
  classification_conflict:'Classification conflict', event_verification:'Event verification',
  supplemental_contact:'Contact evidence', company_keyword:'Company keyword',
};
const unavailable = 'Unavailable';

function sourceLink(value:string|null) {
  if (!value) return unavailable;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return <a href={url.href} target="_blank" rel="noreferrer" className="underline">View source</a>;
    }
  } catch { /* A source note can be retained without opening it as a URL. */ }
  return unavailable;
}

function Table({label, columns, rows}:{
  label:string;
  columns:string[];
  rows:{key:number|string;cells:ReactNode[]}[];
}) {
  return <div className="overflow-x-auto rounded border border-white/15">
    <table aria-label={label} className="w-full text-left text-sm">
      <thead className="bg-white/5"><tr>{columns.map(column=><th scope="col" key={column} className="p-3">{column}</th>)}</tr></thead>
      <tbody>{rows.map(({key,cells})=><tr key={key} className="border-t border-white/10">
        {cells.map((cell,index)=><td key={columns[index]} className="p-3 align-top">{cell}</td>)}
      </tr>)}</tbody>
    </table>
    {!rows.length&&<p className="p-3">No matching records.</p>}
  </div>;
}

export default function OwnerCommercialIntelligence({client}:{client:FrankfurtOwnerClient}) {
  const [data,setData] = useState<CommercialIntelligence>();
  const [view,setView] = useState<typeof views[number]>('Company intelligence');
  const [search,setSearch] = useState('');
  const [limit,setLimit] = useState(25);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(false);
  const matches = (...values:(string|null|undefined)[]) => values.some(value=>
    value?.toLowerCase().includes(search.trim().toLowerCase())
  );

  async function load() {
    setBusy(true);
    setError(false);
    try {
      setData(await client.commercialIntelligence());
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const section = data?.available ? {
    'Company intelligence': {
      label:'Company profile evidence',
      columns:['Company','Approved classification','Proposed category','Source'],
      rows:data.profiles.filter(r=>matches(r.company,r.category,r.market_side,r.proposal)).map(r=>({
        key:r.source_row,cells:[r.company,[r.market_side,r.category].filter(Boolean).join(' · ')||unavailable,
          r.proposal||'None recorded',sourceLink(r.source_url)],
      })),
    },
    'External sponsorships': {
      label:'External sponsorship history',
      columns:['Company','Event and edition','Relationship and tier','Company match','Source'],
      rows:data.external.filter(r=>matches(r.company,r.event,r.edition,r.relationship,r.identity)).map(r=>({
        key:r.source_row,cells:[r.company,[r.event,r.edition,r.date].filter(Boolean).join(' · '),
          [r.relationship,r.tier].filter(Boolean).join(' · '),r.identity,sourceLink(r.source_url)],
      })),
    },
    'Prospects': {
      label:'Commercial prospects',
      columns:['Company','Review priority','External sponsor editions','Native attendances','Approved category'],
      rows:data.prospects.filter(r=>matches(r.company,priorities[r.lane-1],r.category)).map(r=>({
        key:r.source_row,cells:[r.company,priorities[r.lane-1],r.external_editions??unavailable,
          r.attendances??unavailable,r.category??unavailable],
      })),
    },
    'Review exceptions': {
      label:'Commercial review exceptions',
      columns:['Subject','Type','Review note','Source row'],
      rows:data.exceptions.filter(r=>matches(r.subject,exceptionLabels[r.kind],r.note)).map(r=>({
        key:r.source_file+':'+r.source_row,cells:[r.subject,exceptionLabels[r.kind],r.note??'Review required',
          r.source_file+' · '+r.source_row],
      })),
    },
  }[view] : undefined;
  const corporate = data?.available ? data.corporate.filter(r=>matches(r.company,r.related,r.relationship)) : [];

  return <section className="space-y-4 rounded-xl border border-white/15 p-4" aria-labelledby="commercial-intelligence-title">
    <h3 id="commercial-intelligence-title" className="font-display text-xl">Commercial intelligence</h3>
    {!data&&<Button type="button" variant="outline" disabled={busy} onClick={()=>void load()}>
      {busy?'Loading intelligence…':'Load commercial intelligence'}
    </Button>}
    {error&&<p role="alert">Commercial intelligence could not load. Try again.</p>}
    {data?.available===false&&<p>Commercial intelligence evidence is unavailable.</p>}
    {data?.available&&section&&<>
      <p className="text-sm text-white/70">{data.participationRows.toLocaleString()} native participation records
        {' · '}{data.attendances.toLocaleString()} attendances</p>
      <nav aria-label="Commercial intelligence views" className="flex flex-wrap gap-2">
        {views.map(item=><Button key={item} type="button" variant={view===item?'brand':'outline'} aria-pressed={item===view}
          onClick={()=>{setView(item);setSearch('');setLimit(25);}}>{item}</Button>)}
      </nav>
      {view==='External sponsorships'&&<p>These observations cover third-party events. Media Collective sponsorships are listed with their accounts.</p>}
      {view==='Prospects'&&<p>Review order uses confirmed sponsorships, distinct external event editions and live native attendance. Prospects stay separate from opportunities.</p>}
      {view==='Review exceptions'&&<p>{data.historicalLabelsInReview} historical company labels remain in source review. Identity and classification proposals require approval.</p>}
      <label className="block max-w-md">Search {view.toLowerCase()}
        <input type="search" value={search} onChange={event=>{setSearch(event.target.value);setLimit(25);}}
          className="block w-full rounded border border-white/20 bg-background p-2"/>
      </label>
      <p className="text-sm" role="status">{section.rows.length} matching records</p>
      <Table label={section.label} columns={section.columns} rows={section.rows.slice(0,limit)}/>
      {section.rows.length>limit&&<Button type="button" variant="outline" onClick={()=>setLimit(limit+25)}>Show more</Button>}
      {view==='Company intelligence'&&<details className="space-y-2">
        <summary>Corporate relationships and monitoring sources</summary>
        <p>{data.monitoringSources} monitoring source observations. Monitoring is inactive.</p>
        <Table label="Corporate relationship evidence" columns={['Company','Related company','Relationship','Source']}
          rows={corporate.map(r=>({key:r.source_row,cells:[r.company,r.related??unavailable,r.relationship??unavailable,sourceLink(r.source_url)]}))}/>
      </details>}
    </>}
  </section>;
}
