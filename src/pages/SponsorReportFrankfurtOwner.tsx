import OwnerAudienceExplorer from '@/components/shared/OwnerAudienceExplorer';
import OwnerCommercial from '@/components/shared/OwnerCommercial';
import ControlCentre from '@/components/shared/ControlCentre';
import OwnerGenderRepresentation from '@/components/shared/OwnerGenderRepresentation';
import {isEventHubRehearsalReady,isEventHubStaging} from '@/lib/event-hub-backend';
import OwnerQuestionnaireResults from '@/components/shared/OwnerQuestionnaireResults';
import OwnerOffAirAttendance from '@/components/shared/OwnerOffAirAttendance';
import OwnerAnonymisedDemo from '@/components/shared/OwnerAnonymisedDemo';
import {OwnerPanel,type OwnerDashboardMetrics,type OwnerEventScope} from '@/components/shared/OwnerWorkspace';
import {MptsOwnerWorkspace} from '@/components/shared/MptsReportManagement';
import OwnerWalkIns from '@/components/walk-in/OwnerWalkIns';
import OwnerRegistrantDownload from '@/components/shared/OwnerRegistrantDownload';
import OwnerMeetingInterests from '@/components/shared/OwnerMeetingInterests';
import RegistrationDeleteButton from '@/components/shared/RegistrationDeleteButton';
import OwnerOfflineReport from '@/components/shared/OwnerOfflineReport';
import OwnerAppInstall from '@/components/shared/OwnerAppInstall';
import OwnerTaxonomy from '@/components/insights/OwnerTaxonomy';
import OwnerInsights from '@/components/insights/OwnerInsights';
import OwnerSpeakers from '@/components/speakers/OwnerSpeakers';
import OffAirPanelRecordings from '@/components/shared/OffAirPanelRecordings';
import MarketingDownloads from '@/components/shared/MarketingDownloads';
import OwnerRecoveryBackup from '@/components/shared/OwnerRecoveryBackup';
import OwnerMfaGate from '@/components/shared/OwnerMfaGate';
import SponsorGuestEditor from '@/components/shared/SponsorGuestEditor';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import OwnerOffAirUpdate from '@/components/shared/OwnerOffAirUpdate';
import OwnerInvitationRequests from '@/components/shared/OwnerInvitationRequests';
import OwnerSponsorPreview from '@/components/shared/OwnerSponsorPreview';
import RegistrationLinkDialog from '@/components/shared/RegistrationLinkDialog';
import SponsorManager from '@/components/shared/SponsorManager';
import Header from '@/components/layout/Header';
import SponsorPortalFooter from '@/components/shared/SponsorPortalFooter';
import { Button } from '@/components/ui/button';
import SponsorReportUploadPreview from './SponsorReportUploadPreview';
import { FrankfurtOwnerClient, type OwnerState } from '@/lib/sponsor-reports/supabase-connection';
import {currentReport} from '@/lib/sponsor-reports/report-versions';
import type { Guest } from '@/lib/sponsor-reports/enriched-review';
export default function SponsorReportFrankfurtOwner({initialClient,initialState}:{initialClient?:FrankfurtOwnerClient;initialState?:OwnerState}={}){
 const [event,setEvent]=useState<OwnerEventScope>('off-air');
 const selectedEvent=useRef<OwnerEventScope>('off-air');
 function selectEvent(next:OwnerEventScope){selectedEvent.current=next;setEvent(next);}
 const [showSponsor,setShowSponsor]=useState(false);
 const [showDemo,setShowDemo]=useState(false);
 const [enriching,setEnriching]=useState<Guest|null>(null);
 const client=useRef(initialClient??new FrankfurtOwnerClient()).current;
 const [state,setState]=useState<OwnerState|null>(initialState??null),[signedIn,setSignedIn]=useState(initialClient?.isSignedIn()??false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [controlCentre,setControlCentre]=useState(false);
 useEffect(()=>{
  setControlCentre(false);
  if (!state || !isEventHubRehearsalReady) return;
  let active=true;
  client.controlCentreAccess().then(mode=>{if(active)setControlCentre(mode!==null);}).catch(()=>{});
  return()=>{active=false;};
 },[client,state]);
 async function signOut(){try{await client.signOut();}finally{selectEvent('off-air');setSyncMessage('');setUndoLink(null);setState(null);setSignedIn(false);}}
 useEffect(()=>{let timer:ReturnType<typeof setTimeout>;const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>void signOut(),30*60*1000);};reset();window.addEventListener('pointerdown',reset);window.addEventListener('keydown',reset);return()=>{clearTimeout(timer);window.removeEventListener('pointerdown',reset);window.removeEventListener('keydown',reset);};},[]);
 async function login(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);setError('');try{await client.signIn(String(f.get('email')),String(f.get('password')));setSignedIn(true);}catch(e){setSignedIn(client.isSignedIn());setError(e instanceof Error?e.message:'Sign-in unavailable.');}finally{setBusy(false);}}
 async function enrichGuest(row:Guest){
   const latest=await client.state();
   const rows=currentReport(latest.versions,latest.current)?.rows??[];
   const name=(g:Guest)=>`${g.firstName.trim()} ${g.lastName.trim()}`.replace(/\s+/g,' ').toLowerCase();
   if(rows.some(g=>(row.attendeeId&&g.attendeeId===row.attendeeId)||(row.email&&g.email.trim().toLowerCase()===row.email.trim().toLowerCase())||name(g)===name(row)))throw new Error('This guest is already in the enriched report. Close this editor and refresh the comparison.');
   const next=await client.publish([...rows,{...row,sourceRow:rows.length+2}],`Enriched Eventbrite guest: ${row.firstName} ${row.lastName}`,latest.current);
   setState(next);setEnriching(null);await compare();setSyncMessage(`${row.firstName} ${row.lastName} saved to the enriched report and removed from new registrations.`);
 }
 async function publish(rows:Guest[],name:string){const next=await client.publish(rows,name,state!.current);setState(next);return next.versions;}
 const [linking,setLinking]=useState<string|null>(null),[undoLink,setUndoLink]=useState<{registration:string;guest:Guest}|null>(null);
 const [offAirWrites,setOffAirWrites]=useState(0);
 async function trackOffAirWrite(write:()=>Promise<void>){
  if(selectedEvent.current!=='off-air')return;
  setOffAirWrites(count=>count+1);
  try{await write();}finally{setOffAirWrites(count=>count-1);}
 }
 async function linkExisting(guest:Guest){
  if(linking===null||!pending)return;
  const registration=linking;
  await trackOffAirWrite(async()=>{
   await client.linkRegistration(registration,guest);setUndoLink({registration,guest});
   await compare();setLinking(null);setSyncMessage('Linked to the existing enriched guest. Both original records are unchanged.');
  });
 }
 async function undoExisting(){
  if(!undoLink)return;
  const {registration,guest}=undoLink;
  try{await trackOffAirWrite(async()=>{await client.linkRegistration(registration,guest,true);setUndoLink(null);await compare();setSyncMessage('Link undone.');});}
  catch(e){setSyncMessage(e instanceof Error?e.message:'Undo failed.');}
 }
 const [pending,setPending]=useState<Awaited<ReturnType<FrankfurtOwnerClient['unenriched']>>|null>(null);
 const [comparisonError,setComparisonError]=useState(false);
 const comparisonRequest=useRef(0);
 async function compare(){
  if(selectedEvent.current!=='off-air')return;
  const request=++comparisonRequest.current;
  try{
   const report=await client.unenriched();
   if(selectedEvent.current==='off-air'&&request===comparisonRequest.current){setPending(report);setComparisonError(false);}
  }catch{
   if(selectedEvent.current==='off-air'&&request===comparisonRequest.current){setPending(null);setComparisonError(true);}
  }
 }
 useEffect(()=>{
  if(!state||event!=='off-air')return;
  void compare();
  const timer=setInterval(()=>void compare(),60000);
  return()=>{comparisonRequest.current++;clearInterval(timer);};
 },[state?.current,event]);
 const [syncMessage,setSyncMessage]=useState(''),[syncBusy,setSyncBusy]=useState(false);
 async function syncEventbrite(){if(isEventHubStaging)return;setSyncBusy(true);setSyncMessage('');try{const result=await client.syncEventbrite();await compare();setSyncMessage(`${result.count} original Eventbrite registrations ${result.unchanged?'already up to date':'saved'}. The enriched report is unchanged.`);}catch(e){setSyncMessage(e instanceof Error?e.message:'Sync failed.');}finally{setSyncBusy(false);}}
 async function deleteRegistration(id:string,deleted:boolean){
  await trackOffAirWrite(async()=>{
   await client.deleteRegistration(id,deleted);await compare();
   setSyncMessage(deleted?'Registration deleted from report. Restore it under Deleted registrations. The Eventbrite ticket is unchanged.':'Registration restored. Existing enrichment matching still applies.');
  });
 }
 async function restore(v:number){const next=await client.restore(v,state!.current);setState(next);return next.versions;}
 const commercial=isEventHubRehearsalReady&&window.location.hostname==='staging.mediacollective.events';
 const [dashboard,setDashboard]=useState<Omit<OwnerDashboardMetrics,'registrations'|'registrationReview'>>({attendance:null,attendanceStatus:'unavailable',sponsors:null,invitations:null,accessSetup:null,refreshedAt:null,loading:true});
 const dashboardRequest=useRef(0);
 async function refreshDashboard(){
  const request=++dashboardRequest.current;
  setDashboard(previous=>({...previous,loading:true}));
  const [attendance,sponsors,invitations,access]=await Promise.allSettled([
   client.attendance(),
   commercial?client.commercialList():Promise.resolve(null),
   client.invitations(),
   client.sponsors()
  ]);
  if(request!==dashboardRequest.current)return;
  const report=attendance.status==='fulfilled'?attendance.value:null;
  const register=sponsors.status==='fulfilled'?sponsors.value:null;
  const requests=invitations.status==='fulfilled'?invitations.value:null;
  const accounts=access.status==='fulfilled'?access.value:null;
  setDashboard({
   attendance:report&&report.reportStatus!=='unavailable'&&report.statuses?Object.values(report.statuses).filter(status=>status==='attended').length:null,
   attendanceStatus:report?.reportStatus??'status not supplied',
   sponsors:register&&Array.isArray(register.sponsorships)?new Set(register.sponsorships.filter(row=>row.event_id==='off-air').map(row=>row.account_id)).size:null,
   invitations:Array.isArray(requests?.websiteRows)?requests.websiteRows.filter(row=>row.status==='Requested').length:null,
   accessSetup:Array.isArray(accounts)?accounts.filter(row=>row.active&&!row.deletedAt&&!row.confirmed).length:null,
   refreshedAt:new Date().toISOString(),loading:false
  });
 }
 useEffect(()=>{
  if(!state||event!=='off-air')return;
  void refreshDashboard();
  return()=>{dashboardRequest.current++;};
 },[state?.current,!!state,commercial,event]);
 const dashboardMetrics:OwnerDashboardMetrics={...dashboard,registrations:pending?.syncedAt&&!comparisonError?pending.rawCount:null,registrationReview:pending?.syncedAt&&!comparisonError?pending.rows.length:null};

 if(state)return <SponsorReportUploadPreview rehearsal={isEventHubStaging} mptsContent={commercial?<MptsOwnerWorkspace client={client}/>:undefined} onEventChange={selectEvent} eventSwitchBlocked={!!enriching||linking!==null||showDemo||showSponsor||syncBusy||offAirWrites>0} dashboardMetrics={dashboardMetrics} onRefreshDashboard={()=>{void compare();void refreshDashboard();}} controlCentre={controlCentre} commercial={commercial} onViewDemo={()=>setShowDemo(true)} onViewSponsor={()=>setShowSponsor(true)} remoteBackend savedVersions={state.versions} currentRevision={state.current} onPublish={publish} onRestore={restore} onSignOut={()=>void signOut()} ownerContent={<>{commercial&&<OwnerPanel id="audience"><OwnerAudienceExplorer client={client}/></OwnerPanel>}{commercial&&<OwnerPanel id="commercial"><OwnerCommercial client={client}/></OwnerPanel>}{controlCentre&&<OwnerPanel id="control-centre"><ControlCentre client={client}/></OwnerPanel>}{window.location.hostname==="staging.mediacollective.events"&&<><OwnerPanel id="insights"><OwnerInsights client={client}/></OwnerPanel><OwnerPanel id="taxonomy"><OwnerTaxonomy client={client}/></OwnerPanel></>}<OwnerPanel id="speakers"><OwnerSpeakers client={client}/></OwnerPanel><OwnerPanel id="requests"><OwnerInvitationRequests client={client}/></OwnerPanel><OwnerPanel id="recovery"><OwnerRecoveryBackup client={client}/></OwnerPanel></>}
 eventContent={<>{isEventHubRehearsalReady&&<OwnerPanel id="reports"><OwnerGenderRepresentation client={client} scope="off-air"/></OwnerPanel>}<OwnerPanel id="reports">{isEventHubRehearsalReady&&<OwnerQuestionnaireResults client={client}/>}</OwnerPanel><OwnerPanel id="registrants">{isEventHubRehearsalReady&&<OwnerQuestionnaireResults client={client} completionOnly/>}<OwnerOffAirAttendance client={client}/><OwnerRegistrantDownload client={client}/></OwnerPanel><OwnerPanel id="preparation"><OwnerWalkIns client={client}/></OwnerPanel><OwnerPanel id="reports"><OwnerAppInstall/></OwnerPanel><OwnerPanel id="reports"><OwnerOfflineReport client={client}/></OwnerPanel><OwnerPanel id="partners"><OwnerOffAirUpdate client={client}/><SponsorManager client={client}/></OwnerPanel><OwnerPanel id="partners"><OwnerMeetingInterests client={client}/></OwnerPanel><OwnerPanel id="registrants"><section className="my-8 rounded-xl border border-white/15 p-6"><h2 className="font-display text-2xl">New Eventbrite registrations · Unenriched</h2><p className="my-3 text-sm text-white/60">{isEventHubStaging?'Live Eventbrite synchronisation is disabled in Rehearsal. Compare against the saved test snapshot when available.':'Eventbrite refreshes every 15 minutes. Compare registrations against the enriched list; manual corrections stay unchanged.'}</p><Button variant="brand" disabled={isEventHubStaging||syncBusy} onClick={()=>void syncEventbrite()}>{syncBusy?'Syncing…':'Sync Eventbrite'}</Button><Button variant="outline" className="ml-3" disabled={syncBusy} onClick={()=>void compare()}>Compare with enriched list</Button>{comparisonError?<p role="alert" className="mt-5">Registration comparison unavailable. Try again.</p>:!pending?<p role="status" className="mt-5">Loading comparison…</p>:!pending.syncedAt?<p className="mt-5">No registration snapshot is available.</p>:<div className="mt-5"><p>{pending.rawCount} {isEventHubStaging?'snapshot':'Eventbrite'} registrations · {state.current?pending.enrichedCount:'Unavailable'} enriched · <strong>{pending.rows.length} registrations to review</strong></p><p className="mt-2 text-sm text-white/60">Names already present in the enriched report are excluded from new registrations. This is a display filter; original records are preserved.</p><div className="mt-4 max-h-80 overflow-auto"><table className="w-full text-left text-sm"><thead><tr>{['Guest','Email','Company as submitted','Job title as submitted','Status','Action'].map(h=><th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{pending.rows.map((r,i)=><tr key={i} className="border-t border-white/15">{[`${r.firstName} ${r.lastName}`,r.email??'',r.company,r.jobTitle,r.status].map((v,j)=><td key={j} className="p-3">{v||'Not supplied'}{j===0&&currentReport(state.versions,state.current)?.rows.some(g=>`${g.firstName.trim()} ${g.lastName.trim()}`.toLowerCase()===`${r.firstName.trim()} ${r.lastName.trim()}`.toLowerCase())&&<span className="mt-1 block text-xs text-amber-200">Possible existing guest</span>}</td>)}<td className="p-3"><Button variant="brand" className="mb-2 mr-2" onClick={()=>setEnriching({firstName:r.firstName,lastName:r.lastName,email:r.email??'',company:r.company,jobTitle:r.jobTitle,linkedin:'',attendeeId:r.attendeeId,sourceRow:0})}>Enrich guest</Button><Button variant="outline" onClick={()=>setLinking(r.attendeeId)}>Already enriched</Button><RegistrationDeleteButton name={`${r.firstName} ${r.lastName}`} onDelete={()=>deleteRegistration(r.attendeeId,true)}/></td></tr>)}</tbody></table></div></div>}{!!pending?.deletedRows?.length&&<details className="mt-5 rounded border border-white/15 p-4"><summary className="cursor-pointer">Deleted registrations ({pending.deletedRows.length})</summary><p className="my-3 text-sm text-white/60">Removed from owner review and partner reports. Eventbrite originals are preserved; refreshes do not undo these deletions.</p>{pending.deletedRows.map(r=><div key={r.attendeeId} className="my-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3"><span>{r.firstName} {r.lastName} · {r.email}</span><Button variant="outline" onClick={()=>void deleteRegistration(r.attendeeId,false).catch(e=>setSyncMessage(e instanceof Error?e.message:"Restore failed."))}>Restore registration</Button></div>)}</details>}{syncMessage&&<p role="status" className="mt-4">{syncMessage} {undoLink&&<button className="ml-3 underline" onClick={()=>void undoExisting()}>Undo link</button>}</p>}{linking!==null&&pending?.rows.find(r=>r.attendeeId===linking)&&<RegistrationLinkDialog registration={pending.rows.find(r=>r.attendeeId===linking)!} guests={currentReport(state.versions,state.current)?.rows??[]} onLink={linkExisting} onClose={()=>setLinking(null)}/>}</section></OwnerPanel><OwnerPanel id="marketing"><OffAirPanelRecordings client={client}/><MarketingDownloads load={file=>client.marketingFile(file)} marketing={{list:()=>client.marketingImages(),file:image=>client.galleryFile(image),upload:(file,caption)=>client.uploadGallery(file,caption,undefined,true),remove:(image,remove)=>client.archiveGallery(image.id,remove)}} gallery={{list:()=>client.gallery(),file:image=>client.galleryFile(image),upload:(file,caption)=>client.uploadGallery(file,caption),remove:(image,remove)=>client.archiveGallery(image.id,remove)}}/></OwnerPanel>{enriching&&<SponsorGuestEditor guest={enriching} otherRows={currentReport(state.versions,state.current)?.rows??[]} saveLabel="Save and move to enriched" description="Add the guest’s company, job title and LinkedIn URL. Saving adds them to the enriched report and removes them from New registrations. Their original Eventbrite registration is preserved." onApply={enrichGuest} onClose={()=>setEnriching(null)}/>}{showDemo&&<OwnerAnonymisedDemo client={client} onClose={()=>setShowDemo(false)}/>} {showSponsor&&<OwnerSponsorPreview client={client} onClose={()=>setShowSponsor(false)}/>}</>}/>;
 return <div className="min-h-screen bg-background text-white"><Header/><main id="main-content" className="site-header-clearance"><div className="site-container max-w-xl px-6 py-14"><OwnerAppInstall/><p className="text-sm text-primary">OFF AIR partner portal · Owner access</p><h1 className="mt-4 font-display text-4xl font-light">Sign in to manage reports</h1><p className="mt-4 text-white/65">Use your portal account. Your Supabase dashboard login and database password are separate. Reports are private to your owner account. Partner access is restricted to explicitly authorised accounts.</p>{error&&<p role="alert" className="my-5 rounded border border-red-300 p-4 text-red-200">{error}</p>}{signedIn?<OwnerMfaGate client={client} onReady={async()=>setState(await client.state())} onSignOut={()=>void signOut()}/>:<form onSubmit={login} className="mt-8 space-y-5"><label className="block">Email<input name="email" type="email" defaultValue="chris@mediacollective.events" autoComplete="username" required className="mt-2 block w-full rounded border border-white/25 bg-white/5 p-3"/></label><label className="block">Password<input name="password" type="password" autoComplete="current-password" required className="mt-2 block w-full rounded border border-white/25 bg-white/5 p-3"/></label><Button variant="brand" disabled={busy}>Sign in</Button></form>}<p className="mt-6 text-xs text-white/45">Session tokens stay in memory and clear on reload. This page does not store passwords.</p></div></main><SponsorPortalFooter/></div>;
}
