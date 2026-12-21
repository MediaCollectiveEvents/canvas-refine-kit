import {useEffect,useRef,useState,type FormEvent} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {takeOffAirLink} from '@/lib/offair-access-link';
import {AttendeeReplayClient,type ReplayStatus} from '@/lib/insights/attendee-replay';
import {OffAirEventOverview,OffAirPanelProgramme} from '@/components/insights/OffAirQuestionnaireContext';
import {Panel} from '@/components/insights/AttendeeReplay';
import OffAirNextEventInterest from '@/components/insights/OffAirNextEventInterest';
import {mountApprovedQuestionnaire} from '@/components/insights/approvedOffAirQuestionnaire.js';
import approvedCss from '@/components/insights/approvedOffAirQuestionnaire.css?raw';
import logo from '@/staging/off-air-survey/media-collective.svg';
import offAirLogo from '@/assets/off-air-logo-transparent.png';
import Header from '@/components/layout/Header';
import Seo from '@/components/shared/Seo';
import PageSection from '@/components/shared/PageSection';
import {Button} from '@/components/ui/button';

const surveyPath='/off-air-survey/';
const contentPath='/off-air-survey/content/';
const panels=[['the-debrief','The Debrief'],['ai-survival-guide','AI Survival Guide'],['faultline-futures','Faultline Futures']];
type Draft=Parameters<AttendeeReplayClient['submit']>[0];
type FormApi={complete:()=>void;reset:()=>void};
export default function OffAirStandalone(){
 const client=useRef(new AttendeeReplayClient()).current;
 const navigate=useNavigate(),location=useLocation(),isContent=/^\/off-air-survey\/content\/?$/.test(location.pathname);
 const [ready,setReady]=useState(false),[open,setOpen]=useState(false),[pending,setPending]=useState<Draft|null>(null),[email,setEmail]=useState(''),[sent,setSent]=useState(false),[status,setStatus]=useState<ReplayStatus|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[confirmed,setConfirmed]=useState(false),[claim,setClaim]=useState<{request:string|null}|null>(null);
 const claimStarted=useRef(false),busyRef=useRef(false);
 const mount=useRef<HTMLDivElement>(null),form=useRef<FormApi|null>(null);
 const unlocked=!!(status?.eligible&&status.completed);
 const callbacks=useRef({complete:(a:Draft,e:string)=>{},returning:()=>{},content:()=>{}});
 callbacks.current={complete:(a,e)=>{if(!open){setError('The questionnaire is not open yet.');return;}setPending(a);setEmail(e);setSent(false);setStatus(null);setConfirmed(false);setError('');client.clear();void run(async()=>{await client.link(e,a);setPending(null);setConfirmed(true);form.current?.complete();});},returning:()=>{edit();navigate(contentPath);},content:()=>{edit();navigate(contentPath);}};
 useEffect(()=>{let active=true;client.available().then(v=>{if(active)setOpen(v);}).catch(()=>{}).finally(()=>{if(active)setReady(true);});return()=>{active=false;};},[client]);
 useEffect(()=>{const node=mount.current;if(!node||isContent||!open)return;const shadow=node.shadowRoot??node.attachShadow({mode:'open'});shadow.replaceChildren();const style=document.createElement('style');style.textContent=approvedCss;const app=document.createElement('div');shadow.append(style,app);form.current=mountApprovedQuestionnaire(app,{logo,offAirLogo,onComplete:(a:Draft,e:string)=>callbacks.current.complete(a,e),onReturning:()=>callbacks.current.returning(),onContent:()=>callbacks.current.content()});if(confirmed||unlocked)form.current?.complete();return()=>{form.current=null;shadow.replaceChildren();};},[isContent,open]);
 useEffect(()=>{
  if(!isContent||!ready||!open||busyRef.current)return;
  const link=takeOffAirLink();if(!link)return;
  claimStarted.current=true;setStatus(null);setSent(false);setClaim(null);client.clear();
  void run(async()=>{await client.redeem(link.token);setClaim({request:link.request});const result=await client.finalize(link.request);setStatus(result);setClaim(null);});
 },[isContent,ready,open,location.hash]);
 async function run(action:()=>Promise<void>){if(busyRef.current)return;busyRef.current=true;setBusy(true);setError('');try{await action();}catch{setError('We could not complete your request. Please try again or request a new access link.');}finally{busyRef.current=false;setBusy(false);}}
 function edit(){claimStarted.current=false;client.clear();setPending(null);setStatus(null);setSent(false);setError('');setConfirmed(false);setClaim(null);}
 function signOut(){edit();setEmail('');form.current?.reset();navigate(contentPath);}
 const verification=<div className="mx-auto max-w-xl space-y-4 px-6 py-8"><h1 className="font-display text-3xl">{pending?'Send your access link':sent?'Check your email':'Access OFF AIR recordings'}</h1>
 <p className="text-white/75">{sent?'If your email matches our attendee records, you will receive a personal link. If it has not arrived, check your junk folder and confirm that you used the address you registered with for OFF AIR. You can correct the address below and request another link.':pending?'We will email a personal link to confirm your feedback and access the recordings.':'Use the email address you registered with to request a personal access link.'}</p>
 <form className="space-y-4" onSubmit={(e:FormEvent)=>{e.preventDefault();void run(async()=>{await client.link(email.trim(),pending??undefined);if(pending){setPending(null);setConfirmed(true);form.current?.complete();}else setSent(true);});}}><label className="block">Email address<input className="mt-2 block w-full rounded border border-white/25 bg-[#122630] p-3" type="email" required maxLength={254} autoComplete="email" value={email} disabled={!!pending||busy} onChange={e=>setEmail(e.target.value)}/></label>
 <div className="flex flex-wrap gap-3"><Button type="submit" variant="brand" disabled={busy}>{busy?'Sending…':sent?'Send another link':'Send access link'}</Button><Button type="button" variant="outline" disabled={busy} onClick={()=>{edit();if(isContent)navigate(surveyPath);}}>Back to questionnaire</Button></div></form>
 <p className="text-sm text-white/70">Only verified attendees who have completed the questionnaire can access the recordings. <a className="text-primary underline" href="/privacy-policy#event-questionnaires" target="_blank" rel="noopener noreferrer">Privacy Policy</a></p>{error&&<p role="alert" className="text-amber-200">{error}</p>}</div>;
 // Staging-only visual review of already-public programme information.
 // This path deliberately never mounts a media player or calls the file gateway.
 const reviewPreview=isContent&&(import.meta.env.DEV||window.location.hostname==='staging.mediacollective.events')&&new URLSearchParams(location.search).get('preview')==='1';
 if(reviewPreview)return <div className="min-h-screen bg-background"><Seo title="OFF AIR — recordings page preview" noindex/><Header/><main id="main-content" tabIndex={-1} className="site-header-clearance"><PageSection className="site-section-compact"><div className="space-y-6"><p className="rounded-lg border border-white/20 p-3 text-sm text-white/75">Staging design preview · Recordings and transcripts are disabled.</p><OffAirEventOverview/><OffAirPanelProgramme renderRecording={()=> <div className="space-y-4 border-t border-white/15 pt-4"><Button variant="brand" disabled>Listen to panel</Button><div className="flex flex-wrap gap-3"><Button variant="outline" disabled>Read transcript</Button></div></div>}/></div></PageSection></main></div>;
 if(isContent)return <div className="min-h-screen bg-background"><Seo title="Revisit OFF AIR: The Unfiltered Future of Media" noindex/><Header/><main id="main-content" tabIndex={-1} className="site-header-clearance">{!ready||!open?<PageSection><h1 className="site-heading">Revisit OFF AIR: The Unfiltered Future of Media</h1><p role="status">{ready?'Attendee access is not open yet.':'Checking attendee access…'}</p></PageSection>:busy&&claimStarted.current&&!sent?<PageSection><h1 className="site-heading">Opening your OFF AIR recordings</h1><p role="status">Confirming your access…</p></PageSection>:claim?<PageSection><h1 className="site-heading">Confirm your feedback</h1><p role="alert">{error||'Your email is verified. Confirm your feedback to access the recordings.'}</p><Button onClick={()=>void run(async()=>{setStatus(await client.finalize(claim.request));setClaim(null);})}>Retry</Button><Button variant="outline" onClick={signOut}>Request another link</Button></PageSection>:unlocked?<PageSection className="site-section-compact"><div className="space-y-6"><OffAirEventOverview/><OffAirPanelProgramme renderRecording={title=>{const panel=panels.find(([,name])=>name===title);return panel&&status?.panels.includes(panel[0])?<Panel key={panel[0]} slug={panel[0]} title={title} client={client}/>:<p className="text-sm text-white/60">Recording not currently available.</p>;}}/><OffAirNextEventInterest client={client}/><Button variant="outline" onClick={signOut}>Sign out of attendee access</Button></div></PageSection>:status?.eligible&&!status.completed&&!pending?<PageSection className="site-section-compact"><div className="mx-auto max-w-xl space-y-4"><h1 className="site-heading">Revisit OFF AIR: The Unfiltered Future of Media</h1><h2 className="font-display text-2xl">Complete the questionnaire to unlock the recordings</h2><p className="text-white/80">Your attendance has been verified, but we have not received your completed questionnaire. Complete it to receive your personal access link.</p><div className="flex flex-wrap gap-3"><Button variant="brand" onClick={()=>{edit();navigate(surveyPath);}}>Complete questionnaire</Button><Button variant="outline" onClick={signOut}>Use a different email</Button></div></div></PageSection>:verification}</main></div>;
 return <div className="min-h-screen" style={{background:'#101d24'}}><Seo title="OFF AIR · Feedback questionnaire" noindex/>{!ready||!open?<div className="mx-auto max-w-3xl p-8"><h1 className="font-display text-3xl">OFF AIR questionnaire</h1><p role="status">{ready?'The questionnaire is not open yet.':'Checking questionnaire availability…'}</p></div>:<><div hidden={!!pending} ref={mount}/>{pending&&<><div className="mx-auto flex max-w-xl items-center gap-5 px-6 pt-6"><img src={logo} alt="The Media Collective" className="w-36"/><img src={offAirLogo} alt="OFF AIR" className="w-28"/></div>{verification}</>}{!pending&&error&&<p role="alert" className="mx-auto max-w-3xl px-6 text-amber-200">{error}</p>}</>}</div>;
}
