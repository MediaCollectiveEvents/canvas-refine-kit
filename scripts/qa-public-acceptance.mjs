import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const origin = 'http://127.0.0.1:8080';
const out = 'qa-public-results';
await mkdir(out, {recursive:true});
const browser = await chromium.launch({headless:true});
const results = [];
const routes = ['/', '/events', '/community', '/partners', '/insights', '/about'];
const viewports = [{width:390,height:844},{width:768,height:1024},{width:1440,height:900}];
async function check(name, fn) {
  try { await fn(); results.push({name,status:'passed'}); }
  catch(error) { results.push({name,status:'failed',error:String(error.message).slice(0,1000)}); }
}
function assert(condition, message) { if(!condition) throw new Error(message); }
async function setup(width,height) {
  const context = await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  // Strictly local, read-only traffic. No analytics, third-party API calls or real form submissions.
  await context.route('**/*', route => {
    const request=route.request();
    return request.url().startsWith(origin+'/') && ['GET','HEAD'].includes(request.method()) ? route.continue() : route.abort();
  });
  return context;
}
async function ready(page,path) {
  const response=await page.goto(origin+path,{waitUntil:'domcontentloaded'});
  assert(response?.ok(),'HTTP status '+response?.status());
  await page.locator('main h1').first().waitFor({state:'visible',timeout:15000});
  const reject=page.getByRole('button',{name:'Reject analytics',exact:true});
  if(await reject.isVisible()) await reject.click();
  await page.evaluate(()=>document.fonts.ready);
}
async function layout(page,width) {
  const geometry=await page.evaluate(()=>{
    const h=document.querySelector('main h1'), r=h?.getBoundingClientRect();
    const root=document.documentElement;
    return {client:root.clientWidth,scroll:root.scrollWidth,heading:r?{left:r.left,right:r.right,width:r.width,height:r.height}:null,headerBottom:document.querySelector('body header')?.getBoundingClientRect().bottom,headingTop:r?.top,brokenImages:[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.getBoundingClientRect().width>0).map(i=>i.getAttribute('src')).slice(0,10)};
  });
  assert(geometry.scroll<=geometry.client+1,'Horizontal overflow: '+JSON.stringify(geometry));
  assert(geometry.heading?.width>0&&geometry.heading?.height>0&&geometry.heading.left>=-1&&geometry.heading.right<=width+1,'Heading outside viewport: '+JSON.stringify(geometry));
  assert(geometry.headingTop>=geometry.headerBottom-1,'Heading under fixed header: '+JSON.stringify(geometry));
  assert(!geometry.brokenImages.length,'Broken visible images: '+geometry.brokenImages.join(', '));
}
try {
  for(const {width,height} of [...viewports,{width:320,height:720},{width:1024,height:768}]) {
    const context=await setup(width,height);
    const page=await context.newPage();
    for(const path of (width===320||width===1024?['/','/community','/partners']:routes)) {
      const name=(path==='/'?'home':path.slice(1))+'-'+width;
      const errors=[];
      const onError=error=>errors.push(String(error));
      page.on('pageerror',onError);
      await check(name+' layout',async()=>{
        await ready(page,path);
        // Trigger lazy assets without changing the route or interacting with backend systems.
        await page.evaluate(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=Math.max(300,innerHeight-150)){scrollTo(0,y);await new Promise(r=>setTimeout(r,80));}scrollTo(0,0);});
        await page.waitForTimeout(350);
        await page.screenshot({path:out+'/'+name+'.png',fullPage:true,animations:'disabled'});
        await layout(page,width);
        assert(!errors.length,errors.join('; '));
      });
      page.off('pageerror',onError);
    }
    if(width===390) {
      await check('synthetic owner report roundtrip in browser (local only)',async()=>{
        await ready(page,'/');
        const output=await page.evaluate(async()=>{
          const {demoUpdate,demoBaseline,readWorkbook,writeReportWorkbook,reviewRows}=await import('/src/lib/sponsor-reports/enriched-review.ts');
          const {createReviewWorkbook}=await import('/scripts/qa-exceljs-browser.ts');
          const Workbook=await createReviewWorkbook();
          const original=structuredClone(demoUpdate);
          const buffer=await writeReportWorkbook(new Workbook(),original).xlsx.writeBuffer();
          const imported=new Workbook();
          await imported.xlsx.load(buffer);
          const parsed=readWorkbook(imported);
          const review=reviewRows(parsed.rows,demoBaseline);
          return {emails:parsed.rows.map(r=>r.email),expected:original.map(r=>r.email),added:review.added.length,removed:review.removed.length,blocking:review.issues.filter(i=>i.blocking).length};
        });
        assert(JSON.stringify(output.emails)===JSON.stringify(output.expected)&&output.added===1&&output.removed===0&&output.blocking===0,'Synthetic owner report mismatch: '+JSON.stringify(output));
      });
      await check('planner workbook browser export (local only)',async()=>{
        await ready(page,'/');
        const output=await page.evaluate(async()=>{
          const { buildPlannerWorkbook }=await import('/src/lib/plannerExport.ts');
          const { book,count }=await buildPlannerWorkbook(2027);
          const buffer=await book.xlsx.writeBuffer();
          return {count,rows:book.getWorksheet('Events').rowCount,bytes:buffer.byteLength,about:!!book.getWorksheet('About')};
        });
        assert(output.count===15&&output.rows===16&&output.bytes>0&&output.about,'Workbook export mismatch: '+JSON.stringify(output));
      });
    }
    if(width===390||width===1440) {
      await check('navigation and contact dialog '+width,async()=>{
        const diagnostics=[];
        const error=message=>diagnostics.push(String(message).slice(0,1200));
        const onConsole=message=>{if(message.type()==='error'||message.type()==='warning')error(message.text());};
        const onRequestFailed=request=>{if(request.url().startsWith(origin+'/'))error(request.method()+' '+request.url()+' '+request.failure()?.errorText);};
        const onResponse=response=>{if(response.url().startsWith(origin+'/')&&response.status()>=400)error(response.status()+' '+response.url());};
        page.on('pageerror',error);page.on('console',onConsole);page.on('requestfailed',onRequestFailed);page.on('response',onResponse);
        try {
        await ready(page,'/');
        if(width<1024){
          const menu=page.getByRole('button',{name:'Open menu'});
          await menu.click();
          await page.getByRole('button',{name:'Close menu'}).waitFor();
          await page.keyboard.press('Escape');
          await menu.waitFor();
          assert(await menu.evaluate(el=>el===document.activeElement),'Menu did not restore focus');
          await menu.click();
        }
        const nav=page.getByRole('navigation',{name:'Main navigation'});
        await nav.getByRole('link',{name:'Partners',exact:true}).click();
        await page.waitForURL('**/partners');
        await page.locator('main h1').waitFor({state:'visible',timeout:15000});
        if(width<1024) await page.getByRole('button',{name:'Open menu'}).click();
        await page.getByRole('button',{name:'Contact us',exact:true}).click();
        const dialog=page.getByRole('dialog');
        await dialog.waitFor({state:'visible'});
        await dialog.getByRole('heading',{name:'Contact us',exact:true}).waitFor({state:'visible',timeout:15000});
        const bounds=await dialog.boundingBox();
        assert(bounds&&bounds.x>=-1&&bounds.x+bounds.width<=width+1,'Contact dialog overflows');
        await page.screenshot({path:out+'/contact-'+width+'.png',animations:'disabled'});
        await page.keyboard.press('Escape');
        await dialog.waitFor({state:'hidden'});
        } catch(e) {
          const state=await page.evaluate(()=>({url:location.pathname,dialogs:[...document.querySelectorAll('dialog,[role=dialog]')].map(d=>({text:d.textContent?.slice(0,1200),open:d.hasAttribute('open'),hidden:d.hidden,role:d.getAttribute('role')})),active:document.activeElement?.tagName,bodyInert:[...document.body.children].map(n=>({tag:n.tagName,inert:n.inert}))})).catch(()=>null);
          await writeFile(out+'/contact-failure-'+width+'.json',JSON.stringify({error:String(e),state,diagnostics},null,2));
          await page.screenshot({path:out+'/contact-failure-'+width+'.png',animations:'disabled'}).catch(()=>{});
          console.log('Contact failure diagnostics',JSON.stringify({width,state,diagnostics}));
          throw e;
        } finally {page.off('pageerror',error);page.off('console',onConsole);page.off('requestfailed',onRequestFailed);page.off('response',onResponse);}
      });
      await check('partner anchors and community testimonials '+width,async()=>{
        await ready(page,'/partners');
        await page.getByRole('link',{name:'Explore opportunities',exact:true}).click();
        await page.waitForURL('**/partners#partner-opportunities',{timeout:5000});
        const target=page.locator('#partner-opportunities');
        assert(await target.evaluate(el=>el===document.activeElement),'Anchor target did not receive focus');
        await ready(page,'/community');
        const carousel=page.getByRole('region',{name:'Testimonials'});
        await carousel.scrollIntoViewIfNeeded();
        assert(await carousel.getByRole('button',{name:/Show testimonial/}).count()===6,'Expected six Community testimonials');
        const dot=carousel.getByRole('button',{name:'Show testimonial 2',exact:true});
        await dot.click();
        assert(await dot.getAttribute('aria-pressed')==='true','Testimonial selection did not update');
      });
    }
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(out+'/results.json',JSON.stringify(results,null,2)+'\n');
  console.log(JSON.stringify(results,null,2));
}
if(results.some(x=>x.status==='failed')) process.exitCode=1;
