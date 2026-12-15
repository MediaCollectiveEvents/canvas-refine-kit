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
const groups = [
 {label:'Overview',ids:['overview']},
 {label:'Events',ids:['registrants','new','walkins']},
 {label:'Guests',ids:['audience','requests','connections']},
 {label:'Commercial',ids:['commercial']},
 {label:'Communications',ids:['marketing']},
 {label:'Content',ids:['insights','speakers']},
 {label:'Reporting',ids:['reports']},
 {label:'Administration',ids:['partners','taxonomy','control-centre']},
] as const;
function availableTools(state:{controlCentre:boolean;commercial:boolean}){
 return [...tools,...(state.controlCentre?[controlCentreTool]:[]),...(state.commercial?[commercialTool,audienceTool]:[])];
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
    const direct=group.ids.length===1;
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
export function OwnerOverview({count,draft}:{count:number|null;draft:boolean}){
 const state=useContext(Workspace)!;
 const available=availableTools(state);
 const actions=[{id:'new',label:'Registration review',hint:'Review new registrations and enrichment'},{id:'requests',label:'Invitation requests',hint:'Review requests from the website'},{id:'partners',label:'Partner access',hint:'Review logins and permissions'},{id:'reports',label:'Report publication',hint:draft?'Unpublished draft needs review':'Review saved reports and backups'}];
 return <OwnerPanel id="overview"><section className="owner-overview">
  <h2>Overview</h2>
  <div className="owner-overview-stats"><strong>{count??'Unavailable'}<span>Rows in current report</span></strong><strong>{draft?'Draft in progress':count===null?'No current report':'Report saved'}<span>{draft?'Review your changes before publishing':'No unpublished report changes'}</span></strong></div>
  <h3 className="owner-overview-subheading">Operational review</h3>
  <div className="owner-review-list">{actions.filter(action=>available.some(t=>t.id===action.id)).map(action=><button type="button" key={action.id} onClick={()=>state.go(action.id)}><span><strong>{action.label}</strong><small>{action.hint}</small></span><span aria-hidden="true">→</span></button>)}</div>
  <h3 className="owner-overview-subheading">Quick actions</h3>
  <div className="owner-quick-actions">{['registrants','marketing'].flatMap(id=>available.filter(t=>t.id===id)).map(t=><button type="button" key={t.id} onClick={()=>state.go(t.id)}>{t.label} <span aria-hidden="true">→</span></button>)}</div>
 </section></OwnerPanel>;
}
export function OwnerDraftNotice(){const state=useContext(Workspace)!;return <div role="status" className="owner-draft-notice">You have unpublished report changes. Switching sections keeps your draft.<button type="button" onClick={()=>state.go('reports')}>Review and publish →</button></div>}
