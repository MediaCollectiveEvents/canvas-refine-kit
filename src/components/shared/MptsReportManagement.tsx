import OwnerGenderRepresentation from './OwnerGenderRepresentation';
import {OwnerMptsNominations} from './MptsRecruitment';
import {isEventHubRehearsalReady} from '@/lib/event-hub-backend';
import MarketingDownloads from './MarketingDownloads';
import {GuestTable} from './SponsorReportDashboard';
import {OwnerEventDetails,OwnerEventPreparation,OwnerPanel} from './OwnerWorkspace';
import {useOwnerEventBlock} from './owner-event-work';
import {getEventById,getEventCapacity} from '@/lib/events';
import {partnerRegistrantsCsv,type SponsorGuest} from '@/lib/sponsor-reports/guest-list';
import type {GalleryImage} from '@/lib/sponsor-reports/gallery';
import type {GalleryAccess} from './EventGallery';
import {useEffect,useRef,useState,type ChangeEvent,type FormEvent} from 'react';
import SponsorGuestEditor from './SponsorGuestEditor';
import {Button} from '@/components/ui/button';
import type {FrankfurtOwnerClient,EventbriteReport} from '@/lib/sponsor-reports/supabase-connection';
import type {MptsSettings,MptsState} from '@/lib/sponsor-reports/mpts';
import {parseMptsCheckins,parseMptsRegistrations,type MptsRegistration} from '@/lib/sponsor-reports/mpts-csv';
import type {AttendanceReport} from '@/lib/sponsor-reports/attendance';

type PendingUpload={filename:string;checkins:false;rows:MptsRegistration[]}
 |{filename:string;checkins:true;rows:ReturnType<typeof parseMptsCheckins>};

