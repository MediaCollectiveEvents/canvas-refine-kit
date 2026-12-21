import {useEffect,useState,type ReactNode,type CSSProperties} from 'react';
import {getEventById,formatEventDate} from '@/lib/events';
import {getEventParticipants} from '@/lib/eventParticipants';
import {getOrganisationById} from '@/lib/organisations';
import {contentImage} from '@/lib/contentImages';
import {headerLogoImage} from '@/lib/imageDelivery';
import {speakerRpc,safeSpeakerLink,type SpeakerBio} from '@/lib/speakers/profiles';
import type {Contributor} from '@/lib/contentMetadata';

const event=getEventById(4);
const participants=event?{...getEventParticipants(event),mediaPartners:[...new Set(event.mediaPartnerIds??[])].flatMap(id=>{const organisation=getOrganisationById(id);return organisation?.name?.trim()?[organisation]:[];})}:null;
type PublicSpeaker={id:string;events:string[];profile:SpeakerBio};
const nameKey=(name:string)=>name.trim().replace(/\s+/g,' ').toLocaleLowerCase('en-GB');
function logos(title:string,items:{name?:string;src:string}[]){return items.length?<div className="min-w-0 lg:[grid-column:span_var(--logo-count)]" style={{'--logo-count':items.length} as CSSProperties}><h3 className="mb-2 whitespace-nowrap text-xs font-medium text-white/70">{title}</h3><ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:[grid-template-columns:repeat(var(--logo-count),minmax(0,1fr))]">{items.map(item=><li key={item.name||item.src} className="flex h-16 min-w-0 items-center justify-center rounded-lg bg-white p-2"><img src={contentImage(item.src)} alt={item.name||''} loading="lazy" className="max-h-full max-w-full object-contain"/></li>)}</ul></div>:null;}
export function OffAirEventOverview(){if(!event||!participants)return null;return <div className="space-y-5 pb-4">
 <p className="site-eyebrow text-[#8FC7C1]">{formatEventDate(event.date)} · {event.venue}, {event.location}</p>
 <h1 className="site-heading">Revisit {event.title}</h1>
 <p className="max-w-[68ch] leading-relaxed text-white/80">{event.description}</p>
 <div className="pb-2" role="region" aria-label="Event producer, sponsor and media partner logos">
 <div className="grid grid-cols-1 gap-4 lg:gap-2 lg:[grid-template-columns:repeat(var(--logo-total),minmax(0,1fr))]" style={{'--logo-total':1+(event.partners??[]).filter(p=>p.logo).length+participants.sponsors.length+participants.mediaPartners.length} as CSSProperties}>
 {logos('Event producers',[{name:'The Media Collective',src:headerLogoImage.src},...(event.partners??[]).flatMap(p=>p.logo?[{name:p.name,src:p.logo}]:[])])}
 {logos('Sponsors',participants.sponsors)}
 {logos('Media partner',participants.mediaPartners)}
 </div>
 </div>
 </div>;}
function Speaker({person,moderator,profile}:{person:Contributor;moderator:boolean;profile?:PublicSpeaker}){
 const p=profile?.profile;
 const headshot=p&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.headshot)?p.headshot:contentImage(person.image);
 const linkedin=safeSpeakerLink(p?.linkedinUrl||person.linkedinUrl||'',true);
 const profileUrl=profile&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(profile.id)?'/eventhub/speakers/'+profile.id:undefined;
 const name=p?.name||person.displayName;
 return <li className="flex min-w-0 items-start gap-4">
 {headshot&&(profileUrl?<a href={profileUrl} target="_blank" rel="noopener noreferrer" aria-label={'View '+name+' speaker profile (opens in a new tab)'} className="shrink-0"><img src={headshot} alt={name} width={80} height={80} loading="lazy" className="size-16 rounded-full object-cover sm:size-20"/></a>:<img src={headshot} alt={name} width={80} height={80} loading="lazy" className="size-16 shrink-0 rounded-full object-cover sm:size-20"/>)}
 <div className="min-w-0"><p className="font-medium">{profileUrl?<a href={profileUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">{name}</a>:name}{moderator&&<span className="ml-2 text-xs text-white/60">Moderator</span>}</p>
 <p className="mt-1 text-sm text-white/70">{[p?.jobTitle||person.role,p?.company||person.organisation].filter(Boolean).join(' · ')}</p>
 <div className="mt-2 flex flex-wrap gap-3 text-xs text-primary">{profileUrl&&<a href={profileUrl} target="_blank" rel="noopener noreferrer" aria-label={'Read '+name+' biography (opens in a new tab)'} className="underline">Speaker profile</a>}{linkedin&&<a href={linkedin} target="_blank" rel="noopener noreferrer" aria-label={name+' on LinkedIn (opens in a new tab)'} className="underline">LinkedIn</a>}</div></div></li>;
}
export function OffAirPanelProgramme({renderRecording}:{renderRecording?:(title:string)=>ReactNode}){
 const [published,setPublished]=useState<PublicSpeaker[]>([]);const [profileState,setProfileState]=useState<'loading'|'ready'|'failed'>('loading');
 useEffect(()=>{let active=true;speakerRpc<PublicSpeaker[]>('speaker_public',{p_event:'4'}).then(rows=>{if(active){setPublished(Array.isArray(rows)?rows.filter(row=>row?.events?.includes('4')&&typeof row.profile?.name==='string'):[]);setProfileState('ready');}}).catch(()=>{if(active)setProfileState('failed');});return()=>{active=false;};},[]);
 if(!event||!participants)return null;
 const find=(person:Contributor)=>{const matches=published.filter(row=>nameKey(row.profile.name)===nameKey(person.displayName));return matches.length===1?matches[0]:undefined;};
 return <section aria-label="Panel discussions" className="space-y-5 border-t border-white/15 pt-6">
 {profileState==='loading'&&<p role="status" className="text-sm text-white/60">Loading published speaker profiles…</p>}
 {profileState==='failed'&&<p role="status" className="text-sm text-white/60">Speaker profiles could not be loaded. The programme remains available.</p>}
 <div className="grid gap-5">{participants.panels.map((panel,index)=>{
 const programme=event.programme?.[index]?.description?.split(/\n\s*\n/).slice(1).join('\n\n');
 return <article key={panel.title} className="space-y-5 rounded-xl border border-white/15 p-5"><h3 className="font-display text-xl sm:text-2xl">{panel.title}</h3>{(panel.description||programme)&&<p className="max-w-[65ch] whitespace-pre-line text-white/80">{panel.description||programme}</p>}
 <ul aria-label={panel.title+' programme speakers'} className="grid gap-5 sm:grid-cols-2">{[...(panel.moderator?[{person:panel.moderator,moderator:true}]:[]),...panel.speakers.map(person=>({person,moderator:false}))].map(({person,moderator})=><Speaker key={person.id} person={person} moderator={moderator} profile={find(person)}/>)}</ul>
 {renderRecording?.(panel.title)}
 </article>;})}</div></section>;}
