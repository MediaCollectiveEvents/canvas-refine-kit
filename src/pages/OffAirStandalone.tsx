import {useEffect,useRef,useState,type FormEvent} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {AttendeeReplayClient,type ReplayStatus} from '@/lib/insights/attendee-replay';
import {OffAirEventOverview,OffAirPanelProgramme} from '@/components/insights/OffAirQuestionnaireContext';
import {Panel} from '@/components/insights/AttendeeReplay';
import {mountApprovedQuestionnaire} from '@/components/insights/approvedOffAirQuestionnaire.js';
import approvedCss from '@/components/insights/approvedOffAirQuestionnaire.css?raw';
import logo from '@/staging/off-air-survey/media-collective.svg';
import offAirLogo from '@/assets/off-air-logo-transparent.png';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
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
 const [ready,setReady]=useState(false),[open,setOpen]=useState(false),[pending,setPending]=useState<Draft|null>(null),[email,setEmail]=useState(''),[code,setCode]=useState(''),[sent,setSent]=useState(false),[status,setStatus]=useState<ReplayStatus|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[confirmed,setConfirmed]=useState(false);
 const mount=useRef<HTMLDivElement>(null),form=useRef<FormApi|null>(null);
 const unlocked=!!(status?.eligible&&status.completed);
 const callbacks=useRef({complete:(a:Draft,e:string)=>{},returning:()=>{},content:()=>{}});
 callbacks.current={complete:(a,e)=>{if(!open){setError('The questionnaire is not open yet.');return;}setPending(a);setEmail(e);setCode('');setSent(false);setStatus(null);setConfirmed(false);setError('');client.clear();void run(async()=>{await client.code(e);setSent(true);});},returning:()=>{if(!unlocked){setPending(null);setEmail('');setCode('');setSent(false);setError('');setStatus(null);client.clear();}navigate(contentPath);},content:()=>navigate(contentPath)};
 useEffect(()=>{let active=true;client.available().then(v=>{if(active)setOpen(v);}).catch(()=>{}).finally(()=>{if(active)setReady(true);});return()=>{active=false;client.clear();};},[client]);
 useEffect(()=>{const node=mount.current;if(!node||isContent||!open)return;const shadow=node.shadowRoot??node.attachShadow({mode:'open'});shadow.replaceChildren();const style=document.createElement('style');style.textContent=approvedCss;const app=document.createElement('div');shadow.append(style,app);form.current=mountApprovedQuestionnaire(app,{logo,offAirLogo,onComplete:(a:Draft,e:string)=>callbacks.current.complete(a,e),onReturning:()=>callbacks.current.returning(),onContent:()=>callbacks.current.content()});if(confirmed||unlocked)form.current?.complete();return()=>{form.current=null;shadow.replaceChildren();};},[isContent,open]);
 async function run(action:()=>Promise<void>){if(busy)return;setBusy(true);setError('');try{await action();}catch{setError('We could not verify or save your request. Please try again.');}finally{setBusy(false);}}
 async function finish(draft:Draft){const result=await client.submit(draft);setStatus(result);if(result.eligible&&result.completed){setPending(null);setConfirmed(true);form.current?.complete();}}
 async function verify(){if(!sent){await client.code(email.trim());setSent(true);return;}const result=await client.verify(email.trim(),code.trim());setStatus(result);if(!result.eligible){setError('We could not verify attendance for this email. Please contact The Media Collective if you attended using a different email.');return;}if(result.completed){setPending(null);setConfirmed(true);form.current?.complete();return;}if(pending){await finish(pending);return;}client.clear();setStatus(null);setSent(false);setCode('');setError('Please complete the questionnaire first.');navigate(surveyPath);}
 function edit(){client.clear();setPending(null);setStatus(null);setSent(false);setCode('');setError('');setConfirmed(false);}
 function signOut(){edit();setEmail('');form.current?.reset();navigate(contentPath);}
 const verification=<div className="mx-auto max-w-xl space-y-4 px-6 py-8"><h1 className="font-display text-3xl">{pending?'Verify your email':'Sign in to recordings'}</h1><p className="text-white/75">{pending?'Your questionnaire is complete. Verify your email to save your feedback and unlock event content.':'Use the email address you used to attend OFF AIR.'}</p>
 <form className="space-y-4" onSubmit={(e:FormEvent)=>{e.preventDefault();void run(verify);}}><label className="block">Email address<input className="mt-2 block w-full rounded border border-white/25 bg-[#122630] p-3" type="email" required maxLength={254} autoComplete="email" value={email} disabled={!!pending||sent||busy} onChange={e=>setEmail(e.target.value)}/></label>
 {sent&&<label className="block">Email verification code<input className="mt-2 block w-full rounded border border-white/25 bg-[#122630] p-3" required inputMode="numeric" pattern="[0-9]{6,8}" autoComplete="one-time-code" maxLength={8} value={code} onChange={e=>setCode(e.target.value)}/></label>}
 <div className="flex flex-wrap gap-3">{!(status?.eligible&&!status.completed&&pending)&&<Button type="submit" variant="brand" disabled={busy}>{busy?'Checking…':sent?'Verify email':'Send verification code'}</Button>}{status?.eligible&&!status.completed&&pending&&<Button type="button" variant="brand" disabled={busy} onClick={()=>void run(()=>finish(pending))}>Retry saving feedback</Button>}{sent&&<Button type="button" variant="outline" disabled={busy} onClick={()=>void run(async()=>{await client.code(email.trim());setCode('');})}>Resend code</Button>}<Button type="button" variant="outline" disabled={busy} onClick={()=>{edit();if(isContent)navigate(surveyPath);}}>Back to questionnaire</Button></div></form>
 <p className="text-sm text-white/70">Only verified attendees who have completed the questionnaire can access the recordings. <a className="text-primary underline" href="/privacy-policy#event-questionnaires" target="_blank" rel="noopener noreferrer">Privacy Policy</a></p>{error&&<p role="alert" className="text-amber-200">{error}</p>}</div>;
 if(isContent)return <div className="min-h-screen bg-background"><Seo title="OFF AIR — listen again" noindex/><Header/><main id="main-content" tabIndex={-1} className="site-header-clearance">{!ready||!open?<PageSection><h1 className="site-heading">OFF AIR — listen again</h1><p role="status">{ready?'Attendee access is not open yet.':'Checking attendee access…'}</p></PageSection>:unlocked?<PageSection className="site-section-compact"><div className="space-y-6"><h1 className="site-heading">OFF AIR — listen again</h1><OffAirEventOverview/><OffAirPanelProgramme renderRecording={title=>{const panel=panels.find(([,name])=>name===title);return panel&&status?.panels.includes(panel[0])?<Panel key={panel[0]} slug={panel[0]} title={title} client={client}/>:<p className="text-sm text-white/60">Recording not currently available.</p>;}}/><Button variant="outline" onClick={signOut}>Sign out of attendee access</Button></div></PageSection>:verification}</main><Footer/></div>;
 return <div className="min-h-screen" style={{background:'#101d24'}}><Seo title="OFF AIR · Feedback questionnaire" noindex/>{!ready||!open?<div className="mx-auto max-w-3xl p-8"><h1 className="font-display text-3xl">OFF AIR questionnaire</h1><p role="status">{ready?'The questionnaire is not open yet.':'Checking questionnaire availability…'}</p></div>:<><div hidden={!!pending} ref={mount}/>{pending&&<><div className="mx-auto flex max-w-xl items-center gap-5 px-6 pt-6"><img src={logo} alt="The Media Collective" className="w-36"/><img src={offAirLogo} alt="OFF AIR" className="w-28"/></div>{verification}</>}{!pending&&error&&<p role="alert" className="mx-auto max-w-3xl px-6 text-amber-200">{error}</p>}</>}</div>;
}
