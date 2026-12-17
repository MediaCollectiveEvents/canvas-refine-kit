import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import './owner-workspace.css';
import PartnerEventInformation from './PartnerEventInformation';
import {Narrative,Programme} from './EditorialEventSections';
import {formatEventDate,getEventById,getEventCapacity} from '@/lib/events';
import {formatEventTime} from '@/lib/eventTimeZone';
const eventTools = [
 {id:'overview',label:'Overview',hint:'Event details and metrics',words:'home dashboard'},
 {id:'registrants',label:'Registrants',hint:'Registration lists and review',words:'guests csv eventbrite amend'},
 {id:'preparation',label:'Event preparation',hint:'Event information and onsite tools',words:'walk-in kiosk venue dates'},
 {id:'partners',label:'Event partners',hint:'Partner access and selections',words:'sponsor login invite introductions'},
 {id:'marketing',label:'Marketing materials',hint:'Event downloads, images and recordings',words:'gallery collateral transcripts'},
 {id:'reports',label:'Reports',hint:'Attendance, exports and version history',words:'excel xlsx offline publish restore'},
] as const;
const globalGroups = [
 {id:'guests',label:'Guests',items:[{id:'audience',label:'Audience Explorer',hint:'Historical attendance and recruitment',words:'history targeting'}]},
 {id:'commercial',label:'Commercial',items:[{id:'commercial',label:'Commercial',hint:'Accounts, opportunities and sponsorships',words:'proposal agreement'}]},
 {id:'communications',label:'Communications',items:[{id:'requests',label:'Invitation requests',hint:'Review website requests across events',words:'waiting list'}]},
 {id:'content',label:'Content',items:[
  {id:'speakers',label:'Speakers & bios',hint:'Profiles, approval and talking points',words:'headshot biography'},
  {id:'insights',label:'Insights Management',hint:'Contributor invitations and submissions',words:'editorial articles'},
  {id:'taxonomy',label:'Taxonomy & Keyword Management',hint:'Review themes, keywords and aliases',words:'vocabulary metadata'},
 ]},
 {id:'administration',label:'Administration',items:[
  {id:'recovery',label:'Recovery backup',hint:'Export and verify a private recovery archive',words:'encrypted restore'},
  {id:'control-centre',label:'Control Centre',hint:'Resume work and review evidence',words:'tasks quality preview'},
 ]},
] as const;

export type OwnerEventScope='off-air'|'mpts-reception-2027';
const globalIds = new Set<string>(globalGroups.flatMap(group=>group.items.map(tool=>tool.id)));
const sectionAliases: Record<string,string> = {mpts:'overview',new:'registrants',walkins:'preparation',connections:'partners'};
const Workspace=createContext<{commercial:boolean;controlCentre:boolean;event:OwnerEventScope;active:string;go:(id:string)=>void}|null>(null);

export function OwnerWorkspaceProvider({children,controlCentre=false,commercial=false,event='off-air'}:{children:ReactNode;controlCentre?:boolean;commercial?:boolean;event?:OwnerEventScope}) {
 const [selection,setSelection] = useState(()=>{
  const requested = new URLSearchParams(typeof window==='undefined'?'':window.location.search).get('section') ?? 'overview';
  const id = sectionAliases[requested] ?? requested;
  return {id:globalIds.has(id)||eventTools.some(tool=>tool.id===id)?id:'overview',event};
 });
 const groups = visibleGlobalGroups({controlCentre,commercial});
 const global = groups.some(group=>group.items.some(tool=>tool.id===selection.id));
 const eventSection = selection.event===event && eventTools.some(tool=>tool.id===selection.id);
 const active = global||eventSection?selection.id:'overview';

 return <Workspace.Provider value={{active,controlCentre,commercial,event,go:id=>{
  setSelection({id,event});
  requestAnimationFrame(()=>{
   const title=document.getElementById('owner-workspace-title');
   title?.focus({preventScroll:true});
   title?.scrollIntoView({block:'start'});
  });
 }}}>{children}</Workspace.Provider>;
}

export function OwnerPanel({id,children}:{id:string|string[];children:ReactNode}) {
 const state=useContext(Workspace);
 const visible=!state||(Array.isArray(id)?id.includes(state.active):id===state.active);
 return <div className="owner-workspace-panel" hidden={!visible}>{children}</div>;
}

