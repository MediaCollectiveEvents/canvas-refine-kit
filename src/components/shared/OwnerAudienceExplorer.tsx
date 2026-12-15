import {useMemo,useState} from 'react';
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
 const [data,setData]=useState<AudienceResponse>(); const [section,setSection]=useState<typeof sections[number]>('Guest directory');
 const [filters,setFilters]=useState<AudienceFilters>({}); const [profileName,setProfileName]=useState('');
 const [nameSearch,setNameSearch]=useState('');
 const [recordLimit,setRecordLimit]=useState(50);
 const [reviewOnly,setReviewOnly]=useState(false);
 const [recruitmentQuery,setRecruitmentQuery]=useState(''); const [busy,setBusy]=useState(false); const [message,setMessage]=useState('');
 async function load(action:'read'|'save'|'remove'='read',payload:Record<string,unknown>={}){setBusy(true);setMessage('');try{setData(await client.audience(action,payload));if(action!=='read')setMessage(action==='save'?'Target profile saved.':'Target profile removed.');}catch{setMessage('Audience Explorer could not load this evidence. Check your owner session and try again.');}finally{setBusy(false);}}
 const attendance=useMemo(()=>data?.attendance.map(row=>{if(row.seniority!=='Unknown')return row;const group=seniorityGroup(row.title);return {...row,seniority:group==='unknown'?'Unknown':seniorityGroups.find(item=>item.id===group)!.label};})??[],[data]);
 const search=nameSearch.toLowerCase().trim();
 const matched=filterAudience(attendance,filters).filter(row=>!search||
   [row.display_name,row.company,row.title].some(value=>value?.toLowerCase().includes(search)));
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
  <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm uppercase tracking-[.18em] text-[#9bf8ed]">Audience intelligence</p><h2 id="audience-title" className="font-display text-3xl">Audience Explorer</h2><p className="mt-2 max-w-2xl text-white/70">Explore verified people, attendance reliability, recruitment targets and commercial relationships from the approved native records.</p></div><Button onClick={()=>void load()} disabled={busy}>{data?'Refresh evidence':'Load audience evidence'}</Button></div>
  {message&&<p role="status" className="rounded border border-[#f5c76b]/40 bg-[#f5c76b]/10 p-3">{message}</p>}
  {data&&<><nav aria-label="Audience Explorer views" className="flex flex-wrap gap-2 border-b border-white/15 pb-4">{sections.map(view=><Button key={view} variant={section===view?'brand':'outline'} aria-pressed={section===view} onClick={()=>setSection(view)}>{view}</Button>)}</nav>
   {section==='Guest directory'&&<GuestDirectory data={data} attendance={attendance}/>}
   {(section==='Audience'||section==='Reliability')&&<><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Metric label="Distinct attendee identities" value={attendance.length?smallCell(totals.uniqueAttendees):'Unavailable'}/><Metric label="Attendances" value={attendance.length?smallCell(totals.attendances):'Unavailable'}/><Metric label="Mapped report rows" value={data.coverage.reportRows?data.coverage.verifiedRows+'/'+data.coverage.reportRows:'Unavailable'}/><Metric label="Attendance rate" value={totals.attendanceRate===null?'Unavailable':totals.attendanceRate+'%'}/></div>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]"><div className="rounded-xl border border-white/15 bg-white/[.03] p-4"><h3 className="font-display text-xl">Audience records</h3><p className="mt-1 text-sm text-white/60">Select one or more events. Historical functions use the existing title-derived classifications where available.</p><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="grid gap-1 text-sm">Events<select multiple value={selected('event_id')} onChange={event=>setMulti('event_id',[...event.currentTarget.selectedOptions].map(o=>o.value))} className="min-h-20 rounded border border-white/25 bg-[#10242e] p-2">{eventOptions.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>{(['company','function_area','seniority','side','category'] as const).map(field=><label key={field} className="grid gap-1 text-sm">{labels[field]}<select multiple value={selected(field)} onChange={event=>setMulti(field,[...event.currentTarget.selectedOptions].map(o=>o.value))} className="min-h-20 rounded border border-white/25 bg-[#10242e] p-2">{options(attendance,field).map(value=><option key={value} value={value}>{value}</option>)}</select></label>)}</div><label className="mt-3 block text-sm">Search audience<input type="search" value={nameSearch} onChange={event=>{setNameSearch(event.target.value);setRecordLimit(50);}} className="ml-2 rounded border border-white/25 bg-transparent p-2"/></label><div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" onClick={()=>{setFilters({});setNameSearch('');setRecordLimit(50);}}>Clear filters</Button><span className="self-center text-sm text-white/60">{matched.length} matching records</span></div></div>
     <div className="rounded-xl border border-white/15 bg-white/[.03] p-4"><h3 className="font-display text-xl">Outcome breakdown</h3><div className="mt-3 space-y-3">{outcomes.map(status=><div key={status}><div className="flex justify-between text-sm"><span>{status}</span><strong>{smallCell(totals.byStatus[status])}</strong></div><div className="mt-1 h-2 rounded bg-white/10"><div className="h-2 rounded bg-[#35c6bd]" style={{width:(matched.length?Math.min(100,totals.byStatus[status]/matched.length*100):0)+'%'}}/></div></div>)}</div></div></div>
    {section==='Audience'&&<div className="overflow-x-auto rounded-xl border border-white/15"><table className="w-full text-left text-sm"><thead><tr>{['Person','Event','Company and role','Outcome','Identity'].map(label=><th key={label} className="p-3">{label}</th>)}</tr></thead><tbody>{matched.slice(0,recordLimit).map(row=><tr key={row.event_id+':'+row.person_id} className="border-t border-white/10"><td className="p-3">{row.display_name||'Name unavailable'}</td><td className="p-3">{eventLabel(row)}</td><td className="p-3">{row.company}<br/>{row.title}</td><td className="p-3">{row.status}</td><td className="p-3">{row.identity_verified===false?'Historical source identity':'Native identity'}</td></tr>)}</tbody></table>{matched.length>recordLimit&&<Button variant="outline" className="m-3" onClick={()=>setRecordLimit(limit=>limit+50)}>Show 50 more</Button>}</div>}
    {section==='Reliability'&&<div className="overflow-x-auto rounded-xl border border-white/15 p-4"><h3 className="font-display text-xl">Registration reliability by event</h3><p className="my-2 text-white/70">A rate is available for the reviewed registration cohort. Older records show recorded attendance and legacy nonattendance, without an assumed no-show rate.</p><table className="w-full text-left text-sm"><thead><tr>{['Event','Attendances','Reviewed rate','Eligible outcomes','Legacy nonattendance'].map(label=><th key={label} className="p-3">{label}</th>)}</tr></thead><tbody>{reliability.map(row=><tr key={row.id} className="border-t border-white/10"><td className="p-3">{row.label}</td><td className="p-3">{smallCell(row.attendances)}</td><td className="p-3">{row.attendanceRate===null?'Unavailable':row.attendanceRate+'%'}</td><td className="p-3">{row.eligibleOutcomes?smallCell(row.eligibleOutcomes):'Unavailable'}</td><td className="p-3">{smallCell(row.byStatus['Legacy nonattendance'])}</td></tr>)}</tbody></table></div>}
    <details className="rounded-xl border border-white/15 p-4"><summary className="cursor-pointer font-semibold">Historical source coverage</summary><ul className="mt-3 space-y-2 text-sm">{data.history.map(row=><li key={JSON.stringify([row.event_label,row.event_year])}>{row.event_label||'Unknown event'} {row.event_year} · {smallCell(row.attendance_observations)} attendance observations · {smallCell(row.mapped_people)} mapped people</li>)}</ul></details></>}
   {section==='Recruitment'&&<div className="space-y-4"><div className="rounded-xl border border-white/15 bg-white/[.03] p-4"><h3 className="font-display text-2xl">Recruitment planning</h3><p className="mt-2 text-white/70">Invitation targets are separate from registrants and attendees.</p><input aria-label="Search recruitment" value={recruitmentQuery} onChange={event=>setRecruitmentQuery(event.target.value)} placeholder="Search people, target lists or companies" className="mt-4 w-full rounded border border-white/25 bg-transparent p-3"/><label className="mt-3 block text-sm"><input type="checkbox" checked={reviewOnly} onChange={event=>setReviewOnly(event.target.checked)} className="mr-2"/>Show identities needing review only</label><p className="mt-2 text-sm">{recruitment.length} matching targets</p></div><div className="overflow-x-auto rounded-xl border border-white/15"><table className="w-full text-left text-sm"><thead><tr>{['Person','Target list','Company and role on target list','Identity','Current employer'].map(label=><th key={label} className="p-3">{label}</th>)}</tr></thead><tbody>{recruitment.map((row,index)=><tr key={(row.candidate_id||'unmapped')+'-'+index} className="border-t border-white/10"><td className="p-3">{row.display_name||[row.first_name,row.last_name].filter(Boolean).join(' ')||'Name unavailable'}</td><td className="p-3">{row.target_list||'Unlabelled list'}</td><td className="p-3">{row.source_company||'Unavailable'}{row.source_title&&<><br/>{row.source_title}</>}</td><td className="p-3">{row.person_id?'Mapped':'Needs identity review'}</td><td className="p-3">{row.current_employer==='Unknown'?'Unavailable':row.current_employer}</td></tr>)}</tbody></table></div></div>}
   {section==='Commercial'&&<div className="space-y-4"><div className="grid gap-4 sm:grid-cols-3"><Metric label="Confirmed sponsorships" value={String(data.commercial.sponsors?.length??0)}/><Metric label="Historical accounts" value={smallCell(data.commercial.historicalAccounts?.length??0)}/><Metric label="Linked marketing contacts" value={smallCell(data.commercial.marketingContacts??0)}/></div><div className="overflow-x-auto rounded-xl border border-white/15"><table className="w-full text-left text-sm"><thead><tr className="border-b border-white/15"><th className="p-3">Company</th><th className="p-3">Event</th><th className="p-3">Date</th></tr></thead><tbody>{(data.commercial.sponsors??[]).map((sponsor,index)=><tr key={index} className="border-b border-white/10"><td className="p-3">{sponsor.company}</td><td className="p-3">{sponsor.event||'Event unspecified'}</td><td className="p-3">{sponsor.date||'Date unspecified'}</td></tr>)}</tbody></table></div><div className="rounded-xl border border-white/15 p-4"><h3 className="font-display text-xl">Active keyword metadata</h3><p className="mt-2 text-white/70">{data.keywords.map(keyword=>keyword.label).join(', ')||'No active keywords available in this environment.'}</p></div></div>}
   <div className="rounded-xl border border-white/15 p-4"><h3 className="font-display text-xl">Save a target audience profile</h3><form className="mt-3 flex flex-wrap gap-2" onSubmit={event=>{event.preventDefault();void load('save',{name:profileName,filters});}}><input required maxLength={100} value={profileName} onChange={event=>setProfileName(event.target.value)} placeholder="Profile name" className="rounded border border-white/25 bg-transparent p-2"/><Button type="submit" disabled={busy||!profileName.trim()}>Save profile</Button></form>{data.profiles.length>0&&<ul className="mt-3 flex flex-wrap gap-2">{data.profiles.map(profile=><li key={profile.id}><Button variant="outline" onClick={()=>{setFilters(profile.filters);setProfileName(profile.name);}}>{profile.name}</Button></li>)}</ul>}</div>
   <details className="rounded-xl border border-white/10 p-4 text-sm text-white/65"><summary className="cursor-pointer font-semibold text-white/80">Data quality and source coverage</summary><p className="mt-3">{data.coverage.verifiedRows} of {data.coverage.reportRows} reporting rows map to native people. Cross-event counts include distinct candidate references for historical records without a verified native link. Recruitment rows do not count as registrations or attendance.</p>{data.dataState&&<p className="mt-2">{data.dataState.nativeParticipation} historical observations and {data.dataState.recruitmentRows} recruitment rows are held in the native source registry.</p>}</details>
  </>}
 </section>;
}

