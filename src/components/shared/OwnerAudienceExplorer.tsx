import {useMemo,useState} from 'react';
import {seniorityGroup,seniorityGroups} from '@/lib/sponsor-reports/audience-profile';
import {Button} from '@/components/ui/button';
import type {FrankfurtOwnerClient} from '@/lib/sponsor-reports/supabase-connection';
import {audienceTotals,filterAudience,filterFields,outcomes,smallCell,type AttendanceRow,type AudienceFilters} from '@/lib/audience/results';

export interface AudienceResponse {
  coverage: {reportRows:number;verifiedRows:number};
  attendance: AttendanceRow[];
  history: {event_label:string;event_year:string;source_rows:number;attendance_observations:number;mapped_people:number}[];
  recruitment: {target_list:string;source_rows:number;mapped_people:number;unmapped_rows:number;people_with_current_employment:number}[];
  commercial: {sponsors?:{company:string;event:string;date:string}[];historicalAccounts?:string[];marketingContacts?:number};
  keywords: {id:string;label:string}[];
  profiles: {id:string;name:string;filters:AudienceFilters}[];
}

const labels = {
  event_id:'Event identifier',company:'Company',title:'Job title',function_area:'Function',
  seniority:'Seniority',side:'Market side',category:'Company category',
};
const sections = ['Attendance','Reliability','Recruitment','Commercial and keywords'] as const;