export default function MptsReportManagement({client,endsAt,onChanged,ownerWorkspace=false}:{client:FrankfurtOwnerClient;endsAt:string;onChanged:()=>void;ownerWorkspace?:boolean}){
 const [settings,setSettings]=useState<MptsSettings|null>(null);
 const [attendance,setAttendance]=useState<AttendanceReport|null>(null);
 const [pending,setPending]=useState<PendingUpload|null>(null);
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [parsing,setParsing]=useState(false);
 const operation=useRef(false);
 const [team,setTeam]=useState('');
 const [adding,setAdding]=useState(false);
 useOwnerEventBlock(busy||parsing||!!pending||adding||!!team);
 const afterEvent=Date.now()>=Date.parse(endsAt);
 const accessExpiry=new Date(Date.parse(endsAt)+21*86400000).toISOString();

 async function refresh(){
  const [report,attendanceReport]=await Promise.all([
   client.mptsReport<MptsSettings>('owner_settings'),client.mptsReport<AttendanceReport>('attendance'),
  ]);
  setSettings(report);setAttendance(attendanceReport);
 }
 useEffect(()=>{void refresh().catch(()=>setError('The reporting controls could not be loaded. Sign in again to retry.'));},[client]);

 async function perform(action:()=>Promise<string>){
  if(operation.current)return;
  operation.current=true;
  setBusy(true);setError('');setMessage('');
  try{
   setMessage(await action());
   onChanged();
   await refresh().catch(()=>setError('The update was saved, but these controls could not be refreshed.'));
  }
  catch(e){setError(e instanceof Error?e.message:'The report could not be updated.');}
  finally{operation.current=false;setBusy(false);}
 }

 async function prepareCsv(e:ChangeEvent<HTMLInputElement>,checkins:boolean){
  const file=e.currentTarget.files?.[0];
  e.currentTarget.value='';
  if(!file||operation.current)return;
  operation.current=true;setParsing(true);
  setError('');
  try{
   if(!file.name.toLowerCase().endsWith('.csv')||file.size>2*1024*1024)throw new Error('Choose a CSV smaller than 2 MB.');
   const csv=await file.text();
   setPending(checkins?{filename:file.name,checkins:true,rows:parseMptsCheckins(csv)}
    :{filename:file.name,checkins:false,rows:parseMptsRegistrations(csv)});
  }catch(error){setError(error instanceof Error?error.message:'The CSV could not be read.');}
  finally{operation.current=false;setParsing(false);}
 }

 function publish(){
  if(!pending||!settings)return;
  void perform(async()=>{
   if(pending.checkins){
    const result=await client.mptsReport<{attended:number;noShow:number;unmatched:number}>('import_checkins',null,{rows:pending.rows});
    setPending(null);
    return `Check-ins saved. ${result.attended} attended, ${result.noShow} no-show and ${result.unmatched} unmatched CSV rows.`;
   }
   await client.mptsReport('publish',null,{filename:pending.filename,rows:pending.rows,revision:settings.revision,agreed:true});
   setPending(null);
   return `Published ${pending.rows.length} MPTS registrants.`;
  });
 }
 function approve(e:FormEvent){
  e.preventDefault();
  if(!team)return;
  void perform(async()=>{await client.mptsReport('grant_team',null,{sponsor:team,expiresAt:accessExpiry});setTeam('');return 'MPTS team access saved.';});
 }

 const uploadReview=pending&&(<div className="rounded-lg border border-primary/40 p-4">
     <p className="text-sm">{pending.filename} · {pending.rows.length} rows</p>
     <div className="mt-3 flex gap-3"><Button variant="brand" disabled={busy||parsing||!settings} onClick={publish}>{pending.checkins?'Apply check-ins':'Publish registration list'}</Button><Button variant="outline" disabled={busy||parsing} onClick={()=>setPending(null)}>Cancel</Button></div>
    </div>);
 const registration=<>
    <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold">Registration list</h3>
     <Button variant="brand" disabled={busy||parsing||!settings} onClick={()=>setAdding(true)}>Add registrant</Button>
    </div>
    <p className="text-sm text-white/70">Upload a CSV with first name, last name and email. You can also include attendee ID, company, job title, LinkedIn URL and an ISO registration date.</p>
    <label className="block text-sm">Choose registration CSV<input className="mt-2 block" type="file" accept=".csv,text/csv" disabled={busy||parsing} onChange={e=>void prepareCsv(e,false)}/></label>
 </>;
 const checkins=<>
    <h3 className="font-semibold">Attendance</h3>
     <label className="block text-sm">Choose Eventbrite check-in CSV<input className="mt-2 block" type="file" accept=".csv,text/csv" disabled={busy||parsing} onChange={e=>void prepareCsv(e,true)}/></label>
     {attendance?.closesAt?<p className="text-sm text-white/70">Editing deadline {new Date(attendance.closesAt).toLocaleString('en-GB',{timeZone:'Europe/London',dateStyle:'medium',timeStyle:'short'})} UK time.</p>
     :<Button variant="outline" disabled={busy||parsing||!attendance} onClick={()=>void perform(async()=>{await client.mptsReport('open_attendance');return 'The 72-hour attendance editing window is open.';})}>Open 72-hour editing window</Button>}
 </>;
 const partners=<>
    <h3 className="font-semibold">Sponsor access</h3>
    <form onSubmit={approve} className="flex flex-wrap items-end gap-3">
     <label className="text-sm">Existing sponsor team<select className="mt-2 block min-h-10 rounded border border-white/25 bg-[#102630] px-3" value={team} disabled={busy||parsing} onChange={e=>setTeam(e.target.value)}><option value="">Choose a team</option>{settings?.teams.filter(option=>!option.approved).map(option=><option key={option.id} value={option.id}>{option.name}</option>)}</select></label>
     <Button variant="brand" disabled={busy||parsing||!team}>Approve MPTS access</Button>
    </form>
    {settings?.teams.filter(option=>option.approved).map(option=><div key={option.id} className="flex flex-wrap items-center justify-between gap-3"><span>{option.name}</span><Button variant="outline" disabled={busy||parsing} onClick={()=>void perform(async()=>{await client.mptsReport('revoke_team',null,{sponsor:option.id});return 'MPTS team access revoked.';})}>Revoke MPTS access</Button></div>)}
    {isEventHubRehearsalReady&&<OwnerMptsNominations client={client}/>}
    <h3 className="font-semibold">Next-event suggestions</h3>
    {settings?.suggestions.length?<ul className="space-y-2 text-sm text-white/75">{settings.suggestions.map((entry,index)=><li key={index}>{entry.guest.firstName} {entry.guest.lastName} · {entry.team}</li>)}</ul>:<p className="text-sm text-white/65">No suggestions yet.</p>}
 </>;
 const notices=<>
  {parsing&&<p role="status">Reading CSV locally…</p>}
  {message&&<p className="mt-5 text-primary" role="status">{message}</p>}
  {error&&<p className="mt-5 text-amber-200" role="alert">{error}</p>}
 </>;
 const editor=adding&&<SponsorGuestEditor adding
   guest={{firstName:'',lastName:'',email:'',company:'',jobTitle:'',linkedin:'',attendeeId:'',sourceRow:0}}
   otherRows={[]} saveLabel="Add registrant" description="Save this person to the published MPTS registration list."
   onClose={()=>setAdding(false)} onApply={async guest=>{
    if(operation.current)throw new Error('Finish the current MPTS operation first.');
    operation.current=true;setBusy(true);
    try{
     await client.addMptsRegistrant(guest);
     setMessage('Registrant added to the MPTS report.');setError('');
     onChanged();
     await refresh().catch(()=>setError('The registrant was saved. Refresh the event before publishing a new CSV.'));
     setAdding(false);
    }finally{operation.current=false;setBusy(false);}
   }}/>;
 const sectionClass="my-8 space-y-4 rounded-xl border border-white/20 bg-[#122630] p-6";
 if(ownerWorkspace)return <>
  <OwnerPanel id="registrants"><section className={sectionClass}>
   <h2 className="font-display text-2xl">Manage MPTS registrations</h2>
   {registration}{!pending?.checkins&&uploadReview}
  </section></OwnerPanel>
  <OwnerPanel id="partners"><section className={sectionClass}>
   <h2 className="font-display text-2xl">MPTS event partners</h2>
   {partners}
  </section></OwnerPanel>
  <OwnerPanel id="reports"><section className={sectionClass}>
   <h2 className="font-display text-2xl">MPTS attendance reporting</h2>
   {afterEvent?<>{checkins}{pending?.checkins&&uploadReview}</>:<p>Attendance reporting opens after the reception.</p>}
  </section></OwnerPanel>
  <OwnerPanel id={['registrants','partners','reports']}>{notices}</OwnerPanel>
  {editor}
 </>;
 return <section className="my-8 rounded-xl border border-white/20 bg-[#122630] p-6" aria-labelledby="mpts-manage">
  <h2 id="mpts-manage" className="font-display text-2xl">Manage the MPTS report</h2>
  <div className="mt-6 grid gap-7 lg:grid-cols-2">
   <div className="space-y-4">{registration}{afterEvent&&checkins}{uploadReview}</div>
   <div className="space-y-4">{partners}</div>
  </div>
  {editor}{notices}
 </section>;
}

