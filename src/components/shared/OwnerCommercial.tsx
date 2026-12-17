import {useEffect, useState, type FormEvent} from 'react';
import {Button} from '@/components/ui/button';
import {isEventHubStaging} from '@/lib/event-hub-backend';
import OwnerCommercialIntelligence from './OwnerCommercialIntelligence';
import type {GuestDirectoryResponse} from './OwnerAudienceExplorer';
import type {FrankfurtOwnerClient} from '@/lib/sponsor-reports/supabase-connection';

import type {CommercialAction,CommercialRegister} from '@/lib/commercial/types';
import {commercialAccountViews,filterCommercialAccounts,type CommercialAccountView} from '@/lib/commercial/account-views';

const stages = {open:'Open', proposal:'Proposal', agreed:'Agreed', closed:'Closed'} as const;

const field = 'block w-full rounded border border-white/20 bg-background p-2';
const card = 'space-y-3 rounded-xl border border-white/15 p-4';

export default function OwnerCommercial({client}:{client:FrankfurtOwnerClient}) {
  const [data,setData] = useState<CommercialRegister>();
  const [accountId,setAccount] = useState('');
  const [accountQuery,setAccountQuery] = useState('');
  const [accountView,setAccountView] = useState<CommercialAccountView>('all');
  const [accountLimit,setAccountLimit] = useState(20);
  const [opportunityId,setOpportunity] = useState('');
  const [guestDirectory,setGuestDirectory] = useState<GuestDirectoryResponse>();
  const [guestQuery,setGuestQuery] = useState('');
  const [guestId,setGuestId] = useState('');
  const [guestLoading,setGuestLoading] = useState(false);
  const [guestError,setGuestError] = useState('');
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const [error,setError] = useState('');
  useEffect(() => {
    let active = true;
    client.commercialList().then(result => {if(active)setData(result);}).catch(err => {if(active)setError(err.message);});
    return () => {active = false;};
  },[client]);
  const account = data?.accounts.find(row => row.id===accountId) ?? data?.accounts[0];
  const matchingAccounts = data ? filterCommercialAccounts(data,accountView,accountQuery) : [];
  const viewCounts = data ? commercialAccountViews(data) : null;
  const opportunities = data?.opportunities.filter(row => row.account_id===account?.id) ?? [];
  const opportunity = opportunities.find(row => row.id===opportunityId) ?? opportunities[0];

  const guests = [...(guestDirectory?.people??[])].sort((a,b)=>(a.names.join(' / ')||'').localeCompare(b.names.join(' / ')||'')||a.id.localeCompare(b.id));
  // A name match is evidence for review, not an identity mapping or a
  // commercial relationship. Do not match aliases or ambiguous account names.
  const companyKey=(value:string|null|undefined)=>(value??'').trim().replace(/\s+/g,' ').toLowerCase();
  const accountKey=companyKey(account?.name);
  const uniqueAccountName=!!accountKey&&(data?.accounts.filter(row=>companyKey(row.name)===accountKey).length===1);
  const matchingEmployment=uniqueAccountName?guests.flatMap(person=>{
    const observations=person.employment.filter(row=>companyKey(row.employer)===accountKey)
      .sort((a,b)=>(b.observed_on||b.event_year||'').localeCompare(a.observed_on||a.event_year||''));
    return observations.length?[{person,observations}]:[];
  }):[];
  const matchingGuests = guests.filter(person=>[person.id,...person.names,...person.employment.flatMap(row=>[row.employer??'',row.title??''])].some(value=>value.toLowerCase().includes(guestQuery.trim().toLowerCase())));
  const guestName = (personId:string) => {
    const person=guests.find(row=>row.id===personId);
    return person?.names.filter(Boolean).join(' / ')||'Native person '+personId;
  };
  function clearGuestSelection(){setGuestId('');setGuestQuery('');}
  async function loadGuestDirectory(){
    if(guestLoading)return;
    setGuestLoading(true);
    setGuestError('');
    try {
      setGuestDirectory(await client.guestDirectory());
      clearGuestSelection();
    } catch {
      setGuestError('Guest directory unavailable. Try loading it again.');
    } finally {
      setGuestLoading(false);
    }
  }

  function handler(action:CommercialAction, extra:Record<string,string> = {}) {
    return async (event:FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if(busy)return;
      if(action==='link_person'&&isEventHubStaging&&!matchingGuests.some(row=>row.id===guestId)){
        setError('Select an existing guest from the directory before linking.');
        return;
      }
      const form = event.currentTarget;
      const values = Object.fromEntries(Array.from(new FormData(form),([key,value]) => [key,String(value).trim()]));
      setBusy(true);
      setError('');
      setMessage('');
      try {
        const saved = await client.commercialSave(action,{...values,...extra});
        if(action==='create_account'){setAccount(saved.id);setAccountQuery('');setAccountView('all');setAccountLimit(20);setOpportunity('');clearGuestSelection();}
        if(action==='create_opportunity')setOpportunity(saved.id);
        if(action==='link_person')clearGuestSelection();
        form.reset();
        setMessage('Saved.');
        setData(await client.commercialList());
      } catch(err) {
        setError(err instanceof Error ? err.message : 'The commercial workspace could not be updated.');
      } finally {
        setBusy(false);
      }
    };
  }

  return <section className="my-8 space-y-5" aria-labelledby="commercial-title">
    <div><h2 id="commercial-title" className="font-display text-2xl">Commercial management</h2>
      <p className="mt-2 text-sm text-white/70">Manage commercial accounts, sponsorships and opportunities.</p></div>
    {isEventHubStaging&&<OwnerCommercialIntelligence client={client}/>}
    {error&&<p role="alert" className="text-red-300">{error}</p>}
    {message&&<p role="status">{message}</p>}
    {!data&&!error&&<p role="status">Loading commercial records…</p>}
    {data&&<>
      <section className={card} aria-labelledby="commercial-directory-title">
        <h3 id="commercial-directory-title" className="font-display text-xl">Commercial account directory</h3>
        <p className="text-sm text-white/65">Search existing accounts and select one to manage its sponsorships, opportunities and relationships. Prospect evidence remains separate in Commercial intelligence.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {[['Accounts',data.accounts.length],['Recorded sponsorships',data.sponsorships.length],['Open, proposal or agreed opportunities',data.opportunities.filter(row=>row.stage!=='closed').length]].map(([label,count])=><div key={label} className="rounded-lg border border-white/10 bg-white/5 p-3"><p className="text-sm text-white/70">{label}</p><p className="mt-1 text-2xl font-semibold">{count}</p></div>)}
        </div>
        <div role="group" aria-label="Commercial account view" className="flex flex-wrap gap-2">
          {([['all','All accounts'],['sponsors','Recorded sponsors'],['opportunities','Active opportunities']] as const).map(([id,label])=><Button key={id} type="button" variant={accountView===id?'brand':'outline'} aria-pressed={accountView===id} onClick={()=>{setAccountView(id);setAccountLimit(20);}}>{label} ({viewCounts?.[id]??0})</Button>)}
        </div>
        <p className="text-xs text-white/65">Recorded sponsors have native sponsorship records. Active opportunities include open, proposal and agreed stages. External prospect evidence remains separate.</p>
        <label className="block">Search accounts<input type="search" value={accountQuery} onChange={event=>{setAccountQuery(event.target.value);setAccountLimit(20);}} className={field}/></label>
        <p className="text-sm text-white/65" role="status">{matchingAccounts.length} matching accounts · {data.accounts.length} in register</p>
        <div className="overflow-x-auto rounded-lg border border-white/15">
          <table className="w-full text-left text-sm">
            <thead><tr>{['Account','Sponsorships','Opportunities','Linked people'].map(label=><th scope="col" key={label} className="p-3">{label}</th>)}</tr></thead>
            <tbody>{matchingAccounts.slice(0,accountLimit).map(row=><tr key={row.id} className={'border-t border-white/10'+(row.id===account?.id?' bg-primary/10':'')}>
              <td className="p-3"><button type="button" disabled={busy} aria-pressed={row.id===account?.id} onClick={()=>{setAccount(row.id);setOpportunity('');clearGuestSelection();}} className="min-h-11 text-left text-primary underline disabled:opacity-50">{row.name}{row.id===account?.id&&<span className="ml-2 text-xs text-white/65">(Selected)</span>}</button></td>
              <td className="p-3">{data.sponsorships.filter(item=>item.account_id===row.id).length}</td>
              <td className="p-3">{data.opportunities.filter(item=>item.account_id===row.id).length}</td>
              <td className="p-3">{new Set(data.relationships.filter(item=>item.account_id===row.id).map(item=>item.person_id)).size}</td>
            </tr>)}</tbody>
          </table>
          {!matchingAccounts.length&&<p className="p-3 text-sm text-white/65">No matching accounts.</p>}
        </div>
        {matchingAccounts.length>accountLimit&&<Button type="button" variant="outline" onClick={()=>setAccountLimit(value=>value+20)}>Show 20 more</Button>}
      </section>
      <form className={card} onSubmit={handler('create_account')}>
        <h3 className="font-semibold">Add a commercial account</h3>
        <label className="block">Account name<input name="name" className={field} required maxLength={200}/></label>
        <Button type="submit" disabled={busy}>Add account</Button>
      </form>
      {account&&<>
        <div className="rounded-xl border border-primary/30 p-4"><p className="text-sm text-white/65">Selected commercial account</p><h3 className="mt-1 font-display text-2xl">{account.name}</h3><p className="mt-1 text-sm text-white/65">All forms and records below apply to this account.</p>{!matchingAccounts.some(row=>row.id===account.id)&&<p role="status" className="mt-2 text-sm text-amber-200">This account is outside the current directory filter. Your selected account and any form entries are unchanged.</p>}</div>
        {isEventHubStaging&&<section className={card} aria-labelledby="commercial-employment-title">
          <h3 id="commercial-employment-title" className="font-display text-xl">People with matching employment evidence</h3>
          <p className="text-sm text-white/65">Read-only observations from the native guest directory where the recorded company name matches {account.name}. These may be historical and do not establish current employment or create commercial relationships.</p>
          {!guestDirectory&&<Button type="button" variant="outline" disabled={guestLoading||busy} onClick={()=>void loadGuestDirectory()}>{guestLoading?'Loading guest directory…':'Load guest directory'}</Button>}
          {guestError&&<p role="alert" className="text-sm text-red-300">{guestError}</p>}
          {guestDirectory&&(!uniqueAccountName?<p className="text-sm text-white/65">Account name is not unique. Review company identity before matching evidence.</p>:<>
            <p className="text-sm text-white/65" role="status">{matchingEmployment.length} people with matching recorded company evidence</p>
            {matchingEmployment.length>0?<div className="overflow-x-auto rounded-lg border border-white/15"><table className="w-full text-left text-sm">
              <thead><tr>{['Person','Recorded role and source','Commercial relationship'].map(label=><th key={label} scope="col" className="p-3">{label}</th>)}</tr></thead>
              <tbody>{matchingEmployment.map(({person,observations})=><tr key={person.id} className="border-t border-white/10">
                <td className="p-3 align-top">{guestName(person.id)}</td>
                <td className="p-3"><ul className="space-y-2">{observations.map(row=><li key={JSON.stringify([row.source_version,row.kind,row.ordinal])}>
                  {row.title||'Role unavailable'}<p className="text-xs text-white/65">{[row.kind==='linkedin_employment'?'LinkedIn employment snapshot':row.event||'Historical observation',row.observed_on||row.event_year||'Date unavailable',row.source,row.source_row&&'row '+row.source_row].filter(Boolean).join(' · ')}</p>
                </li>)}</ul></td>
                <td className="p-3 align-top">{data.relationships.filter(row=>row.account_id===account.id&&row.person_id===person.id).map(row=>row.relationship).join(' / ')||'Not explicitly linked'}</td>
              </tr>)}</tbody>
            </table></div>:<p className="text-sm text-white/65">No matching employment observations in the available native evidence. Other source records may still need review.</p>}
          </>)}
        </section>}
        <div className="grid gap-4 lg:grid-cols-2">
          <form key={'opportunity-'+account.id} className={card} onSubmit={handler('create_opportunity',{account_id:account.id})}>
            <h3 className="font-semibold">Add an opportunity</h3>
            <label className="block">Opportunity title<input name="title" className={field} required maxLength={200}/></label>
            <Button type="submit" disabled={busy}>Add opportunity</Button>
          </form>
          <form key={'relationship-'+account.id} className={card} onSubmit={handler('link_person',{account_id:account.id})}>
            <h3 className="font-semibold">Link an existing person</h3>
            {isEventHubStaging?<div className="space-y-2">
              {!guestDirectory&&<p className="text-sm text-white/65">Load the guest directory in the employment evidence section above to select a person.</p>}
              {guestDirectory&&<>
                <label className="block">Search guests by name, employer, role or ID<input type="search" className={field} value={guestQuery} disabled={busy} onChange={event=>{setGuestQuery(event.target.value);setGuestId('');}}/></label>
                <p className="text-sm text-white/65" role="status">{matchingGuests.length} matching guests</p>
                <label className="block">Select an existing guest<select name="person_id" className={field} required value={guestId} disabled={busy} onChange={event=>setGuestId(event.target.value)}>
                  <option value="">Choose a guest…</option>
                  {matchingGuests.map(person=><option key={person.id} value={person.id}>{guestName(person.id)} · {person.id}</option>)}
                </select></label>
                {guestId&&<p className="text-sm text-white/65">Linking {guestName(guestId)} to {account.name}.</p>}
              </>}
            </div>:<label className="block">Native person ID<input name="person_id" className={field} required pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"/></label>}
            <label className="block">Relationship<input name="relationship" className={field} required maxLength={120}/></label>
            <Button type="submit" disabled={busy||(isEventHubStaging&&(!guestId||!matchingGuests.some(row=>row.id===guestId)))}>Link person</Button>
            {data.relationships.filter(row=>row.account_id===account.id).map(row=><p className="break-words text-sm" key={row.person_id+row.relationship}>{guestDirectory?guestName(row.person_id):row.person_id} · {row.relationship}</p>)}
          </form>
        </div>
        <form key={'sponsorship-'+account.id} className={card} onSubmit={handler('record_sponsorship',{account_id:account.id})}>
          <h3 className="font-semibold">Record a sponsorship</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">Starts on<input name="starts_on" type="date" className={field} required/></label>
            <label className="block">Ends on, if known<input name="ends_on" type="date" className={field}/></label>
          </div>
          <label className="block">Event ID, if applicable<input name="event_id" className={field}/></label>
          <label className="block">Sponsorship details<textarea name="detail" className={field} required maxLength={4000}/></label>
          <Button type="submit" disabled={busy}>Save sponsorship</Button>
        </form>
        <section className={card} aria-label="Recorded sponsorships">
          <h3 className="font-semibold">Sponsorships</h3>
          {data.sponsorships.filter(row=>row.account_id===account.id).map(row=><article key={row.id}>
            <p className="text-sm text-white/70">{row.starts_on} · {row.ends_on??'No end date recorded'}{row.event_id&&' · '+row.event_id}</p>
            <p className="whitespace-pre-wrap break-words">{row.detail}</p>
          </article>)}
          {!data.sponsorships.some(row=>row.account_id===account.id)&&<p>No sponsorships recorded.</p>}
        </section>
        {opportunity&&<>
          <label className="block">Select an opportunity<select className={field} value={opportunity.id} onChange={e=>setOpportunity(e.target.value)}>
            {opportunities.map(row=><option key={row.id} value={row.id}>{row.title}</option>)}
          </select></label>
          <form key={opportunity.id+opportunity.stage} className={card} onSubmit={handler('change_stage',{opportunity_id:opportunity.id})}>
            <h3 className="font-semibold">Opportunity stage</h3>
            <label className="block">Stage<select className={field} name="stage" defaultValue={opportunity.stage}>
              {Object.entries(stages).map(([value,label])=><option key={value} value={value}>{label}</option>)}
            </select></label>
            <Button type="submit" disabled={busy}>Save stage</Button>
          </form>
          <form key={opportunity.id} className={card} onSubmit={handler('record_history',{opportunity_id:opportunity.id})}>
            <h3 className="font-semibold">Record a proposal, agreement or follow-up</h3>
            <label className="block">Record type<select name="kind" className={field}>
              {Object.entries({proposal:'Proposal', agreement:'Agreement', follow_up:'Follow-up', communication:'Communication', meeting:'Meeting', outcome:'Outcome', renewal:'Renewal', note:'Note'}).map(([value,label])=><option key={value} value={value}>{label}</option>)}
            </select></label>
            <label className="block">Date<input name="occurred_on" type="date" className={field} required/></label>
            <label className="block">Summary or document reference<textarea name="detail" className={field} required maxLength={4000}/></label>
            <Button type="submit" disabled={busy}>Save record</Button>
          </form>
          <section className={card} aria-label="Opportunity history">
            <h3 className="font-semibold">Opportunity history</h3>
            {data.history.filter(row=>row.opportunity_id===opportunity.id).map(row=><article key={row.id}>
              <p className="text-sm capitalize text-white/70">{row.occurred_on} · {row.kind.replaceAll('_',' ')}</p>
              <p className="whitespace-pre-wrap break-words">{row.detail}</p>
            </article>)}
            {!data.history.some(row=>row.opportunity_id===opportunity.id)&&<p>No history recorded.</p>}
          </section>
        </>}
      </>}
    </>}
  </section>;
}
