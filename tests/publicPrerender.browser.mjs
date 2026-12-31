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
  const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const nextEvent = events.events.filter(e=>e.type!=='past' && !e.partnerEvent && e.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const archivePhotos=JSON.parse(await readFile('src/content/historicalEventPhotos.json','utf8'));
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
        if(item.path === '/' && nextEvent){
          const banner=page.locator('#next-event');
          assert.equal(await banner.count(),1);
          assert.ok(await banner.getByRole('heading',{name:nextEvent.title,exact:true}).isVisible());
          assert.equal(await banner.getByRole('link',{name:'View event details'}).getAttribute('href'),'/events/'+nextEvent.id);
          assert.equal(await banner.getByRole('link').count(),1);
          assert.equal(await banner.locator('button,img').count(),0);
          assert.equal(await page.locator('main header').first().getByRole('link',{name:'Explore events',exact:true}).getAttribute('href'),'#events-for-you');
          assert.equal(await page.locator('main header').first().getByRole('link',{name:'Partner with us',exact:true}).getAttribute('href'),'/partners');
          assert.equal(await page.locator('#events-for-you').getByRole('link',{name:'Find events',exact:true}).getAttribute('href'),'/events');
          assert.ok(await banner.evaluate(el=>{const r=el.getBoundingClientRect();return r.top<window.innerHeight && r.height<200;}),'compact banner above desktop fold');
          await page.setViewportSize({width:375,height:812});
          assert.ok(await banner.evaluate(el=>{const r=el.getBoundingClientRect();return r.width<=window.innerWidth+1 && el.scrollWidth<=el.clientWidth+1;}),'banner fits mobile viewport');
          await page.setViewportSize({width:1366,height:900});
        }
        const photoMatch=item.path.match(/^\/events\/(\d+)$/);
        if(photoMatch && archivePhotos[photoMatch[1]]){
          for(const photo of archivePhotos[photoMatch[1]]){
            const img=page.getByRole('img',{name:photo.alt,exact:true});
            await img.scrollIntoViewIfNeeded();
            assert.ok(await img.isVisible(),photo.src);
            await img.evaluate(el=>el.decode());
            assert.ok(await img.evaluate(el=>el.naturalWidth>0 && el.naturalHeight>0),photo.src);
            await page.setViewportSize({width:375,height:812});
            assert.ok(await img.evaluate(el=>el.getBoundingClientRect().width<=window.innerWidth+1),photo.src);
            await page.setViewportSize({width:1366,height:900});
          }
        }
        if(!js){
          if(item.path === '/events'){
            assert.ok(await page.getByRole('heading',{name:'Past events',exact:true}).isVisible(),'archive readable without JavaScript');
            assert.equal(await page.locator('#past-events a[href="/events/12"]').count(),1);
            assert.doesNotMatch(await page.locator('#past-events').innerText(), /\b\d+\s+(?:guests|participants|recorded attendees)\b/i);
          }
          const visible=await h1.evaluate(el=>{for(let n=el;n;n=n.parentElement){const c=getComputedStyle(n);if(c.opacity==='0'||c.visibility==='hidden'||c.display==='none')return false;}return true;});
          assert.ok(visible,item.path);
        }
      }
      if(js){
        if(nextEvent){
          await page.goto(origin+'/');await page.locator('[data-public-prerender]').waitFor({state:'detached'});
          const consent=page.getByRole('button',{name:'Reject analytics'});
          if(await consent.isVisible())await consent.click();
          await page.locator('#next-event').getByRole('link',{name:'View event details'}).click();
          await page.getByRole('heading',{name:nextEvent.title,exact:true}).waitFor({state:'visible'});
          assert.equal(new URL(page.url()).pathname,'/events/'+nextEvent.id);
        }
        await page.goto(origin+'/events/5');await page.locator('[data-public-prerender]').waitFor({state:'detached'});
        const cookies=page.getByRole('button',{name:'Reject analytics'});
        if(await cookies.isVisible())await cookies.click();
        await page.getByRole('button',{name:'Request an Invitation',exact:true}).first().click();
        await page.getByRole('dialog',{name:'Request an invitation'}).waitFor({state:'visible'});
        assert.equal(await page.getByRole('textbox',{name:'Full Name *'}).count(),1);
        await page.getByRole('button',{name:'Close',exact:true}).click();
        await page.goto(origin+'/events');
        await page.locator('[data-public-prerender]').waitFor({state:'detached'});
        await page.getByRole('button',{name:'Browse past events'}).click();
        await page.getByRole('heading',{name:'Past events',exact:true}).waitFor({state:'visible'});
        assert.doesNotMatch(await page.locator('#past-events').innerText(), /\b\d+\s+(?:guests|participants|recorded attendees)\b/i);
        await page.getByRole('button',{name:'Hide past events'}).click();
        await page.locator('#past-events').waitFor({state:'hidden'});
        await page.getByRole('button',{name:'Browse past events'}).click();
        for(const id of [1,2,3,4,9,10,11,12,13,14,15,16,17,18,19,20]){
          const link=page.locator('#past-events a[href="/events/'+id+'"]');
          assert.equal(await link.count(),1,'archive detail '+id);
          await link.waitFor({state:'visible'});
        }
        for(const photos of Object.values(archivePhotos)){
          const image=page.locator('#past-events').getByRole('img',{name:photos[0].alt,exact:true});
          await image.scrollIntoViewIfNeeded();await image.evaluate(el=>el.decode());
          assert.ok(await image.isVisible());
        }
        for(const year of [2026,2025,2024,2023,2022]) await page.locator('#archive-year-'+year).waitFor({state:'visible'});
        await page.locator('#past-events a[href="/events/12"]').click();
        await page.getByRole('heading',{name:'IBC Decompression Party 2026',exact:true}).waitFor({state:'visible'});
        assert.equal(await page.getByRole('button',{name:'Request an Invitation',exact:true}).count(),0);
        assert.ok(await page.getByRole('link',{name:'Browse upcoming events',exact:true}).first().isVisible());
        assert.equal(errors.length,0,errors.join('\n'));
      }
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
