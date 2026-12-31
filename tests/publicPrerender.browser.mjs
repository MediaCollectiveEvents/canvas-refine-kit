// Verify built site with JavaScript disabled and enabled. Uses a local static
// server mapping the canonical build inventory; this is not a live Apache test.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { getCanonicalRoutes, PRIVATE_CLIENT_SHELL_FILE } from '../src/lib/canonicalRoutes.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const types = {'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2'};
test('public prerender is readable, the SPA replaces it, and gated paths stay noindex', {timeout:240000}, async () => {
  const dist = resolve('dist');
  const events=JSON.parse(await readFile('src/content/events.json','utf8'));
  const routes = getCanonicalRoutes(events);
  const map = new Map(routes.map(r=>[r.path,r.file]));
  const server=createServer(async(req,res)=>{
    try{
      const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      const canonical=path.replace(/\/+$/,'') || '/';
      const entry=map.get(canonical) || (/^\/(off-air-survey(?:\/content)?|manage)$/.test(canonical) ? PRIVATE_CLIENT_SHELL_FILE : path.slice(1));
      const file=resolve(dist,entry);
      if(!file.startsWith(dist+'/')) throw Error('unmapped');
      const data=await readFile(file);
      res.writeHead(200, {'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(data);
    } catch {res.writeHead(404);res.end('Not found');}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try{
    browser=await chromium.launch({headless:true, ...(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {}),args:['--no-sandbox','--disable-dev-shm-usage']});
    for(const js of [false,true]){
      const context=await browser.newContext({javaScriptEnabled:js,viewport:{width:1366,height:900},reducedMotion:'reduce'});
      await context.route('**/*', route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
      const page=await context.newPage();
      const errors=[];page.on('pageerror', e=>errors.push(e.message));
      for(const item of routes){
        const response=await page.goto(origin+item.path,{waitUntil:'domcontentloaded'});
        assert.equal(response.status(),200,item.path);
        if(js) await page.locator('[data-public-prerender]').waitFor({state:'detached'});
        else assert.equal(await page.locator('[data-public-prerender]').count(),1,item.path);
        const h1=page.locator('main h1');
        await h1.waitFor({state:'visible'});assert.ok((await h1.innerText()).trim(),item.path);
        assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),item.url,item.path);
        assert.equal(await page.locator('main').count(),1,item.path);
        if(!js){
          const visible=await h1.evaluate(el=>{for(let n=el;n;n=n.parentElement){const c=getComputedStyle(n);if(c.opacity==='0'||c.visibility==='hidden'||c.display==='none')return false;}return true;});
          assert.ok(visible,item.path);
        }
      }
      if(js){
        await page.goto(origin+'/events/5');await page.locator('[data-public-prerender]').waitFor({state:'detached'});
        const cookies=page.getByRole('button',{name:'Reject analytics'});
        if(await cookies.isVisible())await cookies.click();
        await page.getByRole('button',{name:'Request an Invitation',exact:true}).first().click();
        await page.getByRole('dialog',{name:'Request an invitation'}).waitFor({state:'visible'});
        assert.equal(await page.getByRole('textbox',{name:'Full Name *'}).count(),1);
        await page.getByRole('button',{name:'Close',exact:true}).click();
        await page.goto(origin+'/events');
        await page.locator('[data-public-prerender]').waitFor({state:'detached'});
        await page.getByRole('button',{name:'Browse completed events'}).click();
        await page.getByRole('heading',{name:'Completed events',exact:true}).waitFor({state:'visible'});
        assert.equal(errors.length,0,errors.join('\n'));
      }
      await context.close();
    }
    // Test actual consent controls in clean desktop/mobile contexts. Block all
    // third-party traffic; count the browser's attempted script requests rather
    // than transmitting synthetic visits to a production analytics property.
    for(const viewport of [{width:1366,height:900},{width:390,height:844}]){
      const context=await browser.newContext({viewport,reducedMotion:'reduce'});
      const requests=[];
      await context.route('**/*',async route=>{
        const url=route.request().url();
        if(url.startsWith(origin+'/')) return route.continue();
        requests.push(url);
        return route.abort();
      });
      const page=await context.newPage();
      const policy=origin+'/privacy-policy/';
      const current=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tmc.analytics-consent.v2')||'null')?.choice);
      const analytics=()=>requests.filter(u=>/googletagmanager\.com|google-analytics\.com|cloudflareinsights\.com/.test(u));
      const banner=page.getByRole('region',{name:'Analytics preferences'});
      const accept=page.getByRole('button',{name:'Accept analytics',exact:true});
      const reject=page.getByRole('button',{name:'Reject analytics',exact:true});
      const settings=page.getByRole('main').getByRole('button',{name:'Cookie settings',exact:true});
      await page.goto(policy); await banner.waitFor({state:'visible'});
      assert.equal(await current(),undefined);assert.equal(analytics().length,0);
      assert.equal(requests.filter(u=>/fonts\.googleapis|fonts\.gstatic|recaptcha/.test(u)).length,0);
      const visual=async button=>button.evaluate(el=>{
        const c=getComputedStyle(el);return {color:c.color,borderColor:c.borderTopColor,background:c.backgroundColor,fontSize:c.fontSize,height:el.getBoundingClientRect().height};
      });
      const av=await visual(accept),rv=await visual(reject);
      assert.deepEqual(av,rv,'accept and reject have equal visual weighting and target height');
      assert.ok(av.height>=44);
      const contrast=await accept.evaluate(el=>{
        const luminance=rgb=>{const f=rgb.match(/\d+/g).slice(0,3).map(n=>Number(n)/255).map(n=>n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2];};
        const fg=luminance(getComputedStyle(el).color),bg=luminance(getComputedStyle(el.closest('section')).backgroundColor);
        return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
      });
      assert.ok(contrast>=4.5,'AA button text contrast');
      await reject.click();await banner.waitFor({state:'hidden'});assert.equal(await current(),'rejected');assert.equal(analytics().length,0);
      await page.reload();await page.locator('[data-public-prerender]').waitFor({state:'detached'});
      assert.equal(await banner.count(),0);assert.equal(analytics().length,0);
      await settings.focus();await settings.press('Enter');await banner.waitFor({state:'visible'});
      assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'Analytics preferences');
      await accept.click();await banner.waitFor({state:'hidden'});
      await page.waitForFunction(()=>document.getElementById('tmc-google-analytics')&&document.getElementById('tmc-cloudflare-analytics'));
      assert.equal(await current(),'accepted');
      await page.waitForFunction(()=>document.querySelectorAll('script#tmc-google-analytics,script#tmc-cloudflare-analytics').length===2);
      await page.reload();await page.waitForFunction(()=>document.getElementById('tmc-google-analytics')&&document.getElementById('tmc-cloudflare-analytics'));
      assert.equal(await current(),'accepted');
      assert.ok(analytics().some(u=>u.includes('googletagmanager.com'))&&analytics().some(u=>u.includes('cloudflareinsights.com')));
      await page.evaluate(()=>document.cookie='_ga=synthetic-test; Path=/');
      await settings.click();await reject.click();
      await page.getByRole('button',{name:'Keep current choice'}).click();
      assert.equal(await current(),'accepted');
      await reject.click();
      await Promise.all([page.waitForEvent('load'),page.getByRole('button',{name:'Reject and reload'}).click()]);
      await page.locator('[data-public-prerender]').waitFor({state:'detached'});
      assert.equal(await current(),'rejected');assert.equal(await page.locator('script#tmc-google-analytics,script#tmc-cloudflare-analytics').count(),0);
      assert.equal(await page.evaluate(()=>document.cookie.includes('_ga=')),false);
      const before=analytics().length;
      await page.reload();await page.locator('[data-public-prerender]').waitFor({state:'detached'});
      assert.equal(analytics().length,before);
      console.log('Privacy preference browser checks passed at '+viewport.width+'px; equal choices and contrast '+contrast.toFixed(2)+':1.');
      await context.close();
    }
    for(const path of ['/off-air-survey/','/off-air-survey/content/','/manage/']){
      const response=await fetch(origin+path);assert.equal(response.status,200);
      const body=await response.text();assert.match(body,/noindex, nofollow, noarchive/);
      assert.match(body,/<div id="root"><\/div>/);assert.doesNotMatch(body,/data-public-prerender|<main/);
    }
    console.log(`${routes.length} public pages tested in both JS modes; 3 protected raw HTML checks; form and archive opened without submission.`);
  }finally{await browser?.close();await new Promise(r=>server.close(r));}
});
