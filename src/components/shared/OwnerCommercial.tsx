import {useEffect, useState, type FormEvent} from 'react';
import {Button} from '@/components/ui/button';
import {isEventHubStaging} from '@/lib/event-hub-backend';
import OwnerCommercialIntelligence from './OwnerCommercialIntelligence';
import type {FrankfurtOwnerClient} from '@/lib/sponsor-reports/supabase-connection';

import type {CommercialAction,CommercialRegister} from '@/lib/commercial/types';

const stages = {open:'Open', proposal:'Proposal', agreed:'Agreed', closed:'Closed'} as const;

const field = 'block w-full rounded border border-white/20 bg-background p-2';
const card = 'space-y-3 rounded-xl border border-white/15 p-4';

export default function OwnerCommercial({client}:{client:FrankfurtOwnerClient}) {
  const [data,setData] = useState<CommercialRegister>();
  const [accountId,setAccount] = useState('');
  const [opportunityId,setOpportunity] = useState('');
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const [error,setError] = useState('');
  useEffect(() => {
    let active = true;
    client.commercialList().then(result => {if(active)setData(result);}).catch(err => {if(active)setError(err.message);});
    return () => {active = false;};
  },[client]);
  const account = data?.accounts.find(row => row.id===accountId) ?? data?.accounts[0];
  const opportunities = data?.opportunities.filter(row => row.account_id===account?.id) ?? [];
  const opportunity = opportunities.find(row => row.id===opportunityId) ?? opportunities[0];

  function handler(action:CommercialAction, extra:Record<string,string> = {}) {
    return async (event:FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if(busy)return;
      const form = event.currentTarget;
      const values = Object.fromEntries(Array.from(new FormData(form),([key,value]) => [key,String(value).trim()]));
      setBusy(true);
      setError('');
      setMessage('');
      try {
        const saved = await client.commercialSave(action,{...values,...extra});
        if(action==='create_account')setAccount(saved.id);
        if(action==='create_opportunity')setOpportunity(saved.id);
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
      <form className={card} onSubmit={handler('create_account')}>
        <h3 className="font-semibold">Add a commercial account</h3>
        <label className="block">Account name<input name="name" className={field} required maxLength={200}/></label>
        <Button type="submit" disabled={busy}>Add account</Button>
      </form>
      {account&&<>
        <label className="block">Select an account<select className={field} value={account.id} onChange={e=>{setAccount(e.target.value);setOpportunity('');}}>
          {data.accounts.map(row=><option value={row.id} key={row.id}>{row.name}</option>)}
        </select></label>
        <div className="grid gap-4 lg:grid-cols-2">
          <form key={'opportunity-'+account.id} className={card} onSubmit={handler('create_opportunity',{account_id:account.id})}>
            <h3 className="font-semibold">Add an opportunity</h3>
            <label className="block">Opportunity title<input name="title" className={field} required maxLength={200}/></label>
            <Button type="submit" disabled={busy}>Add opportunity</Button>
          </form>
          <form key={'relationship-'+account.id} className={card} onSubmit={handler('link_person',{account_id:account.id})}>
            <h3 className="font-semibold">Link an existing person</h3>
            <label className="block">Native person ID<input name="person_id" className={field} required pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"/></label>
            <label className="block">Relationship<input name="relationship" className={field} required maxLength={120}/></label>
            <Button type="submit" disabled={busy}>Link person</Button>
            {data.relationships.filter(row=>row.account_id===account.id).map(row=><p className="break-words text-sm" key={row.person_id+row.relationship}>{row.relationship} · {row.person_id}</p>)}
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
