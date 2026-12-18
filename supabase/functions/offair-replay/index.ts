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
  const raw=await req.text();if(raw.length>16000)return json(400,{error:'unavailable'});
  const body=JSON.parse(raw);
  const secret=Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')??'{}')).find((v):v is string=>typeof v==='string'&&v.startsWith('sb_secret_'));
  const pub=Object.values(JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')??'{}')).find((v):v is string=>typeof v==='string'&&v.startsWith('sb_publishable_'));
  if(!secret||!pub)throw Error('unavailable');
  const post=(path:string,key:string,payload:object,token?:string)=>fetch(project+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:token}:{})},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
  if(body.action==='link'){
   const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';
   if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json(400,{error:'unavailable'});
   const hash=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret+':'+value)))).map(x=>x.toString(16).padStart(2,'0')).join('');
   const ip=req.headers.get('x-forwarded-for')?.split(',')[0].trim()??'unknown';
   const route=await post('/rest/v1/rpc/offair_replay_code_route',secret,{p_email:email,p_email_hash:await hash('email:'+email),p_ip_hash:await hash('ip:'+ip)});
   if(!route.ok)throw Error('unavailable');
   if(await route.json()!==true)return json(200,{accepted:true});
   const mailKey=Deno.env.get(project===rehearsal?'STAGING_ENQUIRY_RESEND_API_KEY':'RESEND_API_KEY')?.trim();
   const recipient=Deno.env.get('STAGING_ENQUIRY_TEST_RECIPIENT')?.trim().toLowerCase();
   if(!mailKey||(project===rehearsal&&email!==recipient))throw Error('unavailable');
   const staged=await post('/rest/v1/rpc/offair_replay_stage',secret,{p_email:email,p_request:crypto.randomUUID(),p_answers:body.answers??null});
   if(!staged.ok) return json(400,{error:'unavailable'});
   const request=await staged.json();
   const created=await post('/auth/v1/admin/users',secret,{email,email_confirm:false});
   if(!created.ok&&![400,422].includes(created.status))throw Error('unavailable');
   const generated=await post('/auth/v1/admin/generate_link',secret,{type:'magiclink',email});
   if(!generated.ok)throw Error('unavailable');
   const link=await generated.json(),token=link.hashed_token;
   if(typeof token!=='string'||!/^[A-Za-z0-9_-]{32,256}$/.test(token))throw Error('unavailable');
   const target=project===rehearsal?'https://staging.mediacollective.events':'https://www.mediacollective.events';
   const url=target+'/off-air-survey/content/#offair_token='+encodeURIComponent(token)+(typeof request==='string'?'&request='+encodeURIComponent(request):'');
   const delivered=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+mailKey,'Content-Type':'application/json'},body:JSON.stringify({from:'The Media Collective <chris@mediacollective.events>',to:[email],subject:'Revisit OFF AIR — your personal access link',text:'Thank you for being part of OFF AIR. Open your personal link to confirm your feedback (if submitted) and access the recordings and transcripts: '+url+'\n\nThis link is for you, expires and can be used once. Request a new link on the recordings page if needed. If you did not request this email, you can ignore it.',html:'<p>Thank you for being part of OFF AIR.</p><p>Open your personal link to confirm your feedback (if submitted) and access the recordings and transcripts.</p><p><a href="'+url.replaceAll('&','&amp;')+'" style="display:inline-block;background:#35c5bb;color:#0d2526;padding:12px 20px;border-radius:24px;text-decoration:none;font-weight:bold">Access OFF AIR recordings</a></p><p>This personal link expires and can be used once. Request a new link on the recordings page if needed. If you did not request this email, you can ignore it.</p>'})});
   if(!delivered.ok)throw Error('unavailable');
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
