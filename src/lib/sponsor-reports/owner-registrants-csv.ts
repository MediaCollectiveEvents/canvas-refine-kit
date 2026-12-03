import {organisations, offAirSeniorityGroup, seniorityGroups} from './audience-profile';
import {attendanceLabels, type AttendanceStatus} from './attendance';
import type {Guest} from './enriched-review';
type Row=Pick<Guest,'firstName'|'lastName'|'email'|'company'|'jobTitle'> & {linkedin?:string;registeredAt?:string};
export function withRegistrationDates(rows:Row[],registrations:{firstName:string;lastName:string;registeredAt:string}[]):Row[]{
 const name=(r:{firstName:string;lastName:string})=>`${r.firstName} ${r.lastName}`.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 const dates=new Map<string,Set<string>>();
 for(const r of registrations){if(!r.registeredAt||!Number.isFinite(Date.parse(r.registeredAt)))continue;const key=name(r),values=dates.get(key)??new Set<string>();values.add(r.registeredAt);dates.set(key,values);}
 return rows.map(r=>{const values=dates.get(name(r));return {...r,registeredAt:r.registeredAt||(values?.size===1?[...values][0]:'')};});
}
export type OffAirFinalReportRow = Partial<Row> & { attendance: AttendanceStatus; source: string };

export function ownerRegistrantsCsv(rows:Row[]){
 return registrantsCsv(rows);
}

export function offAirFinalReportCsv(rows:OffAirFinalReportRow[]){
 return registrantsCsv(rows, true);
}

function registrantsCsv(rows:Partial<OffAirFinalReportRow>[], includeAttendance = false){
 const date=(value?:string)=>value&&Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(value)):'';
 const headings = ['First name','Last name','Email','Company','Job title','LinkedIn URL','Registration date (London)'];
 if (includeAttendance) headings.push('Attendance status','Source');
 const body = rows.map(r => {
  const values = [r.firstName??'',r.lastName??'',r.email??'',r.company??'',r.jobTitle??'',r.linkedin??'',date(r.registeredAt)];
  if (includeAttendance) values.push(attendanceLabels[r.attendance ?? 'unconfirmed'],'source' in r ? r.source ?? '' : '');
  return values;
 });
 return encodeCsv([headings,...body]);
}

export function summariseOffAirAttendance(rows:OffAirFinalReportRow[]){
 const registrations = rows.filter(row => row.source !== 'Eventbrite registration');
 const attended = registrations.filter(row => row.attendance === 'attended');
 const companies = organisations(attended.map(row => ({company:row.company ?? ''})));
 return {
  total: registrations.length,
  additionalRecords: rows.length - registrations.length,
  attendance: Object.entries(attendanceLabels).map(([key, label]) => ({
   label, count: registrations.filter(row => row.attendance === key).length,
  })),
  companies,
  seniority: seniorityGroups.map(group => ({
   label: group.label, count: attended.filter(row => offAirSeniorityGroup(row.jobTitle ?? '') === group.id).length,
  })),
 };
}

export function offAirAttendanceSummaryCsv(rows:OffAirFinalReportRow[]){
 const summary = summariseOffAirAttendance(rows);
 return encodeCsv([
  ['Section','Measure','Count'],
  ['Attendance','Total registration records',String(summary.total)],
  ...summary.attendance.map(({ label, count }) => ['Attendance',label,String(count)]),
  ['Attendance','Additional Eventbrite records included only for email coverage',String(summary.additionalRecords)],
  ['Attendee profile','Organisations represented',String(summary.companies.length)],
  ...summary.companies.map(({ name, count }) => ['Organisations',name,String(count)]),
  ...summary.seniority.map(({ label, count }) => ['Seniority (estimated from job titles)',label,String(count)]),
 ]);
}

function encodeCsv(rows:string[][]){
 const cell=(value:string)=>{const safe=/^[\s\u0000-\u001f]*[=+\-@]/.test(value)?"'"+value:value;return '"'+safe.replace(/"/g,'""')+'"';};
 return '\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n');
}
