import {useEffect,useState} from 'react';
import {isEventHubRehearsalReady,projectUrl,publishableKey} from '@/lib/event-hub-backend';
import {normalizeBio,validateBio,validateDraft} from '@/lib/speakers/profiles';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Seo from '@/components/shared/Seo';
import InsightTaxonomyFields from '@/components/insights/InsightTaxonomyFields';
import InsightArticleBody from '@/components/insights/InsightArticleBody';
import SpeakerBioFields from '@/components/speakers/SpeakerBioFields';
import SpeakerBioCard from '@/components/speakers/SpeakerBioCard';
import {emptyBio,wordCount} from '@/lib/speakers/profiles';
import {getAllEvents} from '@/lib/events';
import {getEventParticipants} from '@/lib/eventParticipants';
import {getTaxonomy} from '@/lib/taxonomy';
import {Button} from '@/components/ui/button';

type Picture={src:string;caption:string;credit:string;alt:string;placement:'cover'|'inline'|'end';permission:boolean};
const field='mt-2 block w-full rounded-lg border border-white/20 bg-[#102630] p-3';
const topics=getTaxonomy().topics.filter(t=>t.active);
const categories=['Industry Analysis','Perspectives','Event Insights','Research & Intelligence','Community Stories'];
const minutes=(s:string)=>Math.max(1,Math.ceil(wordCount(s)/220));
async function picture(file:File,logo=false){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('Choose a JPEG, PNG or WebP up to 10 MB.');
 const url=URL.createObjectURL(file);
 try{const img=new Image();img.src=url;await img.decode();if(!img.width||!img.height||img.width*img.height>40000000)throw Error('Choose an image under 40 megapixels.');const ratio=Math.min(1,(logo?800:1600)/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image processing unavailable.');if(!logo){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);}ctx.drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL(logo?'image/png':'image/jpeg',0.85);}finally{URL.revokeObjectURL(url);}
}
const exampleBody='The media industry is facing a fundamental shift in how content is created, distributed and monetised.\n\n## Commercial outcomes before hype\n\nArtificial intelligence, cloud-native infrastructure and new distribution models create opportunities, but adoption alone is not a measure of success. Technology investment needs to address identifiable commercial and operational challenges.\n\n## The economics of streaming\n\nAs audiences become increasingly fragmented, media businesses must reconsider how they establish direct relationships with viewers and generate sustainable revenue.\n\nThe next phase of transformation should be measured by outcomes rather than announcements.';
type DraftData={relatedEventIds?:number[];profile:typeof emptyBio;logo:string;title:string;standfirst:string;body:string;category:string;series:string;selected:string[];keywordIds?:string[];keywords:string;quick:boolean;summary:string;images:Picture[];permission:boolean};
type Submission={id:string;draft:DraftData;revision:number;status:string;feedback:string};
async function privateCall(action:string,token:string,data:object={}):Promise<Submission>{
 if(!isEventHubRehearsalReady)throw Error('The isolated staging database is not ready.');
 const r=await fetch(projectUrl+'/rest/v1/rpc/insights_contributor',{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',headers:{apikey:publishableKey,'Content-Type':'application/json'},body:JSON.stringify({p_action:action,p_token:token,p_data:data})});
 if(!r.ok)throw Error('Invitation or submission rejected. Check the link, required fields, image sizes and whether a newer revision exists.');
 return r.json();
}
const events = getAllEvents();

function SubmissionEvents({ ids, onChange }: { ids: number[]; onChange?: (ids: number[]) => void }) {
 return <section className="space-y-3" aria-label="Related events">
  <h2 className="font-display text-2xl">Related events</h2>
  {onChange && <label className="block">Add a related event
   <select className={field} value="" disabled={ids.length >= 10} onChange={e=>{if(e.target.value)onChange([...ids,Number(e.target.value)]);}}>
    <option value="">Select an event</option>
    {events.filter(event=>!ids.includes(event.id)).map(event=><option key={event.id} value={event.id}>{event.title}</option>)}
   </select>
  </label>}
  {ids.map(id=>{
   const event=events.find(item=>item.id===id);
   const participants=event && getEventParticipants(event);
   const speakers=participants && [...new Set([...participants.speakers,...participants.panels.flatMap(panel=>panel.speakers)].map(person=>person.displayName))];
   const moderators=participants && [...new Set(participants.panels.flatMap(panel=>panel.moderator?.displayName ?? []))];
   const groups=participants && [
    ['Co-hosts', participants.coHosts.map(org=>org.name)], ['Media partners', participants.mediaPartners.map(org=>org.name)],
    ['Sponsors', participants.sponsors.map(org=>org.name)], ['Speakers', speakers], ['Moderators', moderators],
   ] as const;
   return <div key={id} className="rounded-lg border border-white/15 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
     <h3 className="font-semibold">{event?.title ?? `Event ${id}`}</h3>
     {onChange && <Button type="button" variant="outline" onClick={()=>onChange(ids.filter(value=>value!==id))}>Remove event</Button>}
    </div>
    {groups && groups.some(([,names])=>names?.length) && <dl className="mt-2 space-y-1 text-sm text-white/75">
     {groups.map(([label,names])=>names?.length ? <div key={label}><dt className="inline font-semibold">{label}</dt><dd className="ml-2 inline">{names.join(', ')}</dd></div> : null)}
    </dl>}
   </div>;
  })}
 </section>;
}

function consumeInvitation() {
 const next = new URLSearchParams(location.hash.slice(1)).get('key') ?? '';
 if(next) history.replaceState(null, '', location.pathname + location.search);
 return next;
}
export default function InsightsSubmit(){
 const [token,setToken]=useState(consumeInvitation);
 useEffect(()=>{
  const openInvitation=()=>{
   const next=consumeInvitation();
   if(next)setToken(next);
  };
  window.addEventListener('hashchange',openInvitation);
  return ()=>window.removeEventListener('hashchange',openInvitation);
 },[]);
 return <InsightsEditor key={token} token={token}/>;
}
function InsightsEditor({token}:{token:string}){
 const demo=!token&&new URLSearchParams(location.search).get('demo')==='tommy';
 const [remote,setRemote]=useState<Submission|null>(null);
 const locked=!!remote&&!['draft','changes_requested'].includes(remote.status);
 const [profile,setProfile]=useState({...emptyBio,name:'Tommy Flanagan',company:'Faultline'});
 const [relatedEventIds,setRelatedEventIds]=useState<number[]>(demo?[4]:[]);
 const [keywordIds,setKeywordIds]=useState<string[]>([]);
 const [editing,setEditing]=useState(false),[logo,setLogo]=useState(''),[title,setTitle]=useState('Beyond the hype: What will really shape the future of media?'),[standfirst,setStandfirst]=useState('Distinguishing genuine commercial opportunities from technology hype.'),[body,setBody]=useState(exampleBody),[category,setCategory]=useState(categories[0]),[series,setSeries]=useState('OFF AIR 2026'),[selected,setSelected]=useState<string[]>([]),[keywords,setKeywords]=useState(''),[quick,setQuick]=useState(true),[summary,setSummary]=useState('Prioritise measurable commercial outcomes. Build stronger audience relationships. Invest selectively in technology.'),[images,setImages]=useState<Picture[]>([]),[preview,setPreview]=useState(false),[mobile,setMobile]=useState(false),[permission,setPermission]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 useEffect(()=>{
  let current=true;
  if(demo)return;
  if(!/^[a-f0-9]{64}$/.test(token)){setError('A private contributor invitation is required.');return;}
  privateCall('get',token).then(r=>{
   if(!current)return;
   const d=r.draft;setProfile({...emptyBio,...d.profile});setLogo(d.logo);setTitle(d.title);setStandfirst(d.standfirst);
   setBody(d.body);setCategory(d.category);setSeries(d.series);setSelected(d.selected);setKeywordIds(d.keywordIds??[]);setKeywords(d.keywords);
   setRelatedEventIds([...new Set(d.relatedEventIds??[])]);setQuick(d.quick);setSummary(d.summary);setImages(d.images);setPermission(d.permission);setRemote(r);
  }).catch(e=>{if(current)setError(e.message);});
  return ()=>{current=false;};
 },[token,demo]);
 async function save(submit:boolean){if(demo){setMessage('Demonstration only — nothing sent.');return;}if(!remote||locked)return;setBusy(true);setError('');setMessage('');try{const clean=normalizeBio(profile);if(submit){validateBio(clean);if(quick&&wordCount(summary)>440)throw Error('Shorten the summary to 440 words or fewer.');if(!permission||!title.trim()||!standfirst.trim()||!body.trim()||(quick&&!summary.trim())||images.some(i=>!i.permission||!i.alt.trim()))throw Error('Complete the article, image alternative text and permissions.');}else validateDraft(clean);const draft={relatedEventIds,profile:clean,logo,title,standfirst,body,category,series,selected,keywordIds,keywords,quick,summary,images,permission};if(new Blob([JSON.stringify(draft)]).size>8000000)throw Error('The combined images and article exceed 8 MB. Remove or reduce an image.');const next=await privateCall(submit?'submit':'save',token,{draft,revision:remote.revision});setRemote(next);setMessage(submit?'Submitted for editorial review. Nothing published.':'Draft saved. Reopen your original invitation to continue.');}catch(e){setError(e instanceof Error?e.message:'Could not save.');}finally{setBusy(false);}}
 function update(i:number,p:Partial<Picture>){setImages(old=>old.map((v,j)=>i===j?{...v,...p}:v));}
 async function upload(file:File,kind:'logo'|'image',replaceIndex?:number){setBusy(true);setError('');try{const src=await picture(file,kind==='logo');if(kind==='logo')setLogo(src);else if(replaceIndex!==undefined)update(replaceIndex,{src,permission:false});else setImages(old=>old.length>=8?old:[...old,{src,caption:'',credit:'',alt:'',placement:old.some(x=>x.placement==='cover')?'inline':'cover',permission:false}]);}catch(e){setError(e instanceof Error?e.message:'Upload failed.');}finally{setBusy(false);}}
 function move(i:number,by:number){setImages(old=>{const a=[...old];if(i+by>=0&&i+by<a.length)[a[i],a[i+by]]=[a[i+by],a[i]];return a;});}
 function generate(){const clean=body.replace(/^## .*$/gm,'').replace(/\s+/g,' ').trim();setSummary((clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g)??[]).slice(0,3).join(' ').trim());}

 return <div className="min-h-screen bg-background text-white"><Seo title="Insights contributor preview — Staging" noindex/><Header/><main id="main-content" className="site-header-clearance"><div className="site-container max-w-4xl py-12 space-y-8"><p className="text-primary text-sm uppercase tracking-widest">Insights · Contributor portal</p><h1 className="font-display text-4xl font-light">Submit an article</h1>{demo?<p className="border border-primary/40 p-4 text-sm">Demonstration only. Tommy Flanagan example; biography and headshot not retrieved. Illustrative article, not his work.</p>:<p className="text-sm text-white/65">Private staging contributor access. Reopen your original invitation after closing or refreshing the page. No article is published automatically.</p>}{remote&&<p role="status">Status: {remote.status.replaceAll('_',' ')} {remote.feedback}</p>}{(demo||remote)&&<div className="flex flex-wrap gap-3"><Button variant={preview?'outline':'brand'} onClick={()=>setPreview(false)}>Submission form</Button><Button variant={preview?'brand':'outline'} onClick={()=>setPreview(true)}>Preview article</Button></div>}{error&&<p role="alert" className="text-red-300">{error}</p>}{message&&<p role="status" className="text-primary">{message}</p>}
 {(demo||remote)&&(preview||locked?<section className="space-y-5"><div className="flex gap-3"><Button variant={mobile?'outline':'brand'} onClick={()=>setMobile(false)}>Desktop</Button><Button variant={mobile?'brand':'outline'} onClick={()=>setMobile(true)}>Mobile</Button></div><article className={'mx-auto bg-[#101d24] p-5 md:p-8 space-y-6 '+(mobile?'max-w-[375px]':'max-w-3xl')}><p className="text-primary text-xs uppercase tracking-widest">{[series,category].filter(Boolean).join(' · ')}</p><h2 className="font-display text-3xl md:text-4xl font-light break-words">{title||'Article headline'}</h2><p className="text-slate-200">{standfirst}</p><p className="text-sm text-slate-300">{profile.name} · {profile.company} · {minutes(body)} min read</p><InsightArticleBody article={{slug:'preview',date:'',title,excerpt:standfirst,category,series,body,summary:quick?summary:'',profile,logo,images}}/></article>{relatedEventIds.length>0&&<SubmissionEvents ids={relatedEventIds}/>}<Button onClick={()=>setPreview(false)}>Return to editor</Button></section>:<form className="space-y-8" onSubmit={e=>{e.preventDefault();void save(true);}}>
 <section className="space-y-5 border-b border-white/15 pb-8"><div className="flex flex-wrap justify-between gap-3"><h2 className="font-display text-2xl">Contributor profile</h2><Button type="button" variant="outline" onClick={()=>setEditing(!editing)}>{editing?'Done':'Edit profile'}</Button></div><SpeakerBioCard profile={profile}/>{!profile.bio&&<p className="text-sm text-white/60">Add a biography and headshot under Edit profile.</p>}{editing&&<SpeakerBioFields value={profile} onChange={setProfile} onBusy={setBusy}/>}<label className="block">Company logo<input className={field} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{const f=e.currentTarget.files?.[0];if(f)void upload(f,'logo');e.currentTarget.value='';}}/></label>{logo&&<div><img src={logo} alt="Company logo preview" className="max-h-24 max-w-[180px] object-contain"/><Button type="button" variant="outline" onClick={()=>setLogo('')}>Remove logo</Button></div>}</section>
 <section className="space-y-5"><h2 className="font-display text-2xl">Article details</h2><label className="block">Headline<input className={field} value={title} maxLength={250} onChange={e=>setTitle(e.target.value)}/></label><label className="block">Category<select className={field} value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label className="block">Editorial series<input className={field} value={series} onChange={e=>setSeries(e.target.value)}/></label><label className="block">Standfirst<textarea className={field} rows={3} value={standfirst} onChange={e=>setStandfirst(e.target.value)}/></label><label className="block">Full article<textarea className={field} rows={12} value={body} onChange={e=>setBody(e.target.value)}/></label><p className="text-sm text-white/65">{wordCount(body)} words · {minutes(body)} min read · Use ## for headings and blank lines for paragraphs.</p></section>
 <section className="space-y-4 border-t border-white/15 pt-6"><h2 className="font-display text-2xl">Article imagery</h2><p className="text-sm text-white/65">Up to eight images, JPEG, PNG or WebP, 10 MB each. Recommended cover: 1600 × 900. Images retain their proportions.</p><label className="block border border-dashed border-white/30 p-5">Upload supporting image<input className={field} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy||images.length>=8} onChange={e=>{const f=e.currentTarget.files?.[0];if(f)void upload(f,'image');e.currentTarget.value='';}}/></label>{images.map((p,i)=><div key={i} className="border border-white/15 rounded p-4 space-y-3"><img src={p.src} alt={p.alt} className="max-h-48 object-contain"/><label className="block">Replace image<input className={field} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{const f=e.currentTarget.files?.[0];if(f)void upload(f,'image',i);e.currentTarget.value='';}}/></label><label className="block">Caption<input className={field} value={p.caption} onChange={e=>update(i,{caption:e.target.value})}/></label><label className="block">Image credit<input className={field} value={p.credit} onChange={e=>update(i,{credit:e.target.value})}/></label><label className="block">Alternative text<input className={field} value={p.alt} onChange={e=>update(i,{alt:e.target.value})}/></label><label className="block">Placement<select className={field} value={p.placement} onChange={e=>{const placement=e.target.value as Picture['placement'];setImages(old=>old.map((x,j)=>j===i?{...x,placement}:placement==='cover'&&x.placement==='cover'?{...x,placement:'inline'}:x));}}><option value="cover">Cover image</option><option value="inline">Midway through the article</option><option value="end">End of article</option></select></label><label className="flex gap-2"><input type="checkbox" checked={p.permission} onChange={e=>update(i,{permission:e.target.checked})}/>I have permission to publish this image.</label><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={i===0} onClick={()=>move(i,-1)}>Move up</Button><Button type="button" variant="outline" disabled={i===images.length-1} onClick={()=>move(i,1)}>Move down</Button><Button type="button" variant="outline" onClick={()=>setImages(old=>old.filter((_,j)=>j!==i))}>Remove</Button></div></div>)}</section>
 <section className="space-y-4 border-t border-white/15 pt-6"><h2 className="font-display text-2xl">Optional two-minute summary</h2><p className="text-sm text-white/75">For articles taking more than two minutes to read, provide a shortened version of up to 440 words. Retain the main arguments and conclusions. Shorter articles do not need a separate summary.</p><label className="flex gap-3"><input type="checkbox" checked={quick} onChange={e=>setQuick(e.target.checked)}/>Include a shortened version</label>{quick&&<><Button type="button" variant="outline" onClick={generate}>Use opening sentences as a starting point</Button><label className="block">Editable summary<textarea className={field} rows={5} value={summary} onChange={e=>setSummary(e.target.value)}/></label><p className="text-sm text-white/60">{wordCount(summary)} words · {minutes(summary)} min read{wordCount(summary)>440?' — shorten to 440 words or fewer.':''}</p></>}</section>
 <SubmissionEvents ids={relatedEventIds} onChange={setRelatedEventIds}/>
 <InsightTaxonomyFields text={[title,standfirst,body].join('\n')} themes={selected} keywords={keywordIds}
  onChange={(themes,keywords)=>{setSelected(themes);setKeywordIds(keywords);}} token={demo?undefined:token}/>
 <label className="flex gap-3"><input type="checkbox" checked={permission} onChange={e=>setPermission(e.target.checked)}/>I have permission to submit this content and imagery for editorial review.</label><div className="flex flex-wrap gap-3"><Button type="button" variant="outline" onClick={()=>setPreview(true)}>Preview article</Button><Button type="button" variant="outline" onClick={()=>{const blob=new Blob([JSON.stringify({relatedEventIds,profile,logo,title,standfirst,body,category,series,selected,keywordIds,keywords,quick,summary,images,permission},null,2)],{type:'application/json'});const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download='insights-demo-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);setMessage('Draft exported to your device only.');}}>Export draft</Button>{!demo&&<Button type="button" variant="outline" disabled={busy} onClick={()=>void save(false)}>Save draft</Button>}<Button type="submit" disabled={!permission||images.some(p=>!p.permission)||busy}>{demo?'Test submission':'Submit for review'}</Button></div><p className="text-sm text-white/60">{demo?'Demo only: no server storage.':'Your submission remains private until an editor explicitly publishes it.'}</p></form>)}</div></main><Footer hideAttendanceCTA/></div>;
}
