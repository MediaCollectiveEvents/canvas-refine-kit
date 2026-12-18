// Attendee delivery gateway: no signed URLs, no public media, no partner grants.
const rehearsal='https://ioynilkvrfujnmudaped.supabase.co';
const production='https://qtmbioguefmtwtngbava.supabase.co';
Deno.serve(async(req:Request)=>{
 const project=Deno.env.get('SUPABASE_URL')??'';
 if(![rehearsal,production].includes(project))return new Response(null,{status:503});
 const origin=req.headers.get('Origin')??'';
 const allowed=project===rehearsal?['https://staging.mediacollective.events']:['https://www.mediacollective.events','https://mediacollective.events'];
 const headers={'Cache-Control':'private, no-store','Vary':'Origin','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',...(allowed.includes(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST, OPTIONS'}:{})};
 const json=(status:number,data:object)=>new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json'}});
 if(!allowed.includes(origin))return json(403,{error:'unavailable'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return json(405,{error:'unavailable'});
 try{
  const raw=await req.text();if(raw.length>1024)return json(400,{error:'unavailable'});
  const body=JSON.parse(raw);
  const secret=Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')??'{}')).find((v):v is string=>typeof v==='string'&&v.startsWith('sb_secret_'));
  const pub=Object.values(JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')??'{}')).find((v):v is string=>typeof v==='string'&&v.startsWith('sb_publishable_'));
  if(!secret||!pub)throw Error('unavailable');
  const post=(path:string,key:string,payload:object,token?:string)=>fetch(project+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:token}:{})},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
  if(body.action==='code'){
   const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';
   if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json(400,{error:'unavailable'});
   const hash=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret+':'+value)))).map(x=>x.toString(16).padStart(2,'0')).join('');
   const ip=req.headers.get('x-forwarded-for')?.split(',')[0].trim()??'unknown';
   const route=await post('/rest/v1/rpc/offair_replay_code_route',secret,{p_email:email,p_email_hash:await hash('email:'+email),p_ip_hash:await hash('ip:'+ip)});
   if(!route.ok)throw Error('unavailable');
   if(await route.json()===true){
    // Create an unconfirmed standalone Auth account, never a partner/owner membership.
    // Existing addresses are not modified; native Auth applies OTP sending limits.
    const created=await post('/auth/v1/admin/users',secret,{email,email_confirm:false});
    if(!created.ok&&![400,422].includes(created.status))throw Error('unavailable');
    const sent=await post('/auth/v1/otp',pub,{email,create_user:false});
    if(!sent.ok&&![400,422,429].includes(sent.status))throw Error('unavailable');
   }
   return json(200,{accepted:true});
  }
  if(body.action!=='file'||!['the-debrief','ai-survival-guide','faultline-futures'].includes(body.slug)||!['m4a','docx'].includes(body.format))return json(400,{error:'unavailable'});
  const auth=req.headers.get('Authorization')??'';
  if(!/^Bearer [A-Za-z0-9._-]+$/.test(auth))return json(403,{error:'unavailable'});
  const status=await post('/rest/v1/rpc/offair_replay_status',pub,{},auth);
  if(!status.ok)return json(403,{error:'unavailable'});
  const access=await status.json();
  if(access.eligible!==true||access.completed!==true||!Array.isArray(access.panels)||!access.panels.includes(body.slug))return json(403,{error:'unavailable'});
  const file=await fetch(project+'/storage/v1/object/authenticated/offair-panel-recordings/'+body.slug+'.'+body.format,{headers:{apikey:secret},signal:AbortSignal.timeout(120000)});
  if(!file.ok||!file.body)return json(404,{error:'unavailable'});
  const type=body.format==='m4a'?'audio/mp4':'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  return new Response(file.body,{headers:{...headers,'Content-Type':type,'Content-Disposition':'attachment; filename="'+body.slug+'.'+body.format+'"'}});
 }catch{return json(503,{error:'unavailable'});}
});
