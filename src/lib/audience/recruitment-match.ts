import type {AttendanceRow} from './results';

export const recruitmentCriteria=['event_id','company','function_area','seniority','category','event_year'] as const;
export type RecruitmentCriterion=typeof recruitmentCriteria[number];
export type RecruitmentFilters=Partial<Record<RecruitmentCriterion, string[]>>;
function key(value:string|undefined|null){return (value??'').trim().toLowerCase();}
export function isHistoricalEvidence(row:AttendanceRow, asOf:string){
 const date=row.event_date?.trim();
 if(date&&/^\d{4}-\d{2}-\d{2}$/.test(date))return date<asOf;
 // Year-only source records are included only when the year is definitely past.
 // No inferred dates for unknown or current-year-only records.
 return /^\d{4}$/.test(row.event_year??'')&&String(row.event_year)<asOf.slice(0,4);
}
export function isVerifiedRecruitmentIdentity(row:AttendanceRow){
 return row.identity_verified===true&&!!row.person_id?.trim()&&!row.person_id.startsWith('source:');
}
export function recruitmentEvidence(rows:AttendanceRow[],filters:RecruitmentFilters,asOf:string){
 const historical=rows.filter(row=>isHistoricalEvidence(row,asOf));
 const matching=historical.filter(row=>recruitmentCriteria.every(field=>{
  const selected=filters[field]?.map(key).filter(Boolean);
  return !selected?.length||selected.includes(key(row[field]));
 }));
 const verified=matching.filter(isVerifiedRecruitmentIdentity);
 const known=verified.filter(row=>['Attended','No show','Unable to attend','Unconfirmed','Legacy nonattendance'].includes(row.status));
 // Legacy nonattendance is participation evidence, not proof of registration.
 // Only explicitly eligible reviewed cohorts support the registration measure.
 const reviewed=verified.filter(row=>row.reliability_eligible===true&&['Attended','No show','Unable to attend','Unconfirmed'].includes(row.status));
 return {
  sourceRows:historical.length,
  matchingRows:matching.length,
  verifiedParticipants:new Set(known.map(row=>row.person_id)).size,
  verifiedAttendees:new Set(verified.filter(row=>row.status==='Attended').map(row=>row.person_id)).size,
  reviewedRegistrants:new Set(reviewed.map(row=>row.person_id)).size,
  reviewedRegistrationEvidence:historical.some(row=>isVerifiedRecruitmentIdentity(row)&&row.reliability_eligible===true&&['Attended','No show','Unable to attend','Unconfirmed'].includes(row.status)),
  unresolvedRows:matching.filter(row=>!isVerifiedRecruitmentIdentity(row)).length,
  unknownOutcomeRows:verified.filter(row=>row.status==='Unknown').length,
  undatedOrNonHistoricalRows:rows.length-historical.length,
 };
}
