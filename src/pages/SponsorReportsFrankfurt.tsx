import CommunicationPreferences from "@/components/shared/CommunicationPreferences";
import { isEventHubStaging } from "@/lib/event-hub-backend";
import {isEventHubRehearsalReady} from '@/lib/event-hub-backend';
import '@/components/shared/eventhub-mobile.css';
import EventHubLanding from '@/components/shared/EventHubLanding';
import PartnerEmailSignIn from '@/components/shared/PartnerEmailSignIn';
import {portalDestination,type PortalDestination} from '@/lib/sponsor-reports/access-routing';
import SponsorReportFrankfurtOwner from './SponsorReportFrankfurtOwner';
import {Link} from 'react-router-dom';
import {portalTerms as terms} from '@/lib/sponsor-reports/portal-terms';
import SponsorPortalWelcome from '@/components/shared/SponsorPortalWelcome';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import Header from '@/components/layout/Header';
import SponsorPortalFooter from '@/components/shared/SponsorPortalFooter';
import OffAirPanelRecordings from '@/components/shared/OffAirPanelRecordings';
import SponsorReportDashboard from '@/components/shared/SponsorReportDashboard';
import {Button} from '@/components/ui/button';
import {FrankfurtSponsorClient,type SponsorState} from '@/lib/sponsor-reports/supabase-connection';

