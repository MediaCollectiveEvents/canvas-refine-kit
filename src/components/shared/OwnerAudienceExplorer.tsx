import {useMemo,useState} from 'react';
import HistoricalRecruitmentMatch from './HistoricalRecruitmentMatch';
import {seniorityGroup,seniorityGroups} from '@/lib/sponsor-reports/audience-profile';
import {Button} from '@/components/ui/button';
import type {FrankfurtOwnerClient} from '@/lib/sponsor-reports/supabase-connection';
import {audienceTotals,filterAudience,outcomes,smallCell,type AttendanceRow,type AudienceFilters} from '@/lib/audience/results';

export interface AudienceResponse {
  coverage:{reportRows:number;verifiedRows:number};
  attendance:AttendanceRow[];
  history:{event_label:string;event_year:string;source_rows:number;attendance_observations:number;mapped_people:number}[];
  recruitment:{target_list:string;candidate_id:string|null;display_name?:string|null;source_company?:string|null;source_title?:string|null;first_name?:string|null;last_name?:string|null;person_id:string|null;current_employer:string;match_state:string}[];
  recruitmentSummary?:{target_list:string;source_rows:number;mapped_people:number;unmapped_rows:number;people_with_current_employment:number}[];
  dataState?:{reportCurrent:boolean;reportRows:number;nativePeople:number;nativeGuests:number;nativeParticipation:number;recruitmentRows:number;commercialSponsorships:number};
  commercial:{sponsors?:{company:string;event:string;date:string}[];historicalAccounts?:string[];marketingContacts?:number};
  keywords:{id:string;label:string}[];
  profiles:{id:string;name:string;filters:AudienceFilters}[];
}

interface EmploymentEvidence {
  kind:'linkedin_employment'|'historical_participation';
  source_version:string;
  ordinal:number;
  employer:string|null;
  title:string|null;
  event:string|null;
  event_year:string|null;
  outcome:string|null;
  observed_on:string|null;
  source:string;
  source_row:string|null;
}

interface NativeGuest {
  id:string;
  names:string[];
  employment:EmploymentEvidence[];
  organisations:{id:string;name:string;relationship:string}[];
  crm_mappings:{portal_id:string;contact_id:string;event_id:string;event_name:string|null;
    report_id:string;source_kind:string;source_row:number;verified_at:string}[];
}

export interface GuestDirectoryResponse {
  people:NativeGuest[];
  ambiguous_candidate_ids:string[];
  crm_review_rows:number;
}

const labels={company:'Company',function_area:'Function',seniority:'Seniority',side:'Market side',category:'Company category'};
const sections=['Guest directory','Audience','Reliability','Recruitment','Commercial'] as const;
function eventLabel(row: AttendanceRow) {
  if (row.event_id === 'off-air') return 'OFF AIR London 2026 · 24 November 2026';
  const name = row.event_name || row.event_id;
  const period = row.event_date || row.event_year;
  return period && !name.includes(period) ? name + ' · ' + period : name;
}

function options(rows:AttendanceRow[],field:keyof AudienceFilters){return [...new Set(rows.map(row=>String(row[field]??'')).filter(Boolean))].sort((a,b)=>a.localeCompare(b));}

