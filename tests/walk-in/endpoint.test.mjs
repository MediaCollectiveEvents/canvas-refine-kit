import fs from'node:fs/promises';import ts from'typescript';import assert from'node:assert/strict';
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const load=async p=>import('data:text/javascript;base64,'+Buffer.from(compile(await fs.readFile(p,'utf8'))).toString('base64'));
const { buildSync } = await import("esbuild");
const bundle = buildSync({entryPoints:["supabase/functions/walk-in-registration/index.ts"],bundle:true,write:false,format:"esm"}).outputFiles[0].text;
const {createWalkInHandler}=await import('data:text/javascript;base64,'+Buffer.from(bundle).toString('base64'));
const {normalizeWalkIn,walkInCsv}=await load('src/lib/walk-in/model.ts');
assert.equal(normalizeWalkIn({firstName:' Ana ',lastName:' O’Neill ',company:'',email:' ANA+Guest@Example.com '}).email,'ana+guest@example.com');assert.throws(()=>normalizeWalkIn({firstName:'',lastName:'Guest',company:'',email:'a@example.com'}));assert.throws(()=>normalizeWalkIn({firstName:'A\nB',lastName:'Guest',company:'',email:'a@example.com'}));
const now=Date.now(),body={firstName:'Ana',lastName:'Guest',company:'Example',email:'ANA@example.com',requestId:'11111111-1111-4111-8111-111111111111',captchaToken:'synthetic-captcha-token',website:''};
const request=(override={},origin='https://www.mediacollective.events')=>new Request('https://example.invalid',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','x-forwarded-for':'192.0.2.1'},body:JSON.stringify({...body,...override})});
let calls=[],active=true,result='registered',verify=true,hostname='www.mediacollective.events',age=0;
const handler=createWalkInHandler({env:k=>({WALK_IN_KIOSK_ENABLED:'true',WALK_IN_RECAPTCHA_SECRET:'server-secret',SUPABASE_SECRET_KEYS:JSON.stringify({a:'sb_secret_SYNTHETIC'})})[k],now:()=>now,fetch:async(url,opts)=>{calls.push({url,opts});if(url.endsWith('portal_walk_in_status'))return new Response(JSON.stringify({enabled:active}));if(url.includes('google.com'))return new Response(JSON.stringify({success:verify,hostname,challenge_ts:new Date(now-age).toISOString()}));if(url.endsWith('portal_walk_in_updates_submit'))return new Response(JSON.stringify({status:'received'}));if(url.endsWith('portal_walk_in_submit'))return new Response(JSON.stringify({status:result}));throw Error('Unexpected network access');}});
const disabled=createWalkInHandler({env:k=>k==='SUPABASE_URL'?undefined:k==='WALK_IN_KIOSK_ENABLED'?'false':assert.fail('No secrets should be read while disabled'),fetch:()=>assert.fail('No network while disabled'),now:()=>now});assert.deepEqual(await(await disabled(new Request('https://example.invalid'))).json(),{enabled:false});assert.equal((await disabled(request())).status,403);
assert.equal((await handler(request({},'https://evil.invalid'))).status,403);assert.equal(calls.length,0);
active=false;assert.equal((await handler(request())).status,403);assert.equal(calls.length,1);active=true;calls=[];
assert.equal((await handler(request({source:'walk_in'}))).status,400);assert(!calls.some(c=>c.url.endsWith('portal_walk_in_submit')));calls=[];
verify=false;assert.equal((await handler(request())).status,400);assert(!calls.some(c=>c.url.endsWith('portal_walk_in_submit')));verify=true;hostname='evil.invalid';assert.equal((await handler(request())).status,400);hostname='www.mediacollective.events';age=121000;assert.equal((await handler(request())).status,400);age=0;calls=[];
let response=await handler(request());assert.deepEqual(await response.json(),{status:'registered'});const write=JSON.parse(calls.find(c=>c.url.endsWith('portal_walk_in_submit')).opts.body);assert.equal(write.p_fields.email,'ana@example.com');assert.match(write.p_ip_hash,/^[a-f0-9]{64}$/);assert.match(write.p_email_hash,/^[a-f0-9]{64}$/);assert(!JSON.stringify(write).includes('192.0.2.1'));assert(!calls.some(c=>c.url.includes('eventbrite')||c.url.includes('/auth/')||c.url.includes('resend')));
result='refer_to_staff';assert.deepEqual(await(await handler(request())).json(),{status:'refer_to_staff'});result='rate_limited';assert.equal((await handler(request())).status,429);
assert.equal((await handler(request({website:'bot'}))).status,400);assert.equal((await handler(request({email:'x'.repeat(13000)}))).status,400);
calls=[];const updatesRequest=agreed=>new Request('https://example.invalid',{method:'POST',headers:{Origin:'https://www.mediacollective.events','Content-Type':'application/json'},body:JSON.stringify({action:'event_updates',email:body.email,requestId:body.requestId,captchaToken:body.captchaToken,website:'',agreed})});
assert.equal((await handler(updatesRequest(false))).status,400);assert(!calls.some(c=>c.url.endsWith('portal_walk_in_updates_submit')));calls=[];assert.deepEqual(await(await handler(updatesRequest(true))).json(),{status:'received'});assert(!calls.some(c=>c.url.endsWith('portal_walk_in_submit')));const signup=JSON.parse(calls.find(c=>c.url.endsWith('portal_walk_in_updates_submit')).opts.body);assert.equal(signup.p_agreed,true);assert.equal(signup.p_email,'ana@example.com');
const csv=walkInCsv([{...body,email:'a@example.com',id:'synthetic',company:'=HYPERLINK("unsafe")',source:'walk_in',registeredAt:new Date(now).toISOString(),existingRegistration:false}]);assert(csv.startsWith('\uFEFF'));assert(csv.includes('"\'=HYPERLINK'));assert(csv.includes('walk_in'));
console.log('PASS disabled gates, strict fields, owner/source spoofing denial, CAPTCHA success/host/expiry, hashed limits, insert-only transport, duplicate referral and safe CSV');

const rehearsal = 'https://ioynilkvrfujnmudaped.supabase.co';
const staging = 'https://staging.mediacollective.events';
const stagingCalls = [];
let saveMarketing = false;
let checkInResult = 'registered';
const stageHandler = createWalkInHandler({
 env: key => ({SUPABASE_URL: rehearsal, STAGING_ENQUIRY_TEST_RECIPIENT:'ana@example.com', STAGING_ENQUIRY_RESEND_API_KEY:'test', WALK_IN_KIOSK_ENABLED:'true', WALK_IN_RECAPTCHA_SECRET:'test',
   SUPABASE_SECRET_KEYS:JSON.stringify({stage:'sb_secret_SYNTHETIC'})})[key],
 now: () => now,
 fetch: async (url, options) => {
  stagingCalls.push({url, options});
  if (url.includes('google.com')) return Response.json({success:true,hostname:new URL(staging).hostname,challenge_ts:new Date(now).toISOString()});
  if (url === 'https://api.resend.com/emails') return Response.json({});
  assert.ok(url.startsWith(rehearsal));
  if (url.endsWith('/portal_walk_in_status')) return Response.json({enabled:true});
  if (url.endsWith('/portal_walk_in_submit')) return Response.json({status:checkInResult});
  if (url.endsWith('/portal_issue_communications_link')) return Response.json(saveMarketing);
  throw new Error('Unexpected external request');
 },
});
const consent = {marketingVersion:'communications-email-v1'};
assert.deepEqual(await (await stageHandler(request({}, staging))).json(), {status:'registered'});
assert.ok(!stagingCalls.some(({url}) => url.endsWith('/portal_issue_communications_link')));
assert.deepEqual(await (await stageHandler(request(consent, staging))).json(), {status:'registered',marketingSaved:false});
saveMarketing = true;
assert.deepEqual(await (await stageHandler(request(consent, staging))).json(), {status:'registered',marketingSaved:true});
const recorded = stagingCalls.filter(({url}) => url.endsWith('/portal_issue_communications_link'));
assert.equal(JSON.parse(recorded[1].options.body).p_request, body.requestId);
checkInResult = 'refer_to_staff';
assert.deepEqual(await (await stageHandler(request(consent, staging))).json(), {status:'refer_to_staff'});
assert.equal(stagingCalls.filter(({url}) => url.endsWith('/portal_issue_communications_link')).length, 2);
assert.equal((await stageHandler(request())).status, 403);