/** Reuse the authenticated owner session and verify MPTS access before mounting tools. */
export function MptsOwnerWorkspace({client}:{client:FrankfurtOwnerClient}){
 const [state,setState]=useState<MptsState|null>(null);
 const [rows,setRows]=useState<SponsorGuest[]|null>(null);
 const [error,setError]=useState('');
 const [exportError,setExportError]=useState('');
 const [loading,setLoading]=useState(true);
 const [exporting,setExporting]=useState(false);
 const [revision,setRevision]=useState(0);
 const refresh=()=>setRevision(value=>value+1);
 const capacity=getEventCapacity(getEventById(5)??{});
 useOwnerEventBlock(exporting);

 useEffect(()=>{
  let active=true;
  setLoading(true);setError('');
  void client.mptsReport<MptsState>('state').then(async report=>{
   if(!active)return;
   if(!report.accepted||!report.endsAt||!Number.isFinite(Date.parse(report.endsAt)))throw new Error('MPTS access could not be verified.');
   setState(report);
   try{
    const result=await client.mptsReport<EventbriteReport>('rows');
    if(active)setRows(result.syncedAt&&Array.isArray(result.rows)?result.rows:null);
   }catch{
    if(active){setRows(null);setError('MPTS registrations could not be loaded. Refresh the event to try again.');}
   }
  }).catch(()=>{if(active){setState(null);setRows(null);setError('MPTS owner access could not be verified. No event controls are available.');}}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[client,revision]);

 async function download(){
  setExporting(true);setExportError('');
  try{
   const result=await client.mptsReport<EventbriteReport>('export');
   const url=URL.createObjectURL(new Blob([partnerRegistrantsCsv(result.rows)],{type:'text/csv;charset=utf-8'}));
   const link=document.createElement('a');link.href=url;link.download='MPTS_Reception_2027_Registrants.csv';link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(e){setExportError(e instanceof Error?e.message:'The MPTS export could not be downloaded.');}
  finally{setExporting(false);}
 }

 function media(kind:'gallery'|'marketing'):GalleryAccess{
  return {
   list:()=>client.mptsMedia<{images:GalleryImage[]}>('list',null,{kind}),
   file:image=>client.galleryFile(image,'mpts-reception-2027'),
   upload:(file,caption)=>client.uploadMptsImage(file,caption,null,kind),
   remove:(image,archived)=>client.mptsMedia('archive',null,{id:image.id,archived}).then(()=>undefined),
  };
 }

 return <>
  <OwnerPanel id="overview"><section className="owner-overview">
   <div className="flex flex-wrap items-center justify-between gap-3"><h2>MPTS Reception 2027 overview</h2><Button variant="outline" disabled={loading} onClick={refresh}>Refresh event</Button></div>
   <OwnerEventDetails id={5}/>
   <div className="owner-overview-stats"><strong>{loading?'Loading…':rows?.length??'Unavailable'}<span>Registration snapshot records</span></strong><strong>{capacity??'Unavailable'}<span>Published venue capacity</span></strong></div>
  </section></OwnerPanel>
  <OwnerPanel id={['overview','registrants','reports','preparation','partners','marketing']}>
   {error&&<p role="alert" className="text-amber-200">{error}</p>}
   {!state&&loading&&<p role="status">Checking MPTS event access…</p>}
   {!state&&!loading&&<Button variant="outline" onClick={refresh}>Retry MPTS access</Button>}
  </OwnerPanel>
  <OwnerPanel id="preparation"><OwnerEventPreparation id={5}/></OwnerPanel>
  {state&&<>
   <MptsReportManagement client={client} endsAt={state.endsAt} onChanged={refresh} ownerWorkspace/>
   <OwnerPanel id="registrants"><section className="mt-8">
    <h2 className="font-display text-2xl">Published MPTS registrants</h2>
    {loading?<p role="status">Loading MPTS registrants…</p>:rows===null?<p>No registration snapshot is available.</p>:rows.length?<GuestTable rows={rows}/>:<p>The published report has zero registrants.</p>}
   </section></OwnerPanel>
   <OwnerPanel id="marketing"><MarketingDownloads files={[]} eventName="MPTS Reception 2027" gallery={media('gallery')} marketing={media('marketing')}/></OwnerPanel>
   <OwnerPanel id="reports"><section className="mt-8">
    <h2 className="font-display text-2xl">Registration report</h2>
    <Button variant="outline" className="mt-3" disabled={exporting||loading||rows===null} onClick={()=>void download()}>{exporting?'Preparing CSV…':'Download MPTS registrants CSV'}</Button>
    {exportError&&<p role="alert" className="mt-3 text-amber-200">{exportError}</p>}
   </section><OwnerGenderRepresentation client={client} scope="mpts-reception-2027"/></OwnerPanel>
  </>}
 </>;
}
