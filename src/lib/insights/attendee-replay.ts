import {projectUrl,publishableKey} from '@/lib/event-hub-backend';
export type NextEventInterest={attend:boolean;guest:boolean;updatedAt:string|null};
export type ReplayStatus={eligible:boolean;completed:boolean;panels:string[]};
export class AttendeeReplayClient {
 private token='';
 private expiry=0;
 private async request(path:string,body:object,authenticated=false){
  if(authenticated&&(!this.token||Date.now()>=this.expiry))throw Error('Your session expired. Sign in again.');
  const response=await fetch(projectUrl+path,{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',headers:{apikey:publishableKey,'Content-Type':'application/json',...(authenticated?{Authorization:'Bearer '+this.token}:{})},body:JSON.stringify(body)});
  if(!response.ok)throw Error('Access could not be verified. Please try again.');
  return response;
 }
 async link(email:string,answers?:object){await this.request('/functions/v1/offair-replay',{action:'link',email,answers:answers??null});}
 async redeem(tokenHash:string){
  const result=await (await this.request('/auth/v1/verify',{token_hash:tokenHash,type:'email'})).json();
  if(typeof result.access_token!=='string'||!Number.isFinite(result.expires_in))throw Error('Link verification failed.');
  this.token=result.access_token;this.expiry=Date.now()+result.expires_in*1000;
 }
 async finalize(request:string|null):Promise<ReplayStatus>{return (await this.request('/rest/v1/rpc/offair_replay_finalize',{p_request:request},true)).json();}
 async available(){return await (await this.request('/rest/v1/rpc/offair_replay_available',{})).json()===true;}
 async code(email:string){await this.request('/functions/v1/offair-replay',{action:'code',email});}
 async verify(email:string,code:string){
  const result=await (await this.request('/auth/v1/verify',{email,token:code,type:'email'})).json();
  if(typeof result.access_token!=='string'||!Number.isFinite(result.expires_in))throw Error('Code verification failed.');
  this.token=result.access_token;this.expiry=Date.now()+result.expires_in*1000;
  return this.status();
 }
 async status():Promise<ReplayStatus>{return (await this.request('/rest/v1/rpc/offair_replay_status',{},true)).json();}
 async submit(answers:object):Promise<ReplayStatus>{return (await this.request('/rest/v1/rpc/offair_replay_submit',{p_answers:answers},true)).json();}
 async nextEventInterest(choice?:{attend:boolean;guest:boolean}):Promise<NextEventInterest>{
  const result=await (await this.request('/rest/v1/rpc/offair_next_event_interest',{p_attend:choice?.attend??null,p_guest:choice?.guest??null},true)).json();
  if(typeof result?.attend!=='boolean'||typeof result?.guest!=='boolean'||(result.guest&&!result.attend))throw Error('Invalid interest response');
  return result;
 }
 async file(slug:string,format:'m4a'|'docx'):Promise<Blob>{return (await this.request('/functions/v1/offair-replay',{action:'file',slug,format},true)).blob();}
 clear(){this.token='';this.expiry=0;}
}