function visibleGlobalGroups({controlCentre,commercial}:{controlCentre:boolean;commercial:boolean}) {
 const editorial=typeof window!=='undefined'&&window.location.hostname==='staging.mediacollective.events';
 return globalGroups.map(group=>({...group,items:group.items.filter(tool=>{
  if(tool.id==='control-centre')return controlCentre;
  if(tool.id==='commercial'||tool.id==='audience')return commercial;
  if(tool.id==='insights'||tool.id==='taxonomy')return editorial;
  return true;
 })})).filter(group=>group.items.length);
}
export function OwnerWorkspaceNav() {
 const state=useContext(Workspace)!;
 const [query,setQuery]=useState('');
 const [expanded,setExpanded]=useState<string|null>(null);
 const globals=visibleGlobalGroups(state);
 useEffect(()=>{setExpanded(globals.find(group=>group.items.some(tool=>tool.id===state.active))?.id??null);},[state.active]);
 const search=query.trim().toLowerCase();
 type Tool={id:string;label:string;hint:string;words:string};
 const matches=(tool:Tool,context:string)=>!search||`${context} ${tool.label} ${tool.hint} ${tool.words}`.toLowerCase().includes(search);
 const eventItems=eventTools.filter(tool=>matches(tool,'Event management'));
 const globalItems=globals.map(group=>({...group,items:group.items.filter(tool=>matches(tool,`Global management ${group.label}`))})).filter(group=>group.items.length);
 const navigate=(id:string)=>{state.go(id);setQuery('');};
 const link=(tool:Tool)=><button key={tool.id} type="button" aria-current={state.active===tool.id?'page':undefined} onClick={()=>navigate(tool.id)} title={tool.hint}><span>{tool.label}</span></button>;
 return <aside className="owner-workspace-nav">
  <label className="owner-tool-search">Find a tool<input type="search" placeholder="Find a tool" value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <label className="owner-mobile-sections">Owner section<select value={state.active} onChange={e=>navigate(e.target.value)}>
   <optgroup label="Event management">{eventTools.map(tool=><option key={tool.id} value={tool.id}>{tool.label}</option>)}</optgroup>
   {globals.map(group=><optgroup key={group.id} label={`Global · ${group.label}`}>{group.items.map(tool=><option key={tool.id} value={tool.id}>{tool.label}</option>)}</optgroup>)}
  </select></label>
  <nav aria-label="Owner tools" className={search?'owner-tool-links is-searching':'owner-tool-links'}>
   {eventItems.length>0&&<div role="group" aria-label="Event management" className="owner-nav-group">
    <p className="owner-nav-heading">Event management</p>
    {eventItems.map(link)}
   </div>}
   {globalItems.length>0&&<div role="group" aria-label="Global management" className="owner-nav-group">
    <p className="owner-nav-heading">Global management</p>
    {globalItems.map(group=>{
     const active=group.items.some(tool=>tool.id===state.active);
     if(group.items.length===1&&group.items[0].label===group.label)return link(group.items[0]);
     const open=!!search||expanded===group.id;
     const panelId='owner-nav-'+group.id;
     return <div key={group.id}>
      <button type="button" className={'owner-nav-toggle'+(active?' is-active':'')} aria-expanded={open} aria-controls={panelId} onClick={()=>setExpanded(open?null:group.id)}><span>{group.label}</span><span aria-hidden="true">{open?'−':'+'}</span></button>
      <div id={panelId} className="owner-nav-children" hidden={!open}>{group.items.map(link)}</div>
     </div>;
    })}
   </div>}
   {!eventItems.length&&!globalItems.length&&<p role="status">No matching tools.</p>}
  </nav>
 </aside>;
}
export function OwnerEventDetails({id}:{id:number}) {
 const event=getEventById(id);
 if(!event)return null;
 return <p>{formatEventDate(event.date)} · {[event.venue,event.location].filter(Boolean).join(' · ')} · {formatEventTime(event)||'Time to be confirmed'}</p>;
}
export function OwnerEventPreparation({id}:{id:number}) {
 const event=getEventById(id);
 if(!event)return null;
 const capacity=getEventCapacity(event);
 const rehearsal=typeof window!=='undefined'&&window.location.hostname==='staging.mediacollective.events';
 return <>
  <section className="owner-overview">
   <h2>Event preparation</h2>
   <OwnerEventDetails id={id}/>
   {event.attendanceStatement&&<p>{event.attendanceStatement}</p>}
   {capacity!==undefined&&<p>Published venue capacity: {capacity}</p>}
   <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
    <a href={`/events/${event.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm text-primary underline">View event page (new tab)</a>
    {rehearsal&&<a href="/admin/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm text-primary underline">Open website content manager (new tab)</a>}
   </div>
   {rehearsal&&<p className="text-sm text-white/65">Website content is maintained in the existing CMS with its own sign-in. Changes do not edit registration records.</p>}
  </section>
  {id===4?<details className="my-6 rounded-xl border border-white/15 p-5">
   <summary className="min-h-11 cursor-pointer font-semibold">Archived OFF AIR partner briefing</summary>
   <p className="text-sm text-white/65">Historical pre-event information, including the planned programme and venue arrangements. It is not a verified record of what took place.</p>
   <PartnerEventInformation/>
  </details>:<>
   {event.details&&<section className="owner-overview mt-6"><h3 className="font-semibold">Venue and reception information</h3><Narrative text={event.details}/></section>}
   <Programme title="Website programme" items={event.programme??[]}/>
  </>}
 </>;
}
export type OwnerDashboardMetrics = {
 registrations: number|null;
 attendance: number|null;
 attendanceStatus: string;
 sponsors: number|null;
 registrationReview: number|null;
 invitations: number|null;
 accessSetup: number|null;
 refreshedAt: string|null;
 loading: boolean;
};
export function OwnerOverview({count,draft,metrics,onRefresh}:{count:number|null;draft:boolean;metrics?:OwnerDashboardMetrics;onRefresh?:()=>void}){
 const state=useContext(Workspace)!;
 const available=[...eventTools,...visibleGlobalGroups(state).flatMap(group=>group.items)];
 const value=(n:number|null|undefined)=>metrics?.loading?'Loading…':n??'Unavailable';
 const actions=[
  {id:'registrants',label:'Registration review',hint:'OFF AIR · Unenriched registration records',value:value(metrics?.registrationReview)},
  {id:'requests',label:'Invitation requests',hint:'All events · Website requests awaiting review',value:value(metrics?.invitations)},
  {id:'partners',label:'Partner access',hint:'Active partner accounts awaiting setup',value:value(metrics?.accessSetup)},
  {id:'reports',label:'Report publication',hint:draft?'Unpublished draft needs review':'No unpublished report changes',value:draft?'Draft':count===null?'Unavailable':'Saved'}
 ];
 return <OwnerPanel id="overview"><section className="owner-overview">
  <div className="flex flex-wrap items-center justify-between gap-3"><h2>OFF AIR 2026 overview</h2>{onRefresh&&<button type="button" className="min-h-11 underline text-sm" disabled={metrics?.loading} onClick={onRefresh}>Refresh dashboard</button>}</div>
  <OwnerEventDetails id={4}/>
  {metrics&&<p role="status" className="text-sm text-white/60">{metrics.loading?'Loading owner metrics…':metrics.refreshedAt?'Last checked '+new Date(metrics.refreshedAt).toLocaleString('en-GB',{timeZone:'Europe/London'}):'Metrics not yet loaded'} · Current backend only</p>}
  <div className="owner-overview-stats">{metrics?<>
   <strong>{value(metrics.registrations)}<span>OFF AIR · Registration snapshot records</span></strong>
   <strong>{value(metrics.attendance)}<span>OFF AIR · Attended ({metrics.attendanceStatus})</span></strong>
   <strong>{value(metrics.sponsors)}<span>OFF AIR · Recorded sponsor organisations</span></strong>
   <strong>{value(metrics.registrationReview)}<span>OFF AIR · Registration records awaiting review</span></strong>
  </>:<><strong>{count??'Unavailable'}<span>Rows in current report</span></strong><strong>{draft?'Draft in progress':count===null?'No current report':'Report saved'}<span>Local report preview</span></strong></>}</div>
  <h3 className="owner-overview-subheading">Operational review</h3>
  <div className="owner-review-list">{actions.filter(action=>available.some(t=>t.id===action.id)).map(action=><button type="button" key={action.id} onClick={()=>state.go(action.id)}><span><strong>{action.label}</strong><small>{action.hint}</small></span><span className="flex items-center gap-3"><span className="text-sm text-[#9bd3c8]">{action.value}</span><span aria-hidden="true">→</span></span></button>)}</div>
  <h3 className="owner-overview-subheading">Quick actions</h3>
  <div className="owner-quick-actions">{['registrants','marketing'].flatMap(id=>available.filter(t=>t.id===id)).map(t=><button type="button" key={t.id} onClick={()=>state.go(t.id)}>{t.label} <span aria-hidden="true">→</span></button>)}</div>
 </section></OwnerPanel>;
}
/** Event-local shortcuts reuse the existing navigation and focus handling. */
export function OwnerEventQuickActions({ids}:{ids:readonly string[]}) {
 const state=useContext(Workspace)!;
 return <div className="owner-quick-actions">{ids.flatMap(id=>eventTools.filter(tool=>tool.id===id)).map(tool=><button type="button" key={tool.id} onClick={()=>state.go(tool.id)}>{tool.label} <span aria-hidden="true">→</span></button>)}</div>;
}
export function OwnerDraftNotice(){const state=useContext(Workspace)!;return <div role="status" className="owner-draft-notice">You have unpublished report changes. Switching sections keeps your draft.<button type="button" onClick={()=>state.go('reports')}>Review and publish →</button></div>}
