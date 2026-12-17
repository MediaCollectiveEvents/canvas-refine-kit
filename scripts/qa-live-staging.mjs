import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const origin = 'https://staging.mediacollective.events';
const out = 'qa-public-results';
await mkdir(out, {recursive:true});
const browser = await chromium.launch({headless:true});
const results=[];
function assert(ok,msg){if(!ok)throw new Error(msg)}
for(const [width,height] of [[390,844],[1440,900]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
  // No enquiry or backend submission can leave the browser. Allow only staging reads and Google's genuine CAPTCHA resources.
  await context.route('**/*',route=>{
    const req=route.request(), url=new URL(req.url());
    if(url.origin===origin && ['GET','HEAD'].includes(req.method()))return route.continue();
    if(url.protocol==='https:' && ['www.google.com','www.recaptcha.net','www.gstatic.com'].includes(url.hostname) && url.pathname.startsWith('/recaptcha/'))return route.continue();
    return route.abort();
  });
  const page=await context.newPage();
  let backendRequests=0;
  page.on('request',req=>{if(req.method()==='POST' && !['www.google.com','www.recaptcha.net','www.gstatic.com'].includes(new URL(req.url()).hostname))backendRequests++});
  async function check(name,fn){try{await fn();results.push({width,name,status:'passed'})}catch(e){results.push({width,name,status:'failed',error:String(e.message).slice(0,1500)})}}
  try{
    await page.goto(origin+'/partners',{waitUntil:'domcontentloaded'});
    await page.getByRole('heading',{name:'Build your presence. Grow your relationships.',exact:true}).waitFor();
    const reject=page.getByRole('button',{name:'Reject analytics',exact:true});if(await reject.isVisible())await reject.click();
    if(width<1024)await page.getByRole('button',{name:'Open menu'}).click();
    const trigger=page.getByRole('button',{name:'Contact us',exact:true});
    await trigger.click();
    const dialog=page.getByRole('dialog');
    await dialog.getByRole('heading',{name:'Contact us',exact:true}).waitFor();
    const name=dialog.getByRole('textbox',{name:'Name',exact:true}),email=dialog.getByRole('textbox',{name:'Email',exact:true}),message=dialog.getByRole('textbox',{name:'Message',exact:true});
    const submit=dialog.locator('button[type=submit]');
    await check('required fields and native email validation',async()=>{
      for(const field of [name,email,message])assert(await field.evaluate(el=>el.required&&!el.validity.valid),'Empty required field incorrectly valid');
      await email.fill('invalid-email');assert(await email.evaluate(el=>el.validity.typeMismatch),'Invalid email accepted');
      await email.clear();
    });
    await check('dialog scrolls and entire submit button fits within viewport and scrollport',async()=>{
      await submit.scrollIntoViewIfNeeded();
      const g=await submit.evaluate(el=>{const d=el.closest('[role=dialog]'),b=el.getBoundingClientRect(),r=d.getBoundingClientRect();return {scrollTop:d.scrollTop,scrollHeight:d.scrollHeight,clientHeight:d.clientHeight,button:[b.left,b.top,b.right,b.bottom],dialog:[r.left,r.top,r.right,r.bottom],viewport:[innerWidth,innerHeight]}});
      console.log('Scroll geometry',width,JSON.stringify(g));
      assert(g.button[0]>=Math.max(0,g.dialog[0])-1&&g.button[1]>=Math.max(0,g.dialog[1])-1&&g.button[2]<=Math.min(g.viewport[0],g.dialog[2])+1&&g.button[3]<=Math.min(g.viewport[1],g.dialog[3])+1,'Submit clipped: '+JSON.stringify(g));
      await page.screenshot({path:out+'/contact-submit-'+width+'.png',animations:'disabled'});
    });
    await check('keyboard focus moves through name, email and message without leaving dialog',async()=>{
      await name.focus();assert(await name.evaluate(el=>document.activeElement===el),'Name not focusable');
      await page.keyboard.press('Tab');assert(await email.evaluate(el=>document.activeElement===el),'Email not next');
      await page.keyboard.press('Tab');assert(await message.evaluate(el=>document.activeElement===el),'Message not next');
    });
    await check('genuine CAPTCHA widget ready and submit reachable by keyboard',async()=>{
      await page.waitForFunction(()=>{const b=document.querySelector('[role=dialog] button[type=submit]');return b&&!b.disabled;},{},{timeout:20000});
      await message.focus();let reached=false;
      for(let i=0;i<20;i++){await page.keyboard.press('Tab');if(await submit.evaluate(el=>el===document.activeElement)){reached=true;break}}
      assert(reached,'Could not reach enabled submit using Tab');
      // Empty form only: browser validation must prevent any real submission.
      await page.keyboard.press('Enter');
      assert(await name.evaluate(el=>!el.validity.valid),'Required name unexpectedly valid');
      assert(backendRequests===0,'Unexpected non-CAPTCHA POST attempt');
    });
    await check('Escape closes dialog and no enquiry requests attempted',async()=>{
      await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden',timeout:5000});
      assert(backendRequests===0,'Unexpected non-CAPTCHA POST attempt');
    });
  }catch(e){results.push({width,name:'setup',status:'failed',error:String(e.message).slice(0,1500)})}
  finally{await page.screenshot({path:out+'/final-'+width+'.png',animations:'disabled'}).catch(()=>{});await context.close()}
}
await browser.close();
await writeFile(out+'/results.json',JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify(results,null,2));
if(results.some(r=>r.status==='failed'))process.exitCode=1;