export default function OwnerAudienceExplorer({client}:{client:FrankfurtOwnerClient}){
 const [data,setData]=useState<AudienceResponse>();
 const [directory,setDirectory]=useState<GuestDirectoryResponse>();
 const [directoryFailed,setDirectoryFailed]=useState(false);
 const [section,setSection]=useState<typeof sections[number]>('Guest directory');
 const [filters,setFilters]=useState<AudienceFilters>({}); const [profileName,setProfileName]=useState('');
 const [nameSearch,setNameSearch]=useState('');
 const [recordLimit,setRecordLimit]=useState(50);
 const [reviewOnly,setReviewOnly]=useState(false);
 const [historicalReviewOnly,setHistoricalReviewOnly]=useState(false);
 const [recruitmentQuery,setRecruitmentQuery]=useState(''); const [busy,setBusy]=useState(false); const [message,setMessage]=useState('');
 async function load(action:'read'|'save'|'remove'='read',payload:Record<string,unknown>={}){
  setBusy(true);setMessage('');
  const readDirectory=action==='read'?client.guestDirectory().then(value=>{
    setDirectory(value);setDirectoryFailed(false);
  }).catch(()=>{setDirectory(undefined);setDirectoryFailed(true);}):Promise.resolve();
  try{
    setData(await client.audience(action,payload));
    if(action!=='read')setMessage(action==='save'?'Target profile saved.':'Target profile removed.');
  }catch{setMessage('Audience Explorer could not load this evidence. Check your owner session and try again.');}
  finally{await readDirectory;setBusy(false);}
 }
 const ambiguous=useMemo(()=>new Set(directory?.ambiguous_candidate_ids??[]),[directory]);
 const identityStatus=(candidate?:string|null)=>candidate&&ambiguous.has(candidate)?'Ambiguous — review':'Unmapped — review';
 const attendance=useMemo(()=>data?.attendance.map(row=>{if(row.seniority!=='Unknown')return row;const group=seniorityGroup(row.title);return {...row,seniority:group==='unknown'?'Unknown':seniorityGroups.find(item=>item.id===group)!.label};})??[],[data]);
 const search=nameSearch.toLowerCase().trim();
 const matched=filterAudience(attendance,filters).filter(row=>!search||
   [row.display_name,row.company,row.title].some(value=>value?.toLowerCase().includes(search)));
 const audienceRows=historicalReviewOnly?matched.filter(row=>row.identity_verified===false):matched;
 const totals=audienceTotals(matched);
 const eventOptions=[...new Map(attendance.map(row=>[row.event_id,eventLabel(row)]))].sort((a,b)=>a[1].localeCompare(b[1]));
 const reliability=eventOptions.filter(([id])=>matched.some(row=>row.event_id===id)).map(([id,label])=>({
   id,label,...audienceTotals(matched.filter(row=>row.event_id===id)),
 }));
 const recruitment=data?.recruitment.filter(row=>(!reviewOnly||!row.person_id)&&
   [row.display_name,row.target_list,row.first_name,row.last_name,row.source_company,row.source_title,row.current_employer]
     .some(value=>(value||'').toLowerCase().includes(recruitmentQuery.toLowerCase().trim())))??[];
 const selected=(field:keyof AudienceFilters)=>filters[field]?.split('|').filter(Boolean)??[];
 const setMulti=(field:keyof AudienceFilters,values:string[])=>setFilters({...filters,[field]:values.join('|')});
 return <section className="audience-explorer my-8 space-y-6" aria-labelledby="audience-title">
  <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm uppercase tracking-[.18em] text-[#9bf8ed]">Audience intelligence</p><h2 id="audience-title" className="font-display text-3xl">Audience Explorer</h2><p className="mt-2 max-w-2xl text-white/70">Explore verified people, attendance reliability, recruitment targets and commercial relationships from the approved native records.</p></div><Button onClick={()=>void load()} disabled={busy}>{data||directory?'Refresh evidence':'Load audience evidence'}</Button></div>
  {message&&<p role="status" className="rounded border border-[#f5c76b]/40 bg-[#f5c76b]/10 p-3">{message}</p>}
  {(data||directory||directoryFailed)&&<><nav aria-label="Audience Explorer views" className="flex flex-wrap gap-2 border-b border-white/15 pb-4">{(data?sections:sections.slice(0,1)).map(view=><Button key={view} variant={section===view?'brand':'outline'} aria-pressed={section===view} onClick={()=>setSection(view)}>{view}</Button>)}</nav>
   {section==='Guest directory'&&(directory?<GuestDirectory directory={directory} data={data} attendance={attendance} ambiguous={ambiguous}/>:
    <p role="status" className="rounded-xl border border-white/15 p-4">{busy?'Loading the native person register…':directoryFailed?'Guest directory unavailable. Refresh evidence to try again.':'Load evidence to view the guest directory.'}</p>)}
   {data&&<>
   {(section==='Audience'||section==='Reliability')&&<><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Metric label="Distinct attendee identities" value={attendance.length?smallCell(totals.uniqueAttendees):'Unavailable'}/><Metric label="Attendances" value={attendance.length?smallCell(totals.attendances):'Unavailable'}/><Metric label="Mapped report rows" value={data.coverage.reportRows?data.coverage.verifiedRows+'/'+data.coverage.reportRows:'Unavailable'}/><Metric label="Attendance rate" value={totals.attendanceRate===null?'Unavailable':totals.attendanceRate+'%'}/></div>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]"><div className="rounded-xl border border-white/15 bg-white/[.03] p-4"><h3 className="font-display text-xl">Audience records</h3><p className="mt-1 text-sm text-white/60">Select one or more events. Historical functions use the existing title-derived classifications where available.</p><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="grid gap-1 text-sm">Events<select multiple value={selected('event_id')} onChange={event=>setMulti('event_id',[...event.currentTarget.selectedOptions].map(o=>o.value))} className="min-h-20 rounded border border-white/25 bg-[#10242e] p-2">{eventOptions.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>{(['company','function_area','seniority','side','category'] as const).map(field=><label key={field} className="grid gap-1 text-sm">{labels[field]}<select multiple value={selected(field)} onChange={event=>setMulti(field,[...event.currentTarget.selectedOptions].map(o=>o.value))} className="min-h-20 rounded border border-white/25 bg-[#10242e] p-2">{options(attendance,field).map(value=><option key={value} value={value}>{value}</option>)}</select></label>)}</div><label className="mt-3 block text-sm">Search audience<input type="search" value={nameSearch} onChange={event=>{setNameSearch(event.target.value);setRecordLimit(50);}} className="ml-2 rounded border border-white/25 bg-transparent p-2"/></label><div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" onClick={()=>{setFilters({});setNameSearch('');setRecordLimit(50);}}>Clear filters</Button><span className="self-center text-sm text-white/60">{matched.length} matching records</span></div></div>
     <div className="rounded-xl border border-white/15 bg-white/[.03] p-4"><h3 className="font-display text-xl">Outcome breakdown</h3><div className="mt-3 space-y-3">{outcomes.map(status=><div key={status}><div className="flex justify-between text-sm"><span>{status}</span><strong>{smallCell(totals.byStatus[status])}</strong></div><div className="mt-1 h-2 rounded bg-white/10"><div className="h-2 rounded bg-[#35c6bd]" style={{width:(matched.length?Math.min(100,totals.byStatus[status]/matched.length*100):0)+'%'}}/></div></div>)}</div></div></div>
    {section==='Audience'&&<div className="overflow-x-auto rounded-xl border border-white/15">
    <label className="m-3 block text-sm"><input type="checkbox" checked={historicalReviewOnly} onChange={event=>{setHistoricalReviewOnly(event.target.checked);setRecordLimit(50);}} className="mr-2"/>Show historical identities needing review only</label><table className="w-full text-left text-sm"><thead><tr>{['Person','Event','Company and role','Outcome','Identity'].map(label=><th key={label} className="p-3">{label}</th>)}</tr></thead><tbody>{audienceRows.slice(0,recordLimit).map(row=><tr key={row.event_id+':'+row.person_id} className="border-t border-white/10"><td className="p-3">{row.display_name||'Name unavailable'}</td><td className="p-3">{eventLabel(row)}</td><td className="p-3">{row.company}<br/>{row.title}</td><td className="p-3">{row.status}</td><td className="p-3">{row.identity_verified===false?identityStatus(row.person_id.replace(/^source:/,'')):'Native identity'}</td></tr>)}</tbody></table>{audienceRows.length>recordLimit&&<Button variant="outline" className="m-3" onClick={()=>setRecordLimit(limit=>limit+50)}>Show 50 more</Button>}</div>}
    {section==='Reliability'&&<div className="overflow-x-auto rounded-xl border border-white/15 p-4"><h3 className="font-display text-xl">Registration reliability by event</h3><p className="my-2 text-white/70">A rate is available for the reviewed registration cohort. Older records show recorded attendance and legacy nonattendance, without an assumed no-show rate.</p><table className="w-full text-left text-sm"><thead><tr>{['Event','Attendances','Reviewed rate','Eligible outcomes','Legacy nonattendance'].map(label=><th key={label} className="p-3">{label}</th>)}</tr></thead><tbody>{reliability.map(row=><tr key={row.id} className="border-t border-white/10"><td className="p-3">{row.label}</td><td className="p-3">{smallCell(row.attendances)}</td><td className="p-3">{row.attendanceRate===null?'Unavailable':row.attendanceRate+'%'}</td><td className="p-3">{row.eligibleOutcomes?smallCell(row.eligibleOutcomes):'Unavailable'}</td><td className="p-3">{smallCell(row.byStatus['Legacy nonattendance'])}</td></tr>)}</tbody></table></div>}
    <details className="rounded-xl border border-white/15 p-4"><summary className="cursor-pointer font-semibold">Historical source coverage</summary><ul className="mt-3 space-y-2 text-sm">{data.history.map(row=><li key={JSON.stringify([row.event_label,row.event_year])}>{row.event_label||'Unknown event'} {row.event_year} · {smallCell(row.attendance_observations)} attendance observations · {smallCell(row.mapped_people)} mapped people</li>)}</ul></details></>}
   {section==='Recruitment'&&<div className="space-y-4"><HistoricalRecruitmentMatch rows={attendance}/><div className="rounded-xl border border-white/15 bg-white/[.03] p-4"><h3 className="font-display text-2xl">Recruitment planning</h3><p className="mt-2 text-white/70">Invitation targets are separate from registrants and attendees.</p><input aria-label="Search recruitment" value={recruitmentQuery} onChange={event=>setRecruitmentQuery(event.target.value)} placeholder="Search people, target lists or companies" className="mt-4 w-full rounded border border-white/25 bg-transparent p-3"/><label className="mt-3 block text-sm"><input type="checkbox" checked={reviewOnly} onChange={event=>setReviewOnly(event.target.checked)} className="mr-2"/>Show identities needing review only</label><p className="mt-2 text-sm">{recruitment.length} matching targets</p></div><div className="overflow-x-auto rounded-xl border border-white/15"><table className="w-full text-left text-sm"><thead><tr>{['Person','Target list','Company and role on target list','Identity','Current employer'].map(label=><th key={label} className="p-3">{label}</th>)}</tr></thead><tbody>{recruitment.map((row,index)=><tr key={(row.candidate_id||'unmapped')+'-'+index} className="border-t border-white/10"><td className="p-3">{row.display_name||[row.first_name,row.last_name].filter(Boolean).join(' ')||'Name unavailable'}</td><td className="p-3">{row.target_list||'Unlabelled list'}</td><td className="p-3">{row.source_company||'Unavailable'}{row.source_title&&<><br/>{row.source_title}</>}</td><td className="p-3">{row.person_id?'Mapped':identityStatus(row.candidate_id)}</td><td className="p-3">{row.current_employer==='Unknown'?'Unavailable':row.current_employer}</td></tr>)}</tbody></table></div></div>}
   {section==='Commercial'&&<div className="space-y-4"><div className="grid gap-4 sm:grid-cols-3"><Metric label="Confirmed sponsorships" value={String(data.commercial.sponsors?.length??0)}/><Metric label="Historical accounts" value={smallCell(data.commercial.historicalAccounts?.length??0)}/><Metric label="Linked marketing contacts" value={smallCell(data.commercial.marketingContacts??0)}/></div><div className="overflow-x-auto rounded-xl border border-white/15"><table className="w-full text-left text-sm"><thead><tr className="border-b border-white/15"><th className="p-3">Company</th><th className="p-3">Event</th><th className="p-3">Date</th></tr></thead><tbody>{(data.commercial.sponsors??[]).map((sponsor,index)=><tr key={index} className="border-b border-white/10"><td className="p-3">{sponsor.company}</td><td className="p-3">{sponsor.event||'Event unspecified'}</td><td className="p-3">{sponsor.date||'Date unspecified'}</td></tr>)}</tbody></table></div><div className="rounded-xl border border-white/15 p-4"><h3 className="font-display text-xl">Active keyword metadata</h3><p className="mt-2 text-white/70">{data.keywords.map(keyword=>keyword.label).join(', ')||'No active keywords available in this environment.'}</p></div></div>}
   <div className="rounded-xl border border-white/15 p-4"><h3 className="font-display text-xl">Save a target audience profile</h3><form className="mt-3 flex flex-wrap gap-2" onSubmit={event=>{event.preventDefault();void load('save',{name:profileName,filters});}}><input required maxLength={100} value={profileName} onChange={event=>setProfileName(event.target.value)} placeholder="Profile name" className="rounded border border-white/25 bg-transparent p-2"/><Button type="submit" disabled={busy||!profileName.trim()}>Save profile</Button></form>{data.profiles.length>0&&<ul className="mt-3 flex flex-wrap gap-2">{data.profiles.map(profile=><li key={profile.id}><Button variant="outline" onClick={()=>{setFilters(profile.filters);setProfileName(profile.name);}}>{profile.name}</Button></li>)}</ul>}</div>
   <details className="rounded-xl border border-white/10 p-4 text-sm text-white/65"><summary className="cursor-pointer font-semibold text-white/80">Data quality and source coverage</summary><p className="mt-3">{data.coverage.verifiedRows} of {data.coverage.reportRows} reporting rows map to native people. Cross-event counts include distinct candidate references for historical records without a verified native link. Recruitment rows do not count as registrations or attendance.</p>{data.dataState&&<p className="mt-2">{data.dataState.nativeParticipation} historical observations and {data.dataState.recruitmentRows} recruitment rows are held in the native source registry.</p>}</details>
   </>}
  </>}
 </section>;
}

type ParticipationEvidence = {
  id:string;
  event:string;
  company:string|null;
  title:string|null;
  outcome:string;
  date:string;
  source:string;
};

function eventKey(name:string,year:string) {
  return JSON.stringify([name.trim().toLowerCase(),year]);
}

function profileParticipation(person:NativeGuest, rows:AttendanceRow[]):ParticipationEvidence[]{
  const history=person.employment.filter(row=>row.kind==='historical_participation'&&row.event&&row.outcome);
  const observedEvents=new Set(history.map(row=>eventKey(row.event!,row.event_year??row.observed_on?.slice(0,4)??'')));
  const observed=history.map(row=>({
    id:JSON.stringify([row.source_version,row.ordinal]),event:row.event!,company:row.employer,title:row.title,
    outcome:row.outcome!,date:row.observed_on??row.event_year??'',
    source:[row.source,row.source_version,row.source_row&&'row '+row.source_row].filter(Boolean).join(' · '),
  }));
  const reporting=rows.filter(row=>!observedEvents.has(eventKey(
    row.event_id==='off-air'?'OFF AIR London 2026':row.event_name||row.event_id,
    row.event_year||row.event_date?.slice(0,4)||'',
  ))).map((row,index)=>({
    id:row.event_id+':'+index,event:eventLabel(row),company:row.company,title:row.title,
    outcome:row.status,date:row.event_date||row.event_year||'',source:'Verified event report',
  }));
  return [...observed,...reporting].sort((a,b)=>b.date.localeCompare(a.date));
}

function evidenceValue(value?:string|null) {
  return value&&value.toLowerCase()!=='unknown'?value:'Unavailable';
}

type EmployerObservation={company:string|null|undefined;date:string;source:string};

function latestRecordedEmployer(person:NativeGuest,rows:AttendanceRow[]){
 const usable=(row:EmployerObservation)=>!!row.company?.trim()&&!['unknown','unavailable','n/a','-'].includes(row.company.trim().toLowerCase());
 const snapshot=person.employment.filter(row=>row.kind==='linkedin_employment').map(row=>({
   company:row.employer,date:row.observed_on??'',source:'LinkedIn employment snapshot'
 })).filter(usable);
 const eventEvidence=[
   ...person.employment.filter(row=>row.kind==='historical_participation').map(row=>({
     company:row.employer,date:row.observed_on||row.event_year||'',source:row.event||'Historical participation evidence'
   })),
   ...rows.map(row=>({
     company:row.company,date:row.event_date||row.event_year||'',source:eventLabel(row)
   })),
 ].filter(usable);
 const candidates=snapshot.length?snapshot:eventEvidence;
 // A year-only observation does not establish which company was recorded
 // later within that year. Keep competing observations visible rather than
 // assigning a precise date or silently choosing an employer.
 const latestYear=candidates.map(row=>row.date.slice(0,4)).sort().reverse()[0]??'';
 const latestYearRows=candidates.filter(row=>row.date.slice(0,4)===latestYear);
 const latestDate=latestYearRows.map(row=>row.date).sort().reverse()[0]??'';
 const latest=latestYearRows.filter(row=>row.date===latestDate||row.date.length===4);
 const employers=[...new Set(latest.map(row=>row.company!.trim()))];
 const employerSource=latest.length?[...new Set(latest.map(row=>row.source+(row.date&&!row.source.includes(row.date)?' · '+row.date:'')))].join(' / '):'';
 return {employers,employerSource};
}

function GuestDirectory({directory,data,attendance,ambiguous}:{directory:GuestDirectoryResponse;data?:AudienceResponse;attendance:AttendanceRow[];ambiguous:Set<string>}){
 const [query,setQuery]=useState('');
 const [limit,setLimit]=useState(50);
 const [selectedId,setSelectedId]=useState<string|null>(null);
 const people=useMemo(()=>{
  const participation=new Map<string,AttendanceRow[]>();
  for(const row of attendance){
   if(row.identity_verified!==true)continue;
   const rows=participation.get(row.person_id)??[];
   rows.push(row);participation.set(row.person_id,rows);
  }
  const recruitment=new Map<string,AudienceResponse['recruitment']>();
  for(const row of data?.recruitment??[]){
   if(!row.person_id||row.candidate_id&&ambiguous.has(row.candidate_id))continue;
   const rows=recruitment.get(row.person_id)??[];
   rows.push(row);recruitment.set(row.person_id,rows);
  }
  return directory.people.map(person=>{
   const reportRows=participation.get(person.id)??[];
   const activities=profileParticipation(person,reportRows);
   const {employers,employerSource}=latestRecordedEmployer(person,reportRows);
   return {...person,displayName:person.names.join(' / ')||'Name unavailable',activities,employers,employerSource,recruitment:recruitment.get(person.id)??[]};
  }).sort((a,b)=>a.displayName.localeCompare(b.displayName)||a.id.localeCompare(b.id));
 },[attendance,data?.recruitment,directory,ambiguous]);
 const search=query.toLowerCase().trim();
 const matches=people.filter(person=>!search||[
  ...person.names,person.id,
  ...person.employment.flatMap(row=>[row.employer,row.title]),
  ...person.activities.flatMap(row=>[row.company,row.title]),
  ...person.organisations.flatMap(row=>[row.id,row.name]),
  ...person.recruitment.flatMap(row=>[row.source_company,row.source_title,row.target_list]),
 ].some(value=>value?.toLowerCase().includes(search)));
 const chosen=people.find(person=>person.id===selectedId);
 const unresolvedAttendance=attendance.filter(row=>row.identity_verified===false);
 const unresolvedRecruitment=data?.recruitment.filter(row=>!row.person_id||!!row.candidate_id&&ambiguous.has(row.candidate_id))??[];
 const ambiguousObservations=unresolvedAttendance.filter(row=>ambiguous.has(row.person_id.replace(/^source:/,''))).length
   +unresolvedRecruitment.filter(row=>!!row.candidate_id&&ambiguous.has(row.candidate_id)).length;
 return <div className="space-y-5">
  <div className="rounded-xl border border-white/15 bg-white/[.03] p-4">
   <h3 className="font-display text-2xl">Guest directory</h3>
   <p className="mt-2 text-sm text-white/70">Search the complete native person register across events. Review unmatched source identities in Audience and Recruitment.</p>
   <label className="mt-4 block text-sm">Search by name, company, role, native ID or target list
    <input type="search" value={query} onChange={event=>{setQuery(event.target.value);setLimit(50);setSelectedId(null);}} className="mt-2 w-full rounded border border-white/25 bg-transparent p-3"/>
   </label>
   <p className="mt-3 text-sm text-white/65" role="status">{matches.length} matching people · {people.length} in the native register</p>
   {data&&<p className="mt-2 text-sm text-white/65">{ambiguousObservations} ambiguous and {unresolvedAttendance.length+unresolvedRecruitment.length-ambiguousObservations} unmapped source records in Audience and Recruitment.</p>}
   {directory.crm_review_rows>0&&<p className="mt-2 text-sm text-white/65">{directory.crm_review_rows} verified CRM delivery rows need an unambiguous native link before they can appear in a profile.</p>}
  </div>
  {chosen&&<section className="rounded-xl border border-primary/40 p-4" aria-labelledby="guest-profile-heading">
   <div className="flex flex-wrap items-center justify-between gap-3"><h3 id="guest-profile-heading" className="font-display text-2xl">{chosen.displayName}</h3><Button variant="outline" onClick={()=>setSelectedId(null)}>Close profile</Button></div>
   <p className="mt-2 text-sm text-white/65">Native person ID <span className="break-all">{chosen.id}</span></p>
   <h4 className="mt-6 font-semibold">Current and historical employment</h4>
   <p className="mt-2 text-sm"><strong>Latest recorded employer</strong> {chosen.employers.join(' / ')||'Unavailable'}</p>
   {chosen.employerSource&&<p className="mt-1 text-sm text-white/65">Source: {chosen.employerSource}</p>}
   <p className="mt-1 text-sm text-white/60">LinkedIn employment snapshots take priority where an employer is recorded. Otherwise the latest available verified event or historical company evidence is shown; it does not establish current employment.</p>
   {chosen.employment.length?<div className="mt-2 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Evidence','Employer and role','Observed','Source'].map(label=><th key={label} scope="col" className="p-3">{label}</th>)}</tr></thead><tbody>{chosen.employment.map(row=><tr key={JSON.stringify([row.source_version,row.kind,row.ordinal])} className="border-t border-white/10"><td className="p-3">{row.kind==='linkedin_employment'?'Employment snapshot':row.event||'Historical observation'}</td><td className="p-3">{evidenceValue(row.employer)}<br/>{evidenceValue(row.title)}</td><td className="p-3">{row.observed_on||row.event_year||'Unavailable'}</td><td className="p-3">{[row.source,row.source_version,row.source_row&&'row '+row.source_row].filter(Boolean).join(' · ')}</td></tr>)}</tbody></table></div>:<p className="mt-2 text-sm text-white/65">No linked employment observations.</p>}
   <h4 className="mt-6 font-semibold">Recorded organisation relationships</h4>
   {chosen.organisations.length?<ul className="mt-2 space-y-2 text-sm">{chosen.organisations.map(row=><li key={JSON.stringify([row.id,row.relationship])}>{row.name} · {row.relationship}<br/><span className="break-all text-white/65">Native commercial account ID {row.id}</span></li>)}</ul>:<p className="mt-2 text-sm text-white/65">No linked organisations in the native commercial register.</p>}
   <h4 className="mt-6 font-semibold">Event participation evidence</h4>
   {chosen.activities.length?<div className="mt-2 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Event','Recorded company and role','Outcome','Source'].map(label=><th key={label} scope="col" className="p-3">{label}</th>)}</tr></thead><tbody>{chosen.activities.map(row=><tr key={row.id} className="border-t border-white/10"><td className="p-3">{row.event}{row.date&&!row.event.includes(row.date)&&<> · {row.date}</>}</td><td className="p-3">{evidenceValue(row.company)}<br/>{evidenceValue(row.title)}</td><td className="p-3">{row.outcome}</td><td className="p-3">{row.source}</td></tr>)}</tbody></table></div>:<p className="mt-2 text-sm text-white/65">No linked participation observations.</p>}
   {!data&&<p className="mt-2 text-sm text-white/65">Event report data and recruitment evidence are unavailable.</p>}
   <h4 className="mt-6 font-semibold">Recruitment target evidence</h4>
   <p className="mt-1 text-sm text-white/60">Recruitment targets are excluded from registration and attendance totals.</p>
   {chosen.recruitment.length?<div className="mt-2 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Target list','Company and role on source list'].map(label=><th key={label} scope="col" className="p-3">{label}</th>)}</tr></thead><tbody>{chosen.recruitment.map((row,index)=><tr key={index} className="border-t border-white/10"><td className="p-3">{row.target_list||'Unlabelled list'}</td><td className="p-3">{evidenceValue(row.source_company)}{row.source_title&&<><br/>{row.source_title}</>}</td></tr>)}</tbody></table></div>:data&&<p className="mt-2 text-sm text-white/65">No linked recruitment targets.</p>}
   <h4 className="mt-6 font-semibold">Verified CRM mappings</h4>
   {chosen.crm_mappings.length?<ul className="mt-2 space-y-2 text-sm">{chosen.crm_mappings.map((row,index)=><li key={index}><strong>HubSpot contact {row.contact_id}</strong> · portal {row.portal_id}<br/><span className="text-white/65">{row.event_name||row.event_id} · {row.source_kind} row {row.source_row} · verified {row.verified_at.slice(0,10)}<br/>Report ID {row.report_id}</span></li>)}</ul>:<p className="mt-2 text-sm text-white/65">No verified CRM mappings recorded.</p>}
  </section>}
  <div className="overflow-x-auto rounded-xl border border-white/15"><table className="w-full text-left text-sm"><thead><tr>{['Person','Latest recorded employer','Participation records','Recruitment records'].map(label=><th key={label} scope="col" className="p-3">{label}</th>)}</tr></thead><tbody>{matches.slice(0,limit).map(person=><tr key={person.id} className="border-t border-white/10"><td className="p-3"><button type="button" className="min-h-11 text-left text-primary underline" aria-expanded={selectedId===person.id} onClick={()=>setSelectedId(previous=>previous===person.id?null:person.id)}>{person.displayName}</button></td><td className="p-3">{person.employers.join(' / ')||'Unavailable'}{person.employerSource&&<p className="mt-1 text-xs text-white/65">{person.employerSource}</p>}</td><td className="p-3">{data||person.activities.length?person.activities.length:'Unavailable'}</td><td className="p-3">{data?person.recruitment.length:'Unavailable'}</td></tr>)}</tbody></table>
   {!matches.length&&<p className="p-4 text-sm text-white/65">No matching people in the native register.</p>}
   {matches.length>limit&&<Button variant="outline" className="m-3" onClick={()=>setLimit(value=>value+50)}>Show 50 more</Button>}
  </div>
 </div>;
}

function Metric({label,value}:{label:string;value:string}){return <div className="rounded-xl border border-white/15 bg-white/[.03] p-4"><p className="text-sm text-white/60">{label}</p><p className="mt-1 text-3xl font-semibold text-[#9bf8ed]">{value}</p></div>}
