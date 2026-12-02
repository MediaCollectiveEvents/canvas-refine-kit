import {useState} from 'react';
import {Download} from 'lucide-react';
import {Button} from '@/components/ui/button';
import type {FrankfurtOwnerClient} from '@/lib/sponsor-reports/supabase-connection';
import {offAirAttendanceSummaryCsv,offAirFinalReportCsv,ownerRegistrantsCsv,withRegistrationDates} from '@/lib/sponsor-reports/owner-registrants-csv';
export default function OwnerRegistrantDownload({client}:{client:FrankfurtOwnerClient}){
 const[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 async function download(format: 'registrants' | 'detail' | 'summary' = 'registrants'){setBusy(true);setError('');setMessage('');try{
  if (format !== 'registrants') {
    const rows = await client.offAirFinalReport();
    if (!rows.length) throw Error('There are no OFF AIR records to download.');
    if (format === 'summary') {
      saveCsv(offAirAttendanceSummaryCsv(rows),'OFF_AIR_Attendance_Summary');
      setMessage('Downloaded the OFF AIR attendance summary.');
    } else {
      saveCsv(offAirFinalReportCsv(rows),'OFF_AIR_Final_Report');
      setMessage(`Downloaded the final OFF AIR report with ${rows.length} rows.`);
    }
    return;
  }
  const[state,pending,preview]=await Promise.all([client.state(),client.unenriched(),client.sponsorPreview()]);
  const rows=withRegistrationDates([...(state.versions[state.versions.length-1]?.rows??[]),...pending.rows.map(row=>({...row,email:row.email??''}))],preview.raw.rows);
  if(!rows.length)throw Error('There are no registrants to download.');
  saveCsv(ownerRegistrantsCsv(rows),'OFF_AIR_Registrants');
  setMessage(`Downloaded ${rows.length} registrants, including email, company, job title, LinkedIn URL and registration date where supplied.`);
 }catch(e){setError(e instanceof Error?e.message:'The registrant list could not be downloaded.');}finally{setBusy(false);}}
 return <section className="my-6 rounded-xl border border-white/15 p-5"><h2 className="text-xl">Download registrants</h2><p className="my-3 text-sm text-white/65">Owner-only CSV of the current report and new registrations, including email addresses and registration dates. Existing enrichment matches and deleted registrations are excluded from the new registrations.</p><Button variant="brand" disabled={busy} onClick={()=>void download()}><Download className="mr-2 h-4 w-4"/>{busy?'Preparing…':'Download registrants CSV'}</Button> <Button variant="outline" disabled={busy} onClick={()=>void download('detail')}>{busy?'Preparing…':'Download final OFF AIR report (CSV)'}</Button> <Button variant="outline" disabled={busy} onClick={()=>void download('summary')}>Download attendance summary (CSV)</Button>{message&&<p role="status" className="mt-3 text-sm text-primary">{message}</p>}{error&&<p role="alert" className="mt-3 text-sm text-red-200">{error}</p>}</section>;
}


function saveCsv(csv:string, filename:string) {
 const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const link = document.createElement('a');
 link.href = url;
 link.download = `${filename}_${new Date().toISOString().slice(0,10)}.csv`;
 link.click();
 setTimeout(() => URL.revokeObjectURL(url),1000);
}
