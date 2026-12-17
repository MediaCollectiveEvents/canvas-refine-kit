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
  const context=await setup(1440,900);
  const page=await context.newPage();
  await check('static article and summary navigation',async()=>{
    const path='/insights/off-air-2026-beyond-broadcast';
    const errors=[]; page.on('pageerror',e=>errors.push(String(e)));
    await ready(page,path);
    const summary=page.getByRole('link',{name:/minute summary/});
    await summary.waitFor();
    const href=await summary.getAttribute('href');
    assert(href===path+'?view=summary','Unexpected summary href '+href);
    await summary.click();
    try{
      await page.waitForURL(u=>u.pathname===path&&u.searchParams.get('view')==='summary',{timeout:8000});
      await page.getByRole('heading',{level:2,name:/minute summary/}).waitFor({timeout:8000});
      await page.screenshot({path:out+'/article-summary.png',fullPage:true});
      await page.getByRole('link',{name:/Full article/}).click();
      await page.waitForURL(u=>u.pathname===path&&!u.searchParams.has('view'),{timeout:8000});
      assert(!await page.getByRole('heading',{level:2,name:/minute summary/}).isVisible(),'Full article still shows summary');
      await page.goto(origin+href);
      await page.getByRole('heading',{level:2,name:/minute summary/}).waitFor({timeout:8000});
      assert(!errors.length,errors.join('; '));
    } catch(e) { console.log('Summary diagnostics',JSON.stringify({url:page.url(),href,headings:await page.locator('main h1, main h2').allTextContents(),errors}));await page.screenshot({path:out+'/article-failure.png',fullPage:true}).catch(()=>{});throw e;}
  });
  await context.close();
} finally {await browser.close();await writeFile(out+'/results.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));}
if(results.some(x=>x.status==='failed')) process.exitCode=1;
