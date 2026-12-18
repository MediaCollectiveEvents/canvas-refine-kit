import {useMemo,useState} from 'react';
import {Button} from '@/components/ui/button';
import type {AttendanceRow} from '@/lib/audience/results';
import {isHistoricalEvidence,isVerifiedRecruitmentIdentity,recruitmentCriteria,recruitmentEvidence,type RecruitmentCriterion,type RecruitmentFilters} from '@/lib/audience/recruitment-match';
const labels:Record<RecruitmentCriterion,string>={event_id:'Previous events',company:'Target companies',function_area:'Job function',seniority:'Seniority',category:'Company category',event_year:'Event year'};
export default function HistoricalRecruitmentMatch({rows}:{rows:AttendanceRow[]}){
 const [filters,setFilters]=useState<RecruitmentFilters>({});
 const asOf=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const available=useMemo(()=>rows.filter(row=>isHistoricalEvidence(row,asOf)&&isVerifiedRecruitmentIdentity(row)),[rows,asOf]);
 const summary=useMemo(()=>recruitmentEvidence(rows,filters,asOf),[rows,filters,asOf]);
 const options=(field:RecruitmentCriterion)=>[...new Map(available.flatMap(row=>{
  const value=row[field]?.trim();
  if(!value||/^(unknown|not supplied|to be confirmed|n\/a)$/i.test(value))return [];
  const label=field==='event_id'?[row.event_name||value,row.event_year].filter(Boolean).join(' · '):value;
  return [[value,{value,label}] as const];
 })).values()].sort((a,b)=>a.label.localeCompare(b.label));
 const hasCriteria=recruitmentCriteria.some(field=>filters[field]?.length);
 const showCount=(value:number)=>available.length?String(value):'Unavailable';
 return <section className="space-y-4 rounded-xl border border-white/15 bg-white/[.03] p-4" aria-labelledby="historical-recruitment-title">
  <div><h3 id="historical-recruitment-title" className="font-display text-2xl">Historical guest matching</h3>
  <p className="mt-2 text-sm text-white/70">Owner-only planning using verified historical participation evidence. Select one or more values within each criterion; all selected criteria must match the same historical record. Repeated attendance counts each person once.</p></div>
  {available.length>0&&<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{recruitmentCriteria.map(field=><label key={field} className="grid gap-1 text-sm">{labels[field]}<select multiple size={4} value={filters[field]??[]} onChange={event=>setFilters(previous=>({...previous,[field]:Array.from(event.currentTarget.selectedOptions,o=>o.value)}))} className="min-h-24 rounded border border-white/25 bg-[#10242e] p-2">{options(field).map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>)}</div>}
  <div className="flex flex-wrap items-center gap-3"><Button type="button" variant="outline" disabled={!hasCriteria} onClick={()=>setFilters({})}>Clear matching criteria</Button><span role="status" className="text-sm text-white/65">{hasCriteria?'Filtered historical evidence':'All eligible historical evidence'}</span></div>
  <div className="grid gap-3 sm:grid-cols-3">
   {[['Verified people with participation evidence',showCount(summary.verifiedParticipants)],['Verified previous attendees',showCount(summary.verifiedAttendees)],['Verified registrants in reviewed cohorts',summary.reviewedRegistrationEvidence?showCount(summary.reviewedRegistrants):'Unavailable']].map(([label,value])=><div key={label} className="rounded-lg border border-white/10 bg-white/5 p-3"><p className="text-sm text-white/70">{label}</p><p className="mt-1 text-2xl font-semibold text-[#9bf8ed]">{value}</p></div>)}
  </div>
  <p className="text-xs text-white/65">These are historical matches, not invitations, current-event registrations or guaranteed future attendance. Reviewed registration cohorts are not a complete historical registration count.</p>
  <details className="rounded-lg border border-white/10 p-3 text-sm text-white/70"><summary className="cursor-pointer font-semibold">Evidence coverage and exclusions</summary>
   <p className="mt-2">{summary.matchingRows} matching source observations; {summary.unresolvedRows} unresolved identity observations excluded from person totals; {summary.unknownOutcomeRows} verified observations with unknown outcomes excluded from participation totals. {summary.undatedOrNonHistoricalRows} undated or nonhistorical observations excluded before matching. Year-only records are used only for completed calendar years.</p>
   <p className="mt-2">Historical employment is not proof of current employment. Recruitment targets and sponsor nominations are not included in these counts. No guest identities or historical aggregates are exposed to partners by this tool.</p>
  </details>
 </section>;
}
