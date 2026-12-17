import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const origin='https://www.mediacollective.events';
const manifest=JSON.parse(await readFile('candidate/seo-pages/manifest.json','utf8'));
const routes=['/','/events','/community','/partners','/insights','/about','/insights/off-air-2026-beyond-broadcast'];
const hub=[['/eventhub/','Welcome to the Event Hub','eventhub/index.html'],['/eventhub/owner/','Sign in to manage reports','eventhub/owner/index.html'],['/eventhub/mpts-reception-2027','MPTS','eventhub/index.html']];
const out='live-smoke-results';await mkdir(out,{recursive:true});
const results=[];
async function check(name,fn){try{await fn();results.push({name,status:'passed'});}catch(e){results.push({name,status:'failed',error:String(e.message)});}}
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 await context.route('**/*',route=>{const request=route.request();return request.url().startsWith(origin+'/')&&['GET','HEAD'].includes(request.method())?route.continue():route.abort();});
 const page=await context.newPage();
 for(const [path,file,expected] of [...routes.map(path=>[path,manifest.routes.find(r=>r.path===path)?.file,null]),...hub.map(([path,heading,file])=>[path,file,heading])]){
  await check('live '+path,async()=>{
   assert.ok(file,'No validated shell for '+path);
   const url=new URL(path,origin);url.searchParams.set('verify-release',String(Date.now()));
   const res=await fetch(url,{signal:AbortSignal.timeout(20000)});
   assert.ok(res.ok,'HTTP '+res.status);
   assert.deepEqual(Buffer.from(await res.arrayBuffer()),await readFile('candidate/'+file),'Unexpected deployed shell');
   const errors=[];const error=e=>errors.push(String(e));page.on('pageerror',error);
   try{
    const response=await page.goto(url.href,{waitUntil:'domcontentloaded'});assert.ok(response?.ok(),'Browser HTTP '+response?.status());
    const h=page.locator('main h1').first();await h.waitFor({state:'visible',timeout:15000});
    const heading=(await h.innerText()).trim();assert.ok(heading,'Empty page heading');if(expected)assert.ok(heading.includes(expected),'Wrong sign-in heading: '+heading);
    const reject=page.getByRole('button',{name:'Reject analytics',exact:true});if(await reject.isVisible())await reject.click();
    await page.evaluate(()=>document.fonts.ready);
    assert.ok(!errors.length,errors.join('; '));
    await page.screenshot({path:out+'/'+(path==='/'?'home':path.replace(/^\/|\/$/g,'').replaceAll('/','-'))+'.png'});
   }finally{page.off('pageerror',error);}
  });
 }
 await check('mobile contact form, no submission',async()=>{
  await page.setViewportSize({width:390,height:844});await page.goto(origin+'/partners',{waitUntil:'domcontentloaded'});
  await page.locator('main h1').first().waitFor();await page.getByRole('button',{name:'Open menu'}).click();await page.getByRole('button',{name:'Contact us',exact:true}).click();
  const dialog=page.getByRole('dialog');await dialog.getByRole('heading',{name:'Contact us',exact:true}).waitFor({state:'visible'});
  const bounds=await dialog.boundingBox();assert.ok(bounds&&bounds.x>=-1&&bounds.x+bounds.width<=391,'Dialog overflows');
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
 });
 await context.close();
}finally{await browser.close();await writeFile(out+'/results.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));}
if(results.some(x=>x.status==='failed'))process.exitCode=1;
