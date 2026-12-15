import {useRef,useState,type FormEvent} from 'react';
import {Button} from '@/components/ui/button';
import type {FrankfurtOwnerClient} from '@/lib/sponsor-reports/supabase-connection';

const personalProfile=/^https:\/\/(?:(?:www|[a-z]{2})\.)?linkedin\.com\/in\/[a-z0-9_-]+\/?(?:[?#][^\s<>]*)?$/i;

export function MptsGuestNomination({client,sponsor}:{client:FrankfurtOwnerClient;sponsor:string}){
 const [url,setUrl]=useState('');
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 const submitting=useRef(false);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(submitting.current)return;
  const value=url.trim();
  setError('');setMessage('');
  if(value.length>500||!personalProfile.test(value)){
   setError('Enter a full HTTPS LinkedIn personal profile URL (linkedin.com/in/…).');return;
  }
  submitting.current=true;setBusy(true);
  try{
   const receipt=await client.nominateMptsGuest(sponsor,value);
   if(receipt.received!==true)throw Error('Receipt unavailable');
   setUrl('');
   setMessage('Thank you. Your nomination has been received for review by The Media Collective.');
  }catch{
   setError('Your nomination could not be confirmed. Please try again later.');
  }finally{submitting.current=false;setBusy(false);}
 }
 return <section className="my-8 space-y-4 rounded-xl border border-white/20 bg-[#122630] p-6" aria-labelledby="mpts-nominate-heading">
  <h2 id="mpts-nominate-heading" className="font-display text-2xl">Suggest a guest for MPTS 2027</h2>
  <p className="text-sm text-white/75">Supply a LinkedIn personal profile for someone you would like The Media Collective to consider inviting. A nomination is not a registration or an invitation.</p>
  <form onSubmit={submit} className="space-y-3">
   <label className="block text-sm">LinkedIn personal profile URL
    <input type="url" required maxLength={500} autoComplete="off" value={url} disabled={busy} onChange={e=>setUrl(e.target.value)}
      placeholder="https://www.linkedin.com/in/…" className="mt-2 block w-full rounded border border-white/25 bg-transparent p-3"/>
   </label>
   <Button type="submit" variant="brand" disabled={busy||!url.trim()}>{busy?'Submitting…':'Submit nomination'}</Button>
  </form>
  {message&&<p role="status" className="text-sm text-primary">{message}</p>}
  {error&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
 </section>;
}

type Review=Awaited<ReturnType<FrankfurtOwnerClient['mptsRecruitmentNominations']>>;

export function OwnerMptsNominations({client}:{client:FrankfurtOwnerClient}){
 const [data,setData]=useState<Review>();
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [search,setSearch]=useState('');
 async function load(){
  if(busy)return;
  setBusy(true);setError('');setData(undefined);
  try{
   const result=await client.mptsRecruitmentNominations();
   if(!Array.isArray(result.nominations))throw Error('Invalid review response');
   setData(result);
  }catch{setError('Nomination review is unavailable. Check the rehearsal backend and try again.');}
  finally{setBusy(false);}
 }
 const rows=data?.nominations.filter(row=>[row.linkedin_url,row.sponsor].some(value=>value.toLowerCase().includes(search.trim().toLowerCase())))??[];
 return <section className="space-y-3 rounded-xl border border-white/15 p-4" aria-labelledby="mpts-nominations-review">
  <h3 id="mpts-nominations-review" className="font-display text-xl">MPTS guest nominations</h3>
  <p className="text-sm text-white/70">Partner-supplied profiles for internal review. A matching URL is not a verified identity. No registration, invitation or contact update is made here.</p>
  <Button type="button" variant="outline" disabled={busy} onClick={()=>void load()}>{busy?'Loading…':data?'Refresh nominations':'Load nominations'}</Button>
  {error&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
  {data&&<>
   {!data.report_available&&<p className="text-sm text-white/70">Registration matching is unavailable: no current MPTS report.</p>}
   <label className="block text-sm">Search nominations<input type="search" value={search} onChange={e=>setSearch(e.target.value)} className="mt-2 block w-full rounded border border-white/20 bg-transparent p-2"/></label>
   <p role="status" className="text-sm text-white/70">{rows.length} matching submissions · {data.nominations.length} total</p>
   {rows.length>0?<div className="overflow-x-auto"><table className="w-full text-left text-sm">
    <thead><tr>{['LinkedIn profile','Partner','Submitted','Registration URL evidence','Nominating teams'].map(label=><th key={label} scope="col" className="p-2">{label}</th>)}</tr></thead>
    <tbody>{rows.map(row=><tr key={row.id} className="border-t border-white/10">
     <td className="p-2 break-all">{personalProfile.test(row.linkedin_url)?<a className="text-primary underline" href={row.linkedin_url} target="_blank" rel="noopener noreferrer">{row.linkedin_url}</a>:row.linkedin_url}</td>
     <td className="p-2">{row.sponsor}</td>
     <td className="p-2">{new Date(row.submitted_at).toLocaleString('en-GB',{timeZone:'Europe/London',dateStyle:'medium',timeStyle:'short'})}</td>
     <td className="p-2">{row.current_report_url_match===null?'Report unavailable':row.current_report_url_match?'Matching URL found':'No matching URL found'}</td>
     <td className="p-2">{row.nominating_teams}</td>
    </tr>)}</tbody>
   </table></div>:<p className="text-sm text-white/70">No matching nominations.</p>}
  </>}
 </section>;
}
