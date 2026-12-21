import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
import type {AttendeeReplayClient,NextEventInterest} from '@/lib/insights/attendee-replay';

export default function OffAirNextEventInterest({client}:{client:AttendeeReplayClient}){
 const [choice,setChoice]=useState<NextEventInterest|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState('');
 const inFlight=useRef(false);
 async function load(){
  if(inFlight.current)return;
  inFlight.current=true;setBusy(true);setError('');
  try{setChoice(await client.nextEventInterest());}
  catch{setError('Your saved choices could not be loaded. Please try again.');}
  finally{inFlight.current=false;setBusy(false);}
 }
 useEffect(()=>{void load();},[client]);
 async function save(attend:boolean,guest:boolean){
  if(inFlight.current)return;
  inFlight.current=true;setBusy(true);setError('');
  try{setChoice(await client.nextEventInterest({attend,guest}));}
  catch{setError('We could not confirm your change. Refresh your choices and try again.');setChoice(null);}
  finally{inFlight.current=false;setBusy(false);}
 }
 return <section aria-label="Next OFF AIR event" className="space-y-4 rounded-2xl border border-white/15 bg-white/5 p-5 sm:p-8">
  <p className="site-eyebrow text-primary">LOOKING AHEAD TO OFF AIR 2027</p>
  <h2 className="site-heading">Join us at the next OFF AIR event</h2>
  <p className="max-w-3xl text-white/80">As an OFF AIR attendee, you have a guaranteed place if you register before the pre-release deadline. Let us know if you plan to attend and whether you would like to bring a guest.</p>
  <div className="flex flex-wrap gap-3">
   <Button variant={choice?.attend?'brand':'outline'} aria-pressed={!!choice?.attend} disabled={busy||!choice} onClick={()=>choice&&void save(!choice.attend,false)}>Attend the next OFF AIR event{choice?.attend?' ✓':''}</Button>
   <Button variant={choice?.guest?'brand':'outline'} aria-pressed={!!choice?.guest} disabled={busy||!choice} onClick={()=>choice&&void save(true,!choice.guest)}>Bring a guest{choice?.guest?' ✓':''}</Button>
  </div>
  <p role="status" className="text-sm text-white/80">{busy?'Checking your choices…':choice?.guest?'Attendance and guest interest recorded. Select either button again to change your choices.':choice?.attend?'Attendance interest recorded. You can also select Bring a guest, or select attendance again to remove it.':choice?'No interest recorded yet.':''}</p>
  {error&&<div role="alert" className="space-y-2 text-sm text-amber-200"><p>{error}</p><Button variant="outline" disabled={busy} onClick={()=>void load()}>Refresh my choices</Button></div>}
  <p className="max-w-3xl text-sm text-white/65">This is an expression of interest only. It does not reserve a ticket or send an invitation, and it does not change your marketing preferences. Your choices are recorded privately for event planning and retained for up to 12 months. You can change or withdraw them here. <a className="underline underline-offset-4" href="/privacy-policy">Privacy policy</a>.</p>
 </section>;
}