type GuestDirectoryEntry={
 id:string; names:string[]; participation:AttendanceRow[]; recruitment:AudienceResponse['recruitment'];
};

function GuestDirectory({data,attendance}:{data:AudienceResponse;attendance:AttendanceRow[]}){
 const [query,setQuery]=useState('');
 const [limit,setLimit]=useState(50);
 const [selectedId,setSelectedId]=useState<string|null>(null);
 const people=useMemo(()=>{
  const entries=new Map<string,GuestDirectoryEntry>();
  function get(id:string){
   let entry=entries.get(id);
   if(!entry){entry={id,names:[],participation:[],recruitment:[]};entries.set(id,entry);}
   return entry;
  }
  function name(entry:GuestDirectoryEntry,value?:string|null){
   const clean=value?.trim();
   if(clean&&!entry.names.includes(clean))entry.names.push(clean);
  }
  for(const row of attendance){
   if(row.identity_verified!==true||!row.person_id||row.person_id.startsWith('source:'))continue;
   const entry=get(row.person_id);
   name(entry,row.display_name);
   entry.participation.push(row);
  }
  for(const row of data.recruitment){
   if(!row.person_id||row.person_id.startsWith('source:'))continue;
   const entry=get(row.person_id);
   name(entry,row.display_name||[row.first_name,row.last_name].filter(Boolean).join(' '));
   entry.recruitment.push(row);
  }
  return [...entries.values()].map(entry=>({...entry,names:entry.names.sort((a,b)=>a.localeCompare(b))}))
   .sort((a,b)=>(a.names[0]||'Name unavailable').localeCompare(b.names[0]||'Name unavailable')||a.id.localeCompare(b.id));
 },[attendance,data.recruitment]);
 const search=query.trim().toLowerCase();
 const matches=people.filter(person=>!search||[
  ...person.names,person.id,
  ...person.participation.flatMap(row=>[row.company,row.title]),
  ...person.recruitment.flatMap(row=>[row.source_company,row.source_title,row.current_employer,row.target_list])
 ].some(value=>value?.toLowerCase().includes(search)));
 const chosen=people.find(person=>person.id===selectedId);
 function employers(person:GuestDirectoryEntry){
  return [...new Set(person.recruitment.map(row=>row.current_employer?.trim()).filter(value=>value&&value.toLowerCase()!=='unknown'))].sort();
 }
 return <div className="space-y-5">
  <div className="rounded-xl border border-white/15 bg-white/[.03] p-4">
   <h3 className="font-display text-2xl">Guest directory</h3>
   <p className="mt-2 text-sm text-white/70">One entry per verified native person linked to the available participation or recruitment evidence, across all events. Unmapped source identities remain in Audience and Recruitment for review; this is not the complete native person register.</p>
   <label className="mt-4 block text-sm">Search by name, company, role or target list
    <input type="search" value={query} onChange={event=>{setQuery(event.target.value);setLimit(50);setSelectedId(null);}} className="mt-2 w-full rounded border border-white/25 bg-transparent p-3"/>
   </label>
   <p className="mt-3 text-sm text-white/65" role="status">{matches.length} matching verified people in the available evidence</p>
  </div>
  {chosen&&<section className="rounded-xl border border-primary/40 p-4" aria-labelledby="guest-profile-heading">
   <div className="flex flex-wrap items-center justify-between gap-3"><h3 id="guest-profile-heading" className="font-display text-2xl">{chosen.names.join(' / ')||'Name unavailable'}</h3><Button variant="outline" onClick={()=>setSelectedId(null)}>Close profile</Button></div>
   <p className="mt-2 text-sm text-white/65">Native person ID: <span className="break-all">{chosen.id}</span></p>
   <p className="mt-3 text-sm"><strong>Employer in linked recruitment evidence:</strong> {employers(chosen).join(' / ')||'Unavailable'}</p>
   <p className="mt-1 text-sm text-white/60">This is the employer reported by the existing recruitment projection, not a live verification or a complete employment history.</p>
   <h4 className="mt-6 font-semibold">Event participation evidence</h4>
   {chosen.participation.length?<div className="mt-2 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Event','Recorded company and role','Outcome'].map(label=><th key={label} className="p-3">{label}</th>)}</tr></thead><tbody>{[...chosen.participation].sort((a,b)=>(b.event_date||b.event_year||'').localeCompare(a.event_date||a.event_year||'')).map((row,index)=><tr key={row.event_id+':'+index} className="border-t border-white/10"><td className="p-3">{eventLabel(row)}</td><td className="p-3">{row.company}<br/>{row.title}</td><td className="p-3">{row.status}</td></tr>)}</tbody></table></div>:<p className="mt-2 text-sm text-white/65">No linked participation evidence is available.</p>}
   <h4 className="mt-6 font-semibold">Recruitment target evidence</h4>
   <p className="mt-1 text-sm text-white/60">A target list entry is not a registration or an attendance record.</p>
   {chosen.recruitment.length?<div className="mt-2 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Target list','Company and role on source list'].map(label=><th key={label} className="p-3">{label}</th>)}</tr></thead><tbody>{chosen.recruitment.map((row,index)=><tr key={index} className="border-t border-white/10"><td className="p-3">{row.target_list||'Unlabelled list'}</td><td className="p-3">{row.source_company||'Unavailable'}{row.source_title&&<><br/>{row.source_title}</>}</td></tr>)}</tbody></table></div>:<p className="mt-2 text-sm text-white/65">No linked recruitment targets are available.</p>}
  </section>}
  <div className="overflow-x-auto rounded-xl border border-white/15"><table className="w-full text-left text-sm"><thead><tr>{['Person','Recorded employer (where available)','Participation records','Recruitment records'].map(label=><th key={label} className="p-3">{label}</th>)}</tr></thead><tbody>{matches.slice(0,limit).map(person=><tr key={person.id} className="border-t border-white/10"><td className="p-3"><button type="button" className="min-h-11 text-left text-primary underline" aria-expanded={selectedId===person.id} onClick={()=>setSelectedId(previous=>previous===person.id?null:person.id)}>{person.names.join(' / ')||'Name unavailable'}</button></td><td className="p-3">{employers(person).join(' / ')||'Unavailable'}</td><td className="p-3">{person.participation.length}</td><td className="p-3">{person.recruitment.length}</td></tr>)}</tbody></table>
   {!matches.length&&<p className="p-4 text-sm text-white/65">No matching verified people in the available evidence.</p>}
   {matches.length>limit&&<Button variant="outline" className="m-3" onClick={()=>setLimit(value=>value+50)}>Show 50 more</Button>}
  </div>
 </div>;
}

function Metric({label,value}:{label:string;value:string}){return <div className="rounded-xl border border-white/15 bg-white/[.03] p-4"><p className="text-sm text-white/60">{label}</p><p className="mt-1 text-3xl font-semibold text-[#9bf8ed]">{value}</p></div>}
