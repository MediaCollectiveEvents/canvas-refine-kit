import {createContext,useContext,useState,type ReactNode} from 'react';
import './owner-workspace.css';
const tools=[
 {id:'overview',label:'Overview',hint:'Start here',words:'home dashboard'},
 {id:'registrants',label:'Registrants',hint:'Find, edit and download guests',words:'email company guest download csv'},
 {id:'new',label:'New registrations',hint:'Review and enrich Eventbrite arrivals',words:'eventbrite sync enrich duplicate'},
 {id:'walkins',label:'Walk-in kiosk',hint:'On-site registrations and sign-ups',words:'tablet walk in notifications'},
 {id:'partners',label:'Partners & access',hint:'Logins, sign-ins and permissions',words:'sponsor password reset invite login email update'},
 {id:'speakers',label:'Speakers & bios',hint:'Profiles, approval and talking points',words:'headshot biography publish'},
 {id:'requests',label:'Invitation requests',hint:'Review website requests',words:'waiting list invite eventbrite'},
 {id:'connections',label:'Connection interests',hint:'Who partners would like to meet',words:'introduction sponsor networking'},
 {id:'marketing',label:'Marketing & gallery',hint:'Event materials, recordings and transcripts',words:'photos image download collateral audio panel'},
 {id:'reports',label:'Reports & backups',hint:'Upload, publish, restore and save offline',words:'excel xlsx history version encrypted recovery app'},
 {id:'commercial',label:'Commercial management',hint:'Manage accounts, sponsorships and prospects',words:'companies opportunities intelligence'},
{id:'audience',label:'Audience Explorer',hint:'Explore audience history and recruitment',words:'attendance reliability commercial sponsor'},
] as const;
const Workspace=createContext<{active:string;audience:boolean;commercial:boolean;go:(id:string)=>void}|null>(null);
export function OwnerWorkspaceProvider({children,audience=false,commercial=false}:{children:ReactNode;audience?:boolean;commercial?:boolean}){
 const [active,setActive]=useState(()=>{
  const section=new URLSearchParams(window.location.search).get('section');
  if ((audience&&section==='audience')||(commercial&&section==='commercial')) return section;
  return 'overview';
 });
 return <Workspace.Provider value={{active,audience,commercial,go:id=>{setActive(id);requestAnimationFrame(()=>{const title=document.getElementById('owner-workspace-title');title?.focus({preventScroll:true});title?.scrollIntoView({block:'start'});});}}}>{children}</Workspace.Provider>;
}
export function OwnerPanel({id,children}:{id:string|string[];children:ReactNode}){const state=useContext(Workspace);const visible=!state||(Array.isArray(id)?id.includes(state.active):id===state.active);return <div className="owner-workspace-panel" hidden={!visible}>{children}</div>}
export function OwnerWorkspaceNav(){const state=useContext(Workspace)!;const[query,setQuery]=useState('');const available=tools.filter(t=>(t.id!=='audience'||state.audience)&&(t.id!=='commercial'||state.commercial));const matched=available.filter(t=>`${t.label} ${t.hint} ${t.words}`.toLowerCase().includes(query.toLowerCase().trim()));return <aside className="owner-workspace-nav"><label className="owner-tool-search">Find a tool<input type="search" placeholder="Guests, passwords, photos…" value={query} onChange={e=>setQuery(e.target.value)}/></label><label className="owner-mobile-sections">Owner section<select value={state.active} onChange={e=>{state.go(e.target.value);setQuery('');}}>{available.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label><nav aria-label="Owner tools" className={query?'owner-tool-links is-searching':'owner-tool-links'}>{matched.map(t=><button key={t.id} type="button" aria-current={state.active===t.id?'page':undefined} onClick={()=>{state.go(t.id);setQuery('');}}><span>{t.label}</span><small>{t.hint}</small></button>)}{!matched.length&&<p role="status">No matching tools.</p>}</nav></aside>}
export function OwnerOverview({count,draft}:{count:number;draft:boolean}){const state=useContext(Workspace)!;return <OwnerPanel id="overview"><section className="owner-overview"><h2>Everything for OFF AIR, in one place</h2><p>Choose a task below. Your guest list and all owner tools are available from the menu.</p><div className="owner-overview-stats"><strong>{count}<span>registrants in the current report</span></strong><strong>{draft?'Draft in progress':'Report saved'}<span>{draft?'Review your changes before publishing':'No unpublished report changes'}</span></strong></div><div className="owner-task-grid">{tools.slice(1).filter(t=>(t.id!=='audience'||state.audience)&&(t.id!=='commercial'||state.commercial)).map(t=><button type="button" key={t.id} onClick={()=>state.go(t.id)}><span>{t.label} <span aria-hidden="true">→</span></span><small>{t.hint}</small></button>)}</div></section></OwnerPanel>}
export function OwnerDraftNotice(){const state=useContext(Workspace)!;return <div role="status" className="owner-draft-notice">You have unpublished report changes. Switching sections keeps your draft.<button type="button" onClick={()=>state.go('reports')}>Review and publish →</button></div>}
