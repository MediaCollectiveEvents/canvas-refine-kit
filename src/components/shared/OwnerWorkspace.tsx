import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import './owner-workspace.css';
const tools=[
 {id:'overview',label:'Overview',hint:'Start here',words:'home dashboard'},
 {id:'registrants',label:'Registrants',hint:'Find, edit and download guests',words:'email company guest download csv'},
 {id:'new',label:'New registrations',hint:'Review and enrich Eventbrite arrivals',words:'eventbrite sync enrich duplicate'},
 {id:'walkins',label:'Walk-in kiosk',hint:'On-site registrations and sign-ups',words:'tablet walk in notifications'},
 {id:'partners',label:'Partners & access',hint:'Logins, sign-ins and permissions',words:'sponsor password reset invite login email update'},
 ...(typeof window!=='undefined'&&window.location.hostname==='staging.mediacollective.events'?[{id:'insights',label:'Insights Management',hint:'Contributor invitations and submissions',words:'editorial articles review keywords'},{id:'taxonomy',label:'Taxonomy & Keyword Management',hint:'Review themes, keywords and aliases',words:'taxonomy vocabulary metadata tags'}]:[]),
 {id:'speakers',label:'Speakers & bios',hint:'Profiles, approval and talking points',words:'headshot biography publish'},
 {id:'requests',label:'Invitation requests',hint:'Review website requests',words:'waiting list invite eventbrite'},
 {id:'connections',label:'Connection interests',hint:'Who partners would like to meet',words:'introduction sponsor networking'},
 {id:'marketing',label:'Marketing & gallery',hint:'Event materials, recordings and transcripts',words:'photos image download collateral audio panel'},
 {id:'reports',label:'Reports & backups',hint:'Upload, publish, restore and save offline',words:'excel xlsx history version encrypted recovery app'},
] as const;
const controlCentreTool={id:'control-centre',label:'Control Centre',hint:'Resume work and review evidence',words:'tasks quality feature previews'};
const audienceTool={id:'audience',label:'Audience Explorer',hint:'Attendance, reliability and recruitment',words:'history company keywords targeting'};
const commercialTool={id:'commercial',label:'Commercial',hint:'Accounts, opportunities and sponsorships',words:'proposal agreement follow-up'};
const Workspace=createContext<{commercial:boolean;controlCentre:boolean;active:string;go:(id:string)=>void}|null>(null);
export function OwnerWorkspaceProvider({children,controlCentre=false,commercial=false}:{children:ReactNode;controlCentre?:boolean;commercial?:boolean}){const[active,setActive]=useState(() => tools.find(tool=>tool.id===new URLSearchParams(typeof window==='undefined'?'':window.location.search).get('section'))?.id ?? 'overview');
 useEffect(()=>{
  const section=new URLSearchParams(window.location.search).get('section');
  if((controlCentre&&section==='control-centre')||(commercial&&(section==='commercial'||section==='audience')))setActive(section);
 },[controlCentre,commercial]);
 return <Workspace.Provider value={{active,controlCentre,commercial,go:id=>{setActive(id);requestAnimationFrame(()=>{const title=document.getElementById('owner-workspace-title');title?.focus({preventScroll:true});title?.scrollIntoView({block:'start'});});}}}>{children}</Workspace.Provider>}
export function OwnerPanel({id,children}:{id:string|string[];children:ReactNode}){const state=useContext(Workspace);const visible=!state||(Array.isArray(id)?id.includes(state.active):id===state.active);return <div className="owner-workspace-panel" hidden={!visible}>{children}</div>}
export function OwnerWorkspaceNav(){const state=useContext(Workspace)!;const[query,setQuery]=useState('');const available=[...tools,...(state.controlCentre?[controlCentreTool]:[]),...(state.commercial?[commercialTool,audienceTool]:[])];const matched=available.filter(t=>`${t.label} ${t.hint} ${t.words}`.toLowerCase().includes(query.toLowerCase().trim()));return <aside className="owner-workspace-nav"><label className="owner-tool-search">Find a tool<input type="search" placeholder="Guests, passwords, photos…" value={query} onChange={e=>setQuery(e.target.value)}/></label><label className="owner-mobile-sections">Owner section<select value={state.active} onChange={e=>{state.go(e.target.value);setQuery('');}}>{available.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label><nav aria-label="Owner tools" className={query?'owner-tool-links is-searching':'owner-tool-links'}>{matched.map(t=><button key={t.id} type="button" aria-current={state.active===t.id?'page':undefined} onClick={()=>{state.go(t.id);setQuery('');}}><span>{t.label}</span><small>{t.hint}</small></button>)}{!matched.length&&<p role="status">No matching tools.</p>}</nav></aside>}
export function OwnerOverview({count,draft}:{count:number;draft:boolean}){const state=useContext(Workspace)!;return <OwnerPanel id="overview"><section className="owner-overview"><h2>Everything for OFF AIR, in one place</h2><p>Choose a task below. Your guest list and all owner tools are available from the menu.</p><div className="owner-overview-stats"><strong>{count}<span>registrants in the current report</span></strong><strong>{draft?'Draft in progress':'Report saved'}<span>{draft?'Review your changes before publishing':'No unpublished report changes'}</span></strong></div><div className="owner-task-grid">{tools.slice(1).map(t=><button type="button" key={t.id} onClick={()=>state.go(t.id)}><span>{t.label} <span aria-hidden="true">→</span></span><small>{t.hint}</small></button>)}</div></section></OwnerPanel>}
export function OwnerDraftNotice(){const state=useContext(Workspace)!;return <div role="status" className="owner-draft-notice">You have unpublished report changes. Switching sections keeps your draft.<button type="button" onClick={()=>state.go('reports')}>Review and publish →</button></div>}
