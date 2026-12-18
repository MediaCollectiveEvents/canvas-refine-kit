import type {ReactNode} from 'react';
import {getEventById,formatEventDate} from '@/lib/events';
import {getEventParticipants} from '@/lib/eventParticipants';
import {contentImage} from '@/lib/contentImages';
import {headerLogoImage} from '@/lib/imageDelivery';
import PageSection from '@/components/shared/PageSection';

const event=getEventById(4);
const participants=event?getEventParticipants(event):null;
function logos(title:string,items:{name?:string;src:string}[]){return items.length?<div><h3 className="text-sm font-medium text-white/70 mb-3">{title}</h3><ul className="flex flex-wrap gap-3">{items.map(item=><li key={item.name||item.src} className="flex h-16 w-32 items-center justify-center rounded-lg bg-white p-3"><img src={contentImage(item.src)} alt={item.name||''} loading="lazy" className="max-h-full max-w-full object-contain"/></li>)}</ul></div>:null;}
export function OffAirEventOverview(){if(!event||!participants)return null;return <PageSection className="site-section-compact"><div className="space-y-5">
 <p className="site-eyebrow text-[#8FC7C1]">{formatEventDate(event.date)} · {event.venue}, {event.location}</p>
 <h1 className="site-heading">{event.title}</h1>
 <p className="max-w-[68ch] leading-relaxed text-white/85">{event.description}</p>
 <div className="flex flex-wrap gap-6">
 {logos('Event producers',[{name:'The Media Collective',src:headerLogoImage.src},...(event.partners??[]).flatMap(p=>p.logo?[{name:p.name,src:p.logo}]:[])])}
 {logos('Sponsors',participants.sponsors)}
 {logos('Media partner',participants.mediaPartners)}
 </div>
 </div></PageSection>;}
export function OffAirPanelProgramme({renderRecording}:{renderRecording?:(title:string)=>ReactNode}){if(!event||!participants)return null;return <section aria-label="Panel discussions" className="space-y-5 border-t border-white/15 pt-6"><h2 className="site-heading">The panel discussions</h2><p className="text-sm text-white/70">Session descriptions and speakers from the published event programme.</p><div className="grid gap-4">{participants.panels.map((panel,index)=>{
 const programme=event.programme?.[index]?.description?.split(/\n\s*\n/).slice(1).join('\n\n');
 return <article key={panel.title} className="space-y-4 rounded-xl border border-white/15 p-5"><h3 className="font-display text-xl">{panel.title}</h3>{(panel.description||programme)&&<p className="max-w-[65ch] whitespace-pre-line text-white/80">{panel.description||programme}</p>}
 <ul aria-label={panel.title+' programme speakers'} className="grid gap-3 sm:grid-cols-2">{[...(panel.moderator?[{person:panel.moderator,moderator:true}]:[]),...panel.speakers.map(person=>({person,moderator:false}))].map(({person,moderator})=><li key={person.id} className="flex min-w-0 items-center gap-3">{person.image&&<img src={contentImage(person.image)} alt="" loading="lazy" className="size-12 shrink-0 rounded-full object-cover"/>}<div><p className="font-medium">{person.displayName}{moderator&&<span className="ml-2 text-xs text-white/60">Moderator</span>}</p>{(person.role||person.organisation)&&<p className="text-xs text-white/65">{[person.role,person.organisation].filter(Boolean).join(' · ')}</p>}</div></li>)}</ul>
 {renderRecording?.(panel.title)}
 </article>;})}</div></section>;}
