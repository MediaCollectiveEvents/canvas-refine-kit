import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const server=await createServer({resolve:{dedupe:['react','react-dom']},server:{host:'127.0.0.1',port:0,hmr:false}});
await server.listen();
const origin='http://127.0.0.1:'+server.httpServer.address().port;
let browser;
const logs=[];
const team='11111111-1111-4111-8111-111111111111';
const guest='22222222-2222-4222-8222-222222222222';
let mode='mpts', accepted=false, selected=[];
const record={firstName:'Synthetic',lastName:'Guest',company:'Fixture Media',jobTitle:'Director',linkedin:'',registeredAt:'2026-12-20T09:00:00Z',ticketType:'Test',status:'registered',guestRef:guest};
const report=()=>({sponsor:'Fixture Partner',event:mode==='mpts'?'MPTS Reception 2027':'OFF AIR',accepted,termsVersion:mode==='mpts'?'mpts-reception-2027-v1':'off-air-2026-11-16-v2',canViewEmail:false,rows:[],endsAt:'2027-05-12T20:00:00Z'});
try {
 browser=await chromium.launch({headless:true});
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 const page=await ctx.newPage();page.setDefaultTimeout(15000);
 await page.route('**/*',async route=>{
   const r=route.request(),u=new URL(r.url());
   if(u.origin===origin)return route.continue();
   if(!u.hostname.endsWith('.supabase.co'))return route.abort();
   const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, GET, OPTIONS','access-control-allow-headers':'*'};
   if(r.method()==='OPTIONS')return route.fulfill({status:204,headers});
   const path=u.pathname,body=r.postDataJSON()??{};
   logs.push({path,body});
   const json=(data,status=200)=>route.fulfill({status,json:data,headers});
   if(path.includes('/auth/v1/token')||path.endsWith('/auth/v1/verify'))return json({access_token:'synthetic-token',expires_in:3600});
   if(path.endsWith('/partner-code-request'))return json({accepted:true});
   if(path.endsWith('/auth/v1/logout'))return json({});
   if(path.endsWith('portal_owner_state'))return json({message:'owner_access_required'},403);
   if(path.endsWith('portal_partner_access'))return json(mode==='off-air'?[{sponsorId:team,company:'Fixture Partner'}]:[]);
   if(path.endsWith('portal_sponsor_state'))return json(report());
   if(path.endsWith('portal_sponsor_accept')){assert.equal(body.p_agreed,true);accepted=true;return json(report());}
   if(path.endsWith('portal_sponsor_guests'))return json({syncedAt:'2026-12-20T09:00:00Z',canViewEmail:false,rows:[record]});
   if(path.endsWith('portal_meeting_interests'))return json(selected);
   if(path.endsWith('portal_meeting_interest_set')){selected=body.p_selected?[guest]:[];return json(selected);}
   if(path.endsWith('portal_sponsor_attendance'))return json({closesAt:null,statuses:{[guest]:'attended'}});
   if(path.endsWith('portal_offair_panel_recordings'))return json([]);
   if(path.endsWith('portal_gallery_list')||path.endsWith('portal_marketing_list'))return json({images:[]});
   if(path.endsWith('portal_mpts_media'))return json({images:[]});
   if(path.endsWith('portal_mpts_report')){
     const a=body.p_action;
     if(a==='state'&&!body.p_sponsor)return json({message:'owner_access_required'},403);
     if(a==='access')return json(mode==='mpts'?[{sponsorId:team,company:'Fixture Partner'}]:[]);
     if(body.p_sponsor!==team)return json({message:'sponsor_access_required'},403);
     if(a==='state')return json(report());
     if(a==='accept'){assert.equal(body.p_data.agreed,true);accepted=true;return json(report());}
     if(a==='rows'){assert.ok(accepted);return json({syncedAt:'2026-12-20T09:00:00Z',canViewEmail:false,rows:[record]});}
     if(a==='attendance')return json({closesAt:null,statuses:{}});
     if(a==='selections')return json(selected);
     if(a==='save_selection'){selected=body.p_data.selected?[guest]:[];return json(selected);}
   }
   return json({},404);
 });
 async function visit(path){await page.goto(origin+path);const reject=page.getByRole('button',{name:'Reject analytics',exact:true});if(await reject.isVisible())await reject.click();}
 async function signIn(){await page.locator('input[name=email]').fill('fixture@example.invalid');await page.locator('input[name=password]').fill('fictional-password');await page.getByRole('button',{name:'Sign in',exact:true}).click();}
 await visit('/eventhub/');
 await page.getByRole('heading',{name:'Welcome to the Event Hub'}).waitFor();
 assert.equal(logs.filter(x=>x.path.includes('portal_sponsor_guests')).length,0);
 const choice=page.getByRole('navigation',{name:'Choose your event'});
 await choice.getByText('OFF AIR 2026',{exact:true}).waitFor();
 assert.equal(await choice.locator('[aria-current=page]').innerText(),'OFF AIR 2026');
 for(const size of [{width:1440,height:900},{width:390,height:844}]){
   await page.setViewportSize(size);const link=choice.getByRole('link',{name:'MPTS Reception 2027'});
   assert.ok(await link.isVisible());const b=await link.boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=size.width+1);
 }
 await choice.getByRole('link',{name:'MPTS Reception 2027'}).click();
 await page.waitForURL('**/eventhub/mpts-reception-2027/');
 await choice.locator('[aria-current=page]').filter({hasText:'MPTS Reception 2027'}).waitFor();
 assert.equal(logs.length,0,'Selecting an event must not call the backend');
 await choice.getByRole('link',{name:'OFF AIR 2026'}).click();
 await page.waitForURL('**/eventhub/');
 await choice.locator('[aria-current=page]').filter({hasText:'OFF AIR 2026'}).waitFor();
 await choice.getByRole('link',{name:'MPTS Reception 2027'}).click();
 await page.waitForURL('**/eventhub/mpts-reception-2027/');
 await page.setViewportSize({width:1440,height:900});
 await page.getByRole('heading',{name:'Sign in to the MPTS report'}).waitFor();
 await page.getByRole('button',{name:'First-time sign-in',exact:true}).click();
 await page.getByLabel('Email address').fill('fixture@example.invalid');
 await page.getByRole('button',{name:'Email me a code'}).click();
 await page.getByLabel('Email verification code').fill('123456');
 await page.getByRole('button',{name:'Verify code and sign in'}).click();
 await page.getByRole('heading',{name:'MPTS communication terms'}).waitFor();
 let cont=page.getByRole('button',{name:'Continue to report'});
 assert.ok(await cont.isDisabled());assert.equal(logs.filter(x=>x.body.p_action==='rows').length,0);
 await page.getByLabel('I agree to follow these event terms.').check();await cont.click();
 await page.getByText('Synthetic Guest',{exact:true}).filter({visible:true}).first().waitFor();
 const check=page.getByRole('checkbox',{name:'Invite Synthetic Guest to next event'}).filter({visible:true}).first();
 await check.click();await page.getByText('Invitation suggestion saved.',{exact:true}).waitFor();
 assert.deepEqual(selected,[guest]);
 await check.click();await page.getByText('Invitation suggestion removed.',{exact:true}).waitFor();
 assert.deepEqual(selected,[]);
 await page.getByRole('tab',{name:'Marketing & gallery'}).click();
 assert.ok(await page.getByRole('tab',{name:'Marketing & gallery'}).getAttribute('aria-selected')==='true');
 await page.getByRole('button',{name:'Sign out',exact:true}).click();
 await page.getByRole('heading',{name:'First-time sign-in'}).waitFor();
 assert.equal(await page.getByText('Synthetic Guest',{exact:true}).count(),0);
 console.log('PASS event choice in both directions on desktop and mobile; MPTS first-time code, mandatory terms, report, suggest/withdraw, marketing tab, sign-out. All remote effects simulated.');
 mode='off-air';accepted=false;selected=[];
 await visit('/eventhub/');
 await signIn();
 await page.getByRole('heading',{name:'OFF AIR communication terms'}).waitFor();
 cont=page.getByRole('button',{name:'Continue to report'});
 assert.ok(await cont.isDisabled());
 await page.getByLabel(/I agree to use guest information only/).check();await cont.click();
 await page.getByRole('tab',{name:'Attendance report'}).click();
 await page.getByText('Synthetic Guest',{exact:true}).filter({visible:true}).first().waitFor();
 assert.equal(await page.getByText('fixture@example.invalid',{exact:true}).count(),0);
 await page.getByRole('button',{name:'Sign out',exact:true}).click();
 await page.getByRole('heading',{name:'Welcome to the Event Hub'}).waitFor();
 assert.equal(await page.getByText('Synthetic Guest',{exact:true}).count(),0);
 await visit('/eventhub/owner/');
 await page.getByRole('heading',{name:'Sign in to manage reports'}).waitFor();
 console.log('PASS OFF AIR approved-partner fixture: password, terms, attendee directory, no email display, sign-out; separate owner sign-in remains present.');
}finally{await browser?.close();await server.close();}
