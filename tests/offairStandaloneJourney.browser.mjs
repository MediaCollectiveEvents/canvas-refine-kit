import assert from 'node:assert/strict';import {test} from 'node:test';import {createServer} from 'vite';import {chromium} from 'playwright';
test('approved standalone questionnaire, six sections, separate content URL, verification and profile links',async()=>{
 let server,browser;try{
 server=await createServer({resolve:{dedupe:['react','react-dom']},server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1440,height:900}});let completed=false,failSave=true;const calls=[];
 const headshot=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=20;return c.toDataURL('image/jpeg');});
 await page.route('**/*',async route=>{const u=new URL(route.request().url()),r=route.request();if(u.origin===origin)return route.continue();if(r.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'*'}});if(r.method()!=='POST')return route.abort();const body=r.postDataJSON(),path=u.pathname;calls.push({path,body});const json=(data,status=200)=>route.fulfill({status,json:data,headers:{'access-control-allow-origin':'*'}});
 if(path.endsWith('offair_replay_available'))return json(true);
 if(path.endsWith('/offair-replay'))return json({accepted:true});
 if(path.endsWith('/verify'))return body.token==='123456'?json({access_token:'synthetic',expires_in:3600}):json({},400);
 if(path.endsWith('offair_replay_status'))return json({eligible:true,completed,panels:completed?['the-debrief']:[]});
 if(path.endsWith('offair_replay_submit')){assert.equal(body.p_answers.fullName,'Synthetic Guest');assert.deepEqual(body.p_answers.values,[0]);assert.equal(body.p_answers.overall,0);assert.equal(body.p_answers.ack,true);assert.equal(body.p_answers.marketing,false);if(failSave){failSave=false;return json({},500);}completed=true;return json({eligible:true,completed:true,panels:['the-debrief']});}
 if(path.endsWith('/speaker_public'))return json([{id:'0157bd8d-9135-47ad-8fbc-ea7eab16fa8c',events:['4'],profile:{name:'Stuart Thomson',company:'decodeTV',jobTitle:'Editorial Director',headshot,linkedinUrl:'https://www.linkedin.com/in/stuart-robert-thomson/',companyUrl:'',bio:'Test published biography'}}]);return route.abort();});
 await page.goto(origin+'/off-air-survey/content/?preview=1');
 await page.getByRole('heading',{name:'OFF AIR — listen again',exact:true}).waitFor();
 await page.getByRole('region',{name:'Panel discussions',exact:true}).waitFor();
 assert.equal(await page.getByRole('contentinfo').count(),0);
 assert.equal(await page.getByText('Want to attend our next event?',{exact:true}).count(),0);
 assert.equal(await page.getByRole('button',{name:'Listen to panel'}).count(),3);
 for(const b of await page.getByRole('button',{name:'Listen to panel'}).all())assert.ok(await b.isDisabled());
 assert.equal(calls.filter(x=>/offair-replay$|offair_replay_submit|\/verify$/.test(x.path)).length,0);
 await page.goto(origin+'/off-air-survey/content/?utm_source=chatgpt.com');
 await page.getByRole('heading',{name:'Sign in to recordings',exact:true}).waitFor();
 const consent=page.getByRole('button',{name:'Reject analytics',exact:true});if(await consent.isVisible())await consent.click();
 assert.equal(new URL(page.url()).pathname,'/off-air-survey/content/');
 assert.equal(await page.getByRole('heading',{name:'Help shape our next events',exact:true}).count(),0);
 await page.getByLabel('Email address').fill('synthetic@example.invalid');
 await page.getByRole('button',{name:'Send verification code'}).click();
 await page.getByLabel('Email verification code').fill('123456');
 await page.getByRole('button',{name:'Verify email',exact:true}).click();
 await page.getByRole('heading',{name:'Complete the questionnaire to unlock the recordings'}).waitFor();
 assert.equal(new URL(page.url()).pathname,'/off-air-survey/content/');
 assert.equal(await page.getByRole('button',{name:'Listen to panel'}).count(),0);
 await page.getByRole('button',{name:'Complete questionnaire',exact:true}).click();
 calls.length=0;
 await page.getByRole('heading',{name:'Help shape our next events',exact:true}).waitFor();
 const reject=page.getByRole('button',{name:'Reject analytics',exact:true});if(await reject.isVisible())await reject.click();
 assert.equal(await page.getByRole('region',{name:'Panel discussions',exact:true}).count(),0);
 const start=page.getByRole('button',{name:'Start questionnaire'});for(const viewport of [{width:1280,height:800},{width:390,height:844},{width:360,height:640}]){await page.setViewportSize(viewport);await page.evaluate(()=>window.scrollTo(0,0));await page.evaluate(()=>document.fonts.ready);const box=await start.boundingBox();assert.ok(box&&box.y>=0&&box.y+box.height<=viewport.height,'Start CTA outside initial viewport: '+JSON.stringify({viewport,box}));}
 await page.setViewportSize({width:1440,height:900});
 await start.click();
 for(const g of ['overall','welcome','safe'])await page.locator('input[name="'+g+'"]').first().check();
 await page.getByRole('button',{name:'Continue',exact:true}).click();assert.equal(await page.locator('input[name="values"]').count(),8);await page.locator('input[name="values"]').first().check();
 await page.getByRole('button',{name:'Continue',exact:true}).click();assert.equal(await page.locator('input[name="topics"]').count(),8);
 await page.getByRole('button',{name:'Continue',exact:true}).click();assert.equal(await page.locator('input[name="formats"]').count(),8);
 await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByRole('button',{name:'Continue',exact:true}).click();
 await page.getByLabel(/Full name/).fill('Synthetic Guest');await page.getByLabel(/Email address/).fill('synthetic@example.invalid');await page.getByLabel(/I acknowledge that I have read/).check();
 assert.equal(calls.filter(x=>/offair_replay_submit|\/offair-replay$|\/verify$|speaker_public/.test(x.path)).length,0);
 await page.getByRole('button',{name:'Complete questionnaire',exact:true}).click();await page.getByLabel('Email verification code').fill('000000');await page.getByRole('button',{name:'Verify email',exact:true}).click();await page.getByRole('alert').filter({hasText:'We could not verify or save'}).waitFor();assert.equal(calls.filter(x=>x.path.endsWith('offair_replay_submit')).length,0);
 await page.getByLabel('Email verification code').fill('123456');await page.getByRole('button',{name:'Verify email',exact:true}).click();await page.getByRole('button',{name:'Retry saving feedback'}).click();await page.getByRole('heading',{name:'Thank you.',exact:true}).waitFor();
 assert.equal(await page.getByRole('region',{name:'Panel discussions',exact:true}).count(),0);assert.equal(new URL(page.url()).pathname,'/off-air-survey/');
 await page.getByRole('button',{name:'Access event content'}).click();await page.getByRole('heading',{name:'OFF AIR — listen again',exact:true}).waitFor();assert.equal(new URL(page.url()).pathname,'/off-air-survey/content/');
 await page.getByRole('button',{name:'Listen to panel'}).waitFor();await page.getByRole('link',{name:'Read Stuart Thomson biography (opens in a new tab)'}).waitFor();assert.equal(await page.getByRole('heading',{name:'Thank you.',exact:true}).count(),0);
 await page.getByRole('button',{name:'Sign out of attendee access'}).click();await page.getByLabel('Email address').fill('synthetic@example.invalid');await page.getByRole('button',{name:'Send verification code'}).click();await page.getByLabel('Email verification code').fill('123456');await page.getByRole('button',{name:'Verify email',exact:true}).click();await page.getByRole('button',{name:'Listen to panel'}).waitFor();assert.equal(calls.filter(x=>x.path.endsWith('offair_replay_submit')).length,2);
 }finally{await browser?.close();await server?.close();}
});
