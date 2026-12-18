import {useEffect,useRef,useState,type FormEvent,type Dispatch,type SetStateAction} from 'react';
import {Button} from '@/components/ui/button';
import PageSection from '@/components/shared/PageSection';
import {AttendeeReplayClient,type ReplayStatus} from '@/lib/insights/attendee-replay';
import questions from '@/content/offairReplayQuestions.json';
import {OffAirEventOverview,OffAirPanelProgramme} from './OffAirQuestionnaireContext';
import offAirLogo from '@/assets/off-air-logo-transparent.png';
const panels=[['the-debrief','The Debrief'],['ai-survival-guide','AI Survival Guide'],['faultline-futures','Faultline Futures']];
const input='mt-2 block w-full rounded border border-white/25 bg-[#102630] p-3';
const initial=()=>({fullName:'',ack:false,marketing:false,overall:-1,welcome:-1,safe:-1,feedback:'',friendSummary:'',values:[] as number[],topics:[] as number[],formats:[] as number[],channels:[] as number[],roles:[] as number[],topicsOther:'',formatsOther:''});
type Answers=ReturnType<typeof initial>;
type Multi='values'|'topics'|'formats'|'channels'|'roles';
function Questionnaire({a,set,step,setStep,email,setEmail,onSubmit,busy}:{a:Answers;set:Dispatch<SetStateAction<Answers>>;step:number;setStep:(n:number)=>void;email:string;setEmail:(v:string)=>void;onSubmit:()=>void;busy:boolean}){
 function update<K extends keyof Answers>(key:K,value:Answers[K]){set(prev=>({...prev,[key]:value}));}
 const radio=(key:'overall'|'welcome'|'safe',label:string,options:string[])=><fieldset className="space-y-2"><legend className="font-medium">{label}</legend>{options.map((option,i)=><label key={option} className="flex min-h-10 items-center gap-3"><input type="radio" required name={key} checked={a[key]===i} onChange={()=>update(key,i)}/>{option}</label>)}</fieldset>;
 const multi=(key:Multi,label:string,max=questions[key].length)=><fieldset className="space-y-2"><legend className="font-medium">{label}</legend><p className="text-xs text-white/65">Optional · select up to {max}</p>{questions[key].map((option,i)=><label key={option} className="flex min-h-10 items-center gap-3"><input type="checkbox" checked={a[key].includes(i)} disabled={!a[key].includes(i)&&a[key].length>=max} onChange={e=>update(key,e.target.checked?[...a[key],i]:a[key].filter(x=>x!==i))}/>{option}</label>)}{(key==='topics'||key==='formats')&&a[key].includes(questions[key].length-1)&&<label className="block">Please specify (optional)<input maxLength={240} className={input} value={a[key==='topics'?'topicsOther':'formatsOther']} onChange={e=>update(key==='topics'?'topicsOther':'formatsOther',e.target.value)}/></label>}</fieldset>;
 const sections=['Your OFF AIR experience','What matters to you','Areas of interest','Future Media Collective events','Staying connected','Complete your details'];
 return <form className="space-y-5 rounded-xl border border-white/15 p-5" onSubmit={e=>{e.preventDefault();if(busy)return;if(step<5)setStep(step+1);else onSubmit();}}>
  <p className="text-sm text-primary">Section {step+1} of 6</p><h3 className="font-display text-2xl">{sections[step]}</h3>
  {step===0&&<>{radio('overall','How would you rate your overall experience?',['Excellent','Very good','Good','Fair','Poor'])}{radio('welcome','I felt welcome and included among a diverse range of people and perspectives.',questions.agree)}{radio('safe','OFF AIR provided a safe space for open and honest conversations.',questions.agree)}<label className="block">Is there anything we could improve? (Optional)<textarea maxLength={1200} className={input} value={a.feedback} onChange={e=>update('feedback',e.target.value)}/></label><label className="block">If you were telling a friend what it was like to attend OFF AIR, what would you say in one sentence? (Optional)<textarea maxLength={500} className={input} value={a.friendSummary} onChange={e=>update('friendSummary',e.target.value)}/></label></>}
  {step===1&&multi('values','Which three things do you value most about Media Collective events?',3)}
  {step===2&&multi('topics','Which discussion topics would you most like us to explore?',3)}
  {step===3&&multi('formats','Which event formats interest you?')}
  {step===4&&<>{multi('channels','How would you like to be kept informed about future events?')}{multi('roles','Would you be interested in getting more involved with The Media Collective?')}</>}
  {step===5&&<><label className="block">Full name<input required maxLength={160} className={input} value={a.fullName} onChange={e=>update('fullName',e.target.value)}/></label><label className="block">Email used to attend OFF AIR<input type="email" required maxLength={254} autoComplete="email" className={input} value={email} onChange={e=>setEmail(e.target.value)}/></label><p className="text-sm text-white/70">After completing the questionnaire, verify this email to save your feedback and access the recordings. Your answers are not saved until verification succeeds.</p><p className="text-sm text-white/75">We use your responses to improve our events, understand audience interests and manage access to exclusive event content. Your individual responses remain confidential. Anonymised, aggregated findings may be shared with event partners and sponsors. For details about how Modula Media Ltd, operating as The Media Collective, uses, protects and retains your personal information, and your data protection rights, please read our <a className="text-primary underline" href="/privacy-policy#event-questionnaires" target="_blank" rel="noopener noreferrer">Privacy Policy</a>. Please avoid sharing sensitive personal details in written feedback.</p><label className="flex items-start gap-3"><input type="checkbox" required checked={a.ack} onChange={e=>update('ack',e.target.checked)}/>I acknowledge that I have read the privacy information above.</label><label className="flex items-start gap-3"><input type="checkbox" checked={a.marketing} onChange={e=>update('marketing',e.target.checked)}/>I would like to receive email updates, invitations and industry news from The Media Collective (optional).</label><p className="text-xs text-white/65">You can withdraw marketing consent at any time. Access to recordings does not require marketing consent. Leaving this box unticked does not change your existing preferences.</p></>}
  <div className="flex flex-wrap gap-3">{step>0&&<Button type="button" variant="outline" disabled={busy} onClick={()=>setStep(step-1)}>Back</Button>}<Button type="submit" variant="brand" disabled={busy}>{busy?'Saving…':step===5?'Complete questionnaire and verify email':'Continue'}</Button></div>
 </form>;
}
export function Panel({client,slug,title}:{client:AttendeeReplayClient;slug:string;title:string}){
 const [audio,setAudio]=useState('');const [transcript,setTranscript]=useState<string[]|null>(null);const [busy,setBusy]=useState('');const [error,setError]=useState('');const urls=useRef<string[]>([]);const mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;urls.current.forEach(URL.revokeObjectURL);urls.current=[];};},[]);
 async function open(format:'m4a'|'docx',read=false){
  if(busy)return;setBusy(format);setError('');
  try{
   const blob=await client.file(slug,format);if(!mounted.current)return;
   if(format==='docx'&&read){
    const {default:JSZip}=await import('jszip');const zip=await JSZip.loadAsync(blob);
    const xml=await zip.file('word/document.xml')?.async('string');if(!xml||xml.length>8_000_000)throw Error('Transcript cannot be displayed.');
    const doc=new DOMParser().parseFromString(xml,'application/xml');
    const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const paragraphs=Array.from(doc.getElementsByTagNameNS(ns,'p')).map(p=>Array.from(p.getElementsByTagNameNS(ns,'t')).map(t=>t.textContent??'').join('')).filter(Boolean);
    if(!paragraphs.length)throw Error('Transcript cannot be displayed.');if(mounted.current)setTranscript(paragraphs);return;
   }
   const url=URL.createObjectURL(blob);urls.current.push(url);
   if(format==='m4a')setAudio(url);
   else{const a=document.createElement('a');a.href=url;a.download=slug+'.docx';a.click();}
  }catch{if(mounted.current)setError('The file could not be opened. Try again or sign in again.');}
  finally{if(mounted.current)setBusy('');}
 }
 return <div className="space-y-4 border-t border-white/15 pt-4" aria-label={title+' recordings'}>
 {audio?<audio aria-label={'Recording of '+title} controls preload="metadata" src={audio} className="w-full" onError={()=>{setAudio('');setError('Playback unavailable. Try loading the recording again.');}}/>:<Button variant="brand" disabled={!!busy} onClick={()=>void open('m4a')}>{busy==='m4a'?'Loading recording…':'Listen to panel'}</Button>}
 <div className="flex flex-wrap gap-3"><Button variant="outline" disabled={!!busy} onClick={()=>transcript?setTranscript(null):void open('docx',true)}>{transcript?'Hide transcript':busy==='docx'?'Opening transcript…':'Read transcript'}</Button><Button variant="outline" disabled={!!busy} onClick={()=>void open('docx')}>Download transcript (Word)</Button></div>
 {transcript&&<div tabIndex={0} aria-label={title+' transcript'} className="max-h-[28rem] space-y-3 overflow-auto rounded border border-white/15 p-4 text-sm leading-relaxed">{transcript.map((p,i)=><p key={i}>{p}</p>)}</div>}
 {error&&<p role="alert" className="text-amber-200">{error}</p>}</div>;
}
export default function AttendeeReplay(){
 const client=useRef(new AttendeeReplayClient()).current;
 const requested=typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('offair-survey')==='1';
 const [checked,setChecked]=useState(false);const contentHeading=useRef<HTMLHeadingElement>(null);
 const [answers,setAnswers]=useState(initial);const [step,setStep]=useState(0);const [mode,setMode]=useState<'survey'|'verify'|'returning'>('survey');const [message,setMessage]=useState('');
 const [available,setAvailable]=useState(false);const [email,setEmail]=useState('');const [code,setCode]=useState('');const [sent,setSent]=useState(false);const [status,setStatus]=useState<ReplayStatus|null>(null);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 useEffect(()=>{let active=true;client.available().then(v=>{if(active)setAvailable(v);}).catch(()=>{}).finally(()=>{if(active)setChecked(true);});return()=>{active=false;client.clear();};},[client]);
 async function run(action:()=>Promise<void>){if(busy)return;setBusy(true);setError('');try{await action();}catch{setError('We could not verify or save your request. Please try again.');}finally{setBusy(false);}}
 function reset(){client.clear();setStatus(null);setSent(false);setCode('');setEmail('');setError('');setMessage('');setAnswers(initial());setStep(0);setMode('survey');}
 function editAnswers(){client.clear();setStatus(null);setSent(false);setCode('');setError('');setMessage('');setMode('survey');}
 async function saveVerified(){const result=await client.submit(answers);setStatus(result);if(result.eligible&&result.completed){setAnswers(initial());setMessage('');}}
 function beginVerification(){setMode('verify');setMessage('');setStatus(null);setSent(false);setCode('');client.clear();void run(async()=>{await client.code(email.trim());setSent(true);});}
 async function verifyOrSend(){if(!sent){await client.code(email.trim());setSent(true);return;}const result=await client.verify(email.trim(),code.trim());setStatus(result);if(!result.eligible)return;if(result.completed){setAnswers(initial());return;}if(mode==='verify'){await saveVerified();return;}client.clear();setStatus(null);setSent(false);setCode('');setMode('survey');setMessage('Please complete the questionnaire first. You can then verify your email to access the recordings.');}
 const unlocked=!!(status?.eligible&&status.completed);
 useEffect(()=>{if(unlocked)requestAnimationFrame(()=>{contentHeading.current?.focus({preventScroll:true});contentHeading.current?.scrollIntoView({block:'start'});});},[unlocked]);
 useEffect(()=>{if(requested&&checked&&window.location.hash==='#off-air-replay')requestAnimationFrame(()=>document.getElementById('off-air-replay')?.scrollIntoView({block:'start'}));},[requested,checked]);
 if(!available&&!requested)return null;
 if(!available)return <PageSection id="off-air-replay" className="scroll-mt-28 lg:scroll-mt-48 border-t border-white/10 site-section-compact"><h2 className="site-heading">OFF AIR — listen again</h2><p role="status" className="mt-4 text-white/80">{checked?'Attendee questionnaire and recordings are not open yet.':'Checking attendee access…'}</p></PageSection>;
 return <PageSection id="off-air-replay" className="scroll-mt-28 lg:scroll-mt-48 !py-5 md:!py-8" containerClassName={unlocked?'':'max-w-4xl'}><div className="space-y-4">
 {!unlocked&&<div className="flex items-center gap-4"><img src={offAirLogo} alt="OFF AIR" className="w-24 shrink-0 object-contain sm:w-32"/><div><h1 className="font-display text-2xl sm:text-3xl">OFF AIR questionnaire</h1><p className="mt-1 text-sm text-white/80">Share your feedback, then verify your email to access the recordings.</p></div></div>}
 {message&&<p role="status" className="text-white/80">{message}</p>}
 {mode==='survey'&&!(status?.eligible&&status.completed)&&<>
 <Questionnaire a={answers} set={setAnswers} step={step} setStep={setStep} email={email} setEmail={setEmail} busy={busy} onSubmit={beginVerification}/>
 <Button variant="outline" disabled={busy} onClick={()=>{setMode('returning');setError('');setMessage('');setStatus(null);setSent(false);setCode('');}}>Already completed? Sign in to recordings</Button>
 </>}
 {mode!=='survey'&&!status&&<form className="max-w-xl space-y-4" onSubmit={(e:FormEvent)=>{e.preventDefault();void run(verifyOrSend);}}>
 <h3 className="font-display text-xl">{mode==='verify'?'Questionnaire completed — verify your email':'Sign in to recordings'}</h3>
 <p className="text-sm text-white/70">{mode==='verify'?'Your answers are ready. Verify your email to save them and unlock the recordings.':'Use the email address you used to attend OFF AIR.'} Read our <a className="text-primary underline" href="/privacy-policy#event-questionnaires" target="_blank" rel="noopener noreferrer">privacy policy</a>.</p>
 <label className="block">Email used to attend OFF AIR<input type="email" required maxLength={254} autoComplete="email" disabled={sent||busy||mode==='verify'} value={email} onChange={e=>setEmail(e.target.value)} className={input}/></label>
 {sent&&<><p className="text-sm text-white/70">If your email is eligible, a verification code will be sent. Enter the code below.</p><label className="block">Email verification code<input required inputMode="numeric" pattern="[0-9]{6,8}" autoComplete="one-time-code" maxLength={8} value={code} onChange={e=>setCode(e.target.value)} className={input}/></label></>}
 <div className="flex flex-wrap gap-3"><Button type="submit" variant="brand" disabled={busy}>{busy?'Checking…':sent?'Verify email':'Send verification code'}</Button>{sent&&<Button type="button" variant="outline" disabled={busy} onClick={()=>void run(async()=>{await client.code(email.trim());setCode('');})}>Resend code</Button>}<Button type="button" variant="outline" disabled={busy} onClick={editAnswers}>{mode==='verify'?'Edit questionnaire or email':'Back to questionnaire'}</Button></div></form>}
 {status&&!status.eligible&&<><p role="status">We could not verify attendance for this email address. Contact The Media Collective if you attended using a different email.</p><Button variant="outline" disabled={busy} onClick={editAnswers}>Edit questionnaire or email</Button></>}
 {mode==='verify'&&status?.eligible&&!status.completed&&<div className="space-y-3"><p role="status">Your email is verified. Your answers have not yet been saved.</p><Button variant="brand" disabled={busy} onClick={()=>void run(saveVerified)}>Retry saving feedback</Button><Button variant="outline" disabled={busy} onClick={editAnswers}>Edit questionnaire or email</Button></div>}
 {unlocked&&<>
 <h1 ref={contentHeading} tabIndex={-1} className="site-heading scroll-mt-32 lg:scroll-mt-48">OFF AIR — listen again</h1>
 <p role="status" className="text-primary">Questionnaire completed. Your attendee access is unlocked.</p>
 <OffAirEventOverview/>
 <OffAirPanelProgramme renderRecording={(title)=>{const panel=panels.find(([,name])=>name===title);return panel&&status?.panels.includes(panel[0])?<Panel key={panel[0]} slug={panel[0]} title={title} client={client}/>:<p className="text-sm text-white/60">Recording not currently available.</p>;}}/>
 <Button variant="outline" disabled={busy} onClick={reset}>Sign out of attendee access</Button>
 </>}{error&&<p role="alert" className="text-amber-200">{error}</p>}
 </div></PageSection>;
}