export default function OwnerAudienceExplorer({client}:{client:FrankfurtOwnerClient}) {
  const [data,setData]=useState<AudienceResponse>();
  const [section,setSection]=useState<typeof sections[number]>('Attendance');
  const [filters,setFilters]=useState<AudienceFilters>({});
  const [profileName,setProfileName]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  async function load(action:'read'|'save'|'remove'='read',payload:Record<string,unknown>={}) {
    setBusy(true);
    setMessage('');
    try {
      setData(await client.audience(action,payload));
      if(action!=='read') setMessage(action==='save'?'Target profile saved.':'Target profile removed.');
    } catch {
      setMessage('Audience Explorer could not load or save. Check your owner session and try again.');
    } finally { setBusy(false); }
  }

  const attendance=useMemo(()=>data?.attendance.map(row=>{
    if(row.event_id!=='off-air'||row.seniority!=='Unknown') return row;
    const group=seniorityGroup(row.title);
    return {...row,seniority:group==='unknown'?'Unknown':seniorityGroups.find(item=>item.id===group)!.label};
  })??[],[data]);
  const matched=filterAudience(attendance,filters);
  const totals=audienceTotals(matched);
  return <section className="my-8 space-y-5" aria-labelledby="audience-title">
    <h2 id="audience-title" className="font-display text-2xl">Audience Explorer</h2>
    <p>Explore verified attendance, registration outcomes and recruitment evidence.</p>
    <Button onClick={()=>void load()} disabled={busy}>{data?'Refresh evidence':'Load audience evidence'}</Button>
    {message&&<p role="status">{message}</p>}
    {data&&<>
      <nav aria-label="Audience Explorer views" className="flex flex-wrap gap-2">{sections.map(view=>
        <Button key={view} variant={section===view?'brand':'outline'} aria-pressed={section===view} onClick={()=>setSection(view)}>{view}</Button>)}</nav>
      {(section==='Attendance'||section==='Reliability')&&<>
        <p>{data.coverage.verifiedRows} of {data.coverage.reportRows} current report rows mapped to native people. OFF AIR outcomes come from the reviewed 3 December archive. Small groups display counts as fewer than five.</p>
        <fieldset className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <legend>Filter verified records</legend>
          {filterFields.map(field=><label key={field} className="grid gap-1">{labels[field]}
            <input className="rounded border border-white/30 bg-transparent p-2" value={filters[field]??''}
              onChange={event=>setFilters({...filters,[field]:event.target.value})}/></label>)}
        </fieldset>
        <div className="flex flex-wrap items-end gap-3">
          <Button variant="outline" onClick={()=>setFilters({})}>Clear filters</Button>
          <form className="flex flex-wrap items-end gap-2" onSubmit={event=>{event.preventDefault();void load('save',{name:profileName,filters});}}>
            <label className="grid gap-1">Target profile name<input required maxLength={100} value={profileName} onChange={event=>setProfileName(event.target.value)} className="rounded border border-white/30 bg-transparent p-2"/></label>
            <Button type="submit" disabled={busy||!profileName.trim()}>Save target profile</Button>
          </form>
        </div>
        <ul className="space-y-2">{data.profiles.map(profile=><li key={profile.id} className="flex gap-2">
          <Button variant="outline" onClick={()=>{setFilters(profile.filters);setProfileName(profile.name);}}>{profile.name}</Button>
          <Button variant="outline" aria-label={`Remove ${profile.name}`} disabled={busy} onClick={()=>void load('remove',{id:profile.id})}>Remove</Button>
        </li>)}</ul>
      </>}
      {section==='Attendance'&&<>
        <p><strong>{smallCell(totals.uniqueAttendees)}</strong> unique attendees · <strong>{smallCell(totals.attendances)}</strong> attendances</p>
        <details><summary>Historical source coverage by event</summary>
          <p>Historical observations can include repeat or unresolved source records.</p>
          <ul>{data.history.map(row=><li key={JSON.stringify([row.event_label,row.event_year])}>
            {row.event_label||'Unknown event'} {row.event_year} · {smallCell(row.attendance_observations)} attendance observations · {smallCell(row.mapped_people)} mapped people
          </li>)}</ul>
        </details>
      </>}
      {section==='Reliability'&&<>
        <p>Attendance rate uses people recorded as attended or no-show. Other outcomes stay visible separately.</p>
        <p>{totals.attendanceRate!==null&&totals.eligibleOutcomes>=5&&!(totals.byStatus.Attended>0&&totals.byStatus.Attended<5)&&!(totals.byStatus['No show']>0&&totals.byStatus['No show']<5)?`${totals.attendanceRate}% attended`:'Attendance rate unavailable for this group'}</p>
        <dl>{outcomes.map(status=><div key={status} className="flex gap-2"><dt>{status}</dt><dd>{smallCell(totals.byStatus[status])}</dd></div>)}</dl>
      </>}
      {section==='Recruitment'&&<>
        <p>Invitation targets are kept separate from registrants and attendees. Employment coverage uses existing LinkedIn evidence.</p>
        <ul>{data.recruitment.map(row=><li key={row.target_list}>{row.target_list||'Unlabelled list'} · {smallCell(row.mapped_people)} mapped people · {smallCell(row.people_with_current_employment)} with current employment evidence · {smallCell(row.unmapped_rows)} unmapped source rows</li>)}</ul>
      </>}
      {section==='Commercial and keywords'&&<>
        <h3 className="font-semibold">Confirmed sponsorships</h3>
        <ul>{data.commercial.sponsors?.map((sponsor,index)=><li key={index}>{sponsor.company} · {sponsor.event||'Event unspecified'} · {sponsor.date}</li>)}</ul>
        {!data.commercial.sponsors?.length&&<p>No dated sponsorships available in this environment.</p>}
        <h3 className="font-semibold">Historical sponsor accounts</h3>
        <p>{data.commercial.historicalAccounts?.join(', ')||'No historical sponsor evidence available.'}</p>
        <p>{data.commercial.marketingContacts===undefined?'Marketing contact evidence unavailable.':`${smallCell(data.commercial.marketingContacts)} linked marketing contacts`}</p>
        <h3 className="font-semibold">Active keyword vocabulary</h3>
        <p>{data.keywords.map(keyword=>keyword.label).join(', ')||'No active keywords available in this environment.'}</p>
      </>}
    </>}
  </section>;
}
