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
export type OwnerEventScope='off-air'|'mpts-reception-2027';
const globalOwnerTools=new Set(['audience','requests','commercial','insights','speakers','taxonomy','control-centre']);
const mptsTool={id:'mpts',label:'Overview',hint:'MPTS registration list and event partner access',words:'mpts csv attendance event preparation sponsor access'};
const Workspace=createContext<{commercial:boolean;controlCentre:boolean;event:OwnerEventScope;active:string;go:(id:string)=>void}|null>(null);
export function OwnerWorkspaceProvider({children,controlCentre=false,commercial=false,event='off-air'}:{children:ReactNode;controlCentre?:boolean;commercial?:boolean;event?:OwnerEventScope}){const[active,setActive]=useState(() => tools.find(tool=>tool.id===new URLSearchParams(typeof window==='undefined'?'':window.location.search).get('section'))?.id ?? 'overview');
 useEffect(()=>{
  const section=new URLSearchParams(window.location.search).get('section');
  if((controlCentre&&section==='control-centre')||(commercial&&(section==='commercial'||section==='audience')))setActive(section);
 },[controlCentre,commercial]);
 useEffect(()=>{setActive(previous=>globalOwnerTools.has(previous)?previous:event==='mpts-reception-2027'?'mpts':previous==='mpts'?'overview':previous);},[event]);
 const scopedActive=event==='mpts-reception-2027'&&!globalOwnerTools.has(active)?'mpts':event==='off-air'&&active==='mpts'?'overview':active;
 return <Workspace.Provider value={{active:scopedActive,controlCentre,commercial,event,go:id=>{if(event==='mpts-reception-2027'&&id!=='mpts'&&!globalOwnerTools.has(id))return;if(event==='off-air'&&id==='mpts')return;setActive(id);requestAnimationFrame(()=>{const title=document.getElementById('owner-workspace-title');title?.focus({preventScroll:true});title?.scrollIntoView({block:'start'});});}}}>{children}</Workspace.Provider>}
export function OwnerPanel({id,children}:{id:string|string[];children:ReactNode}){const state=useContext(Workspace);const visible=!state||(Array.isArray(id)?id.includes(state.active):id===state.active);return <div className="owner-workspace-panel" hidden={!visible}>{children}</div>}
const groups = [
 {label:'Overview',ids:['overview','mpts']},
 {label:'Events',ids:['registrants','new','walkins']},
 {label:'Guests',ids:['audience','requests','connections']},
 {label:'Commercial',ids:['commercial']},
 {label:'Communications',ids:['marketing']},
 {label:'Content',ids:['insights','speakers']},
 {label:'Reporting',ids:['reports']},
 {label:'Administration',ids:['partners','taxonomy','control-centre']},
] as const;
function availableTools(state:{controlCentre:boolean;commercial:boolean;event:OwnerEventScope}){
 const available=[...tools,...(state.controlCentre?[controlCentreTool]:[]),...(state.commercial?[commercialTool,audienceTool]:[])];
 return state.event==='mpts-reception-2027'?[mptsTool,...available.filter(tool=>globalOwnerTools.has(tool.id))]:available;
}
export function OwnerWorkspaceNav(){
 const state=useContext(Workspace)!;
 const [query,setQuery]=useState('');
 const [expanded,setExpanded]=useState<string|null>(()=>groups.find(group=>group.ids.some(id=>id===state.active))?.label??null);
 useEffect(()=>{setExpanded(groups.find(group=>group.ids.some(id=>id===state.active))?.label??null);},[state.active]);
 const available=availableTools(state);
 const search=query.toLowerCase().trim();
 const grouped=groups.map(group=>({...group,items:group.ids.flatMap(id=>available.filter(t=>t.id===id && (!search || (group.label+' '+t.label+' '+t.hint+' '+t.words).toLowerCase().includes(search))))})).filter(group=>group.items.length);
 const navigate=(id:string)=>{state.go(id);setQuery('');};
 return <aside className="owner-workspace-nav">
  <label className="owner-tool-search">Find a tool<input type="search" placeholder="Find a tool" value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <label className="owner-mobile-sections">Owner section<select value={state.active} onChange={e=>navigate(e.target.value)}>
    {groups.map(group=>({label:group.label,items:group.ids.flatMap(id=>available.filter(t=>t.id===id))})).filter(group=>group.items.length).map(group=><optgroup key={group.label} label={group.label}>{group.items.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</optgroup>)}
  </select></label>
  <nav aria-label="Owner tools" className={search?'owner-tool-links is-searching':'owner-tool-links'}>
   {grouped.map(group=>{
    const direct=group.label==='Overview'||group.ids.length===1;
    const active=group.items.some(t=>t.id===state.active);
    const open=!!search||expanded===group.label;
    const panelId='owner-nav-'+group.label.toLowerCase();
    return <div key={group.label} className="owner-nav-group">
     {direct?<button type="button" aria-current={active?'page':undefined} onClick={()=>navigate(group.items[0].id)} title={group.items[0].hint}><span>{group.label}</span></button>:<>
      <button type="button" className={'owner-nav-toggle'+(active?' is-active':'')} aria-expanded={open} aria-controls={panelId} onClick={()=>{if(search)setQuery('');setExpanded(open&&!search?null:group.label);}}><span>{group.label}</span><span aria-hidden="true">{open?'−':'+'}</span></button>
      <div id={panelId} className="owner-nav-children" hidden={!open}>{group.items.map(t=><button key={t.id} type="button" aria-current={state.active===t.id?'page':undefined} onClick={()=>navigate(t.id)} title={t.hint}><span>{t.label}</span></button>)}</div>
     </>}
    </div>;
   })}
   {!grouped.length&&<p role="status">No matching tools.</p>}
  </nav>
 </aside>;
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
 const available=availableTools(state);
 const value=(n:number|null|undefined)=>metrics?.loading?'Loading…':n??'Unavailable';
 const actions=[
  {id:'new',label:'Registration review',hint:'OFF AIR · Unenriched registration records',value:value(metrics?.registrationReview)},
  {id:'requests',label:'Invitation requests',hint:'All events · Website requests awaiting review',value:value(metrics?.invitations)},
  {id:'partners',label:'Partner access',hint:'Active partner accounts awaiting setup',value:value(metrics?.accessSetup)},
  {id:'reports',label:'Report publication',hint:draft?'Unpublished draft needs review':'No unpublished report changes',value:draft?'Draft':count===null?'Unavailable':'Saved'}
 ];
 return <OwnerPanel id="overview"><section className="owner-overview">
  <div className="flex flex-wrap items-center justify-between gap-3"><h2>Overview</h2>{onRefresh&&<button type="button" className="min-h-11 underline text-sm" disabled={metrics?.loading} onClick={onRefresh}>Refresh dashboard</button>}</div>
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
export function OwnerDraftNotice(){const state=useContext(Workspace)!;return <div role="status" className="owner-draft-notice">You have unpublished report changes. Switching sections keeps your draft.<button type="button" onClick={()=>state.go('reports')}>Review and publish →</button></div>}