export default function SponsorReportsFrankfurt(){
 const client=useRef(new FrankfurtSponsorClient()).current;
 const [linkedSponsor]=useState(()=>new URLSearchParams(window.location.search).get('partner')??new URLSearchParams(window.location.search).get('sponsor')??'');
 const [sponsor,setSponsor]=useState(linkedSponsor);
 const validSponsor=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(linkedSponsor);
 const [state,setState]=useState<SponsorState|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[agreed,setAgreed]=useState(false),[usePassword,setUsePassword]=useState(true),[codeBusy,setCodeBusy]=useState(false);
 const [ownerDestination,setOwnerDestination]=useState<Extract<PortalDestination,{kind:'owner'}>|null>(null);
 async function logout(){setState(null);setAgreed(false);try{await client.signOut();}catch{setError('Signed out on this page. The server session will expire automatically.');}}
 useEffect(()=>{let timer:ReturnType<typeof setTimeout>;const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>void logout(),30*60*1000);};reset();window.addEventListener('pointerdown',reset);window.addEventListener('keydown',reset);return()=>{clearTimeout(timer);window.removeEventListener('pointerdown',reset);window.removeEventListener('keydown',reset);};},[]);
 // Recheck entitlement regularly; clear any displayed records on expiry/revocation or connection failure.
 useEffect(()=>{if(!state)return;const timer=setInterval(()=>{void client.sponsorState(sponsor).then(setState).catch(()=>{setState(null);setError('Access could not be verified. Please sign in again.');void client.signOut();});},60000);return()=>clearInterval(timer);},[!!state,sponsor]);
 async function openReport(){const destination=await portalDestination(client);if(destination.kind==='owner'){setOwnerDestination(destination);return;}let target=linkedSponsor;if(!validSponsor){const access=await client.partnerAccess();if(access.length!==1)throw new Error(access.length?'Use your event-specific link to choose a partner.':'This account does not have current event access. Please contact us.');target=access[0].sponsorId;}const report=await client.sponsorState(target);setSponsor(target);setState(report);}
 async function login(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);setError('');try{await client.signIn(String(f.get('email')),String(f.get('password')));await openReport();}catch(e){await client.signOut().catch(()=>{});setError(e instanceof Error?e.message:'Sign-in unavailable.');}finally{setBusy(false);}}
 useEffect(()=>{setAgreed(false);},[state?.termsVersion]);
 async function accept(){if(!state)return;setBusy(true);setError('');try{setState(await client.accept(sponsor,state.termsVersion,agreed));}catch(e){setState(null);setError(e instanceof Error?e.message:'Terms could not be saved. Please sign in again.');}finally{setBusy(false);}}
 if(ownerDestination)return <SponsorReportFrankfurtOwner initialClient={client} initialState={ownerDestination.state}/>;
 if(!state)return <div className="eventhub-mobile min-h-screen bg-[#0a1b23] text-white">
  <Header/>
  <main id="main-content" className="site-header-clearance">
   {error&&!usePassword&&<p role="alert" className="site-container px-4 pt-3 text-sm text-red-200">{error}</p>}
   <EventHubLanding passwordMode={usePassword} busy={busy||codeBusy} onModeChange={password=>{setError('');setUsePassword(password);}}>
    {usePassword?<form onSubmit={login} className="eventhub-auth-fields space-y-3" aria-busy={busy}>
     <h2 className="font-display text-2xl font-light">Sign in</h2>
     <p className="text-sm text-white/75">Welcome back. Sign in to access your events.</p>
     <label className="block text-sm">Email address<input name="email" type="email" required autoComplete="username" disabled={busy} className="mt-2 block w-full rounded border border-white/25 bg-transparent p-3"/></label>
     <label className="block text-sm">Password<input name="password" type="password" required autoComplete="current-password" disabled={busy} className="mt-2 block w-full rounded border border-white/25 bg-transparent p-3"/></label>
     {error&&<p role="alert" className="text-sm text-red-200">{error}</p>}
     <Button variant="brand" className="w-full" disabled={busy}>{busy?'Signing in…':'Sign in'}</Button>
     <Link className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4" to={validSponsor?`/eventhub/partner-password-reset?partner=${encodeURIComponent(linkedSponsor)}`:'/eventhub/partner-password-reset'}>Forgot your password?</Link>
    </form>:<PartnerEmailSignIn client={client} onSignedIn={openReport} embedded onBusyChange={setCodeBusy}/>}
   </EventHubLanding>
  </main>
  <SponsorPortalFooter/>
 </div>;
 return <div className="eventhub-mobile min-h-screen bg-[#0a1b23] text-white"><Header/><main id="main-content" className="site-header-clearance">
 {isEventHubStaging && <div className="site-container px-6"><CommunicationPreferences update={(choices, requestId) => client.communicationsPreferences(choices, requestId)} /></div>}
 <div className="border-y border-white/10 bg-[#10242e]"><div className="site-container flex items-center justify-between gap-4 px-6 py-4 text-sm"><p className="text-white/60">{state.sponsor}</p><button className="min-h-10 shrink-0 whitespace-nowrap underline underline-offset-4" onClick={()=>void logout()}>Sign out</button></div></div>
 <div className="site-container max-w-6xl px-6 py-12">{!state.accepted&&<><h1 className="font-display text-4xl font-light">Welcome to the Event Hub</h1><SponsorPortalWelcome showTitle={false}/></>}
 {error&&<p role="alert" className="mt-5 rounded border border-red-300 p-4 text-red-200">{error}</p>}
 <>{!state.accepted?<section className="mt-6 max-w-2xl rounded-xl border border-white/15 p-7"><h2 className="font-display text-2xl">OFF AIR communication terms</h2><ul className="my-6 list-disc space-y-3 pl-5 text-white/75">{terms.map(t=><li key={t}>{t}</li>)}</ul><p className="mb-4 text-sm text-white/50">Version {state.termsVersion}. Acceptance is recorded against your account.</p><label className="flex items-start gap-3"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/><span>I agree to use guest information only for communications directly related to OFF AIR and to follow these terms.</span></label><Button variant="brand" className="mt-6" disabled={!agreed||busy} onClick={()=>void accept()}>Continue to report</Button></section>:<SponsorReportDashboard representation={isEventHubRehearsalReady?{client,eventId:'off-air',sponsor}:undefined} panelRecordings={<OffAirPanelRecordings client={client} sponsor={sponsor}/>} attendance={{load:()=>client.attendance(sponsor),save:(guest,status)=>client.setAttendance(sponsor,guest,status)}} meeting={{load:()=>client.myMeetingInterests(sponsor),save:(guest,selected)=>client.setMeetingInterest(sponsor,guest,selected)}} report={state} loadDownload={()=>client.exportRegistrants(sponsor)} loadMarketing={file=>client.marketingFile(file)} marketing={{list:()=>client.marketingImages(sponsor),file:image=>client.galleryFile(image)}} gallery={{list:()=>client.gallery(sponsor),file:image=>client.galleryFile(image),upload:(file,caption)=>client.uploadGallery(file,caption,sponsor)}} loadEventbrite={()=>client.eventbrite(sponsor)}/>}</>
 </div></main><SponsorPortalFooter compact={!!state?.accepted}/></div>;
}
