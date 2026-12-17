// Focused Phase 3C check against the actual owner workspace with synthetic, read-only data.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {writeFile,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');

test('MPTS overview reuses scoped owner settings and retains event navigation',async()=>{
 const fixture=resolve('.qa-phase3c-fixture.tsx');
 await writeFile(fixture,`
 import React from 'react';
 import {createRoot} from 'react-dom/client';
 import {useState} from 'react';
 import {OwnerWorkspaceProvider,OwnerWorkspaceNav,OwnerPanel} from '@/components/shared/OwnerWorkspace';
 import {MptsOwnerWorkspace} from '@/components/shared/MptsReportManagement';
 import '@/index.css';
 let failSettings=false;
 const calls=[];
 const client={
   async mptsReport(action){calls.push(action);
     if(action==='state')return {accepted:true,endsAt:'2099-05-12T19:00:00Z',rows:[]};
     if(action==='rows')return {syncedAt:'2026-12-17T12:00:00Z',rows:[]};
     if(action==='owner_settings'){if(failSettings)throw new Error('fixture failure');return {revision:1,teams:[{id:'a',name:'A',approved:true},{id:'b',name:'B',approved:false}],suggestions:[{guest:{firstName:'Test',lastName:'Guest',company:'Example'},team:'A',selectedAt:'2026-12-17'}]};}
     if(action==='attendance')return {closesAt:null,statuses:{}};
     throw new Error('Unexpected MPTS action '+action);
   },
   async mptsMedia(){return {images:[]};},
   async representationEvents(){return {events:[]};}
 };
 window.qa={calls,fail:()=>failSettings=true,recover:()=>failSettings=false};
 function Fixture(){const [event,setEvent]=useState('off-air');return <OwnerWorkspaceProvider event={event}><div><label>Selected event<select value={event} onChange={e=>setEvent(e.target.value)}><option value="off-air">OFF AIR</option><option value="mpts-reception-2027">MPTS</option></select></label><h1 id="owner-workspace-title" tabIndex={-1}>Event management</h1><OwnerWorkspaceNav/>{event==='off-air'?<OwnerPanel id="overview"><h2>OFF AIR overview</h2></OwnerPanel>:<MptsOwnerWorkspace client={client}/>}</div></OwnerWorkspaceProvider>;}
 createRoot(document.querySelector('#root')).render(<Fixture/>);
 `);
 let server,browser;
 try{
  server=await createServer({resolve:{dedupe:['react','react-dom']},server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'phase3c-fixture',configureServer(server){server.middlewares.use('/__phase3c',async(_req,res,next)=>{try{res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/__phase3c/index.html','<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/.qa-phase3c-fixture.tsx"></script></body></html>'));}catch(e){next(e);}});}}]});
  await server.listen();const address=server.httpServer.address();assert(address&&typeof address!=='string');
  const origin='http://127.0.0.1:'+address.port;
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.route('**/*',route=>route.request().url().startsWith(origin+'/')&&['GET','HEAD'].includes(route.request().method())?route.continue():route.abort());
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(origin+'/__phase3c');
  const select=page.getByRole('combobox',{name:'Selected event'});
  await select.selectOption('mpts-reception-2027');
  const stats=page.locator('.owner-overview-stats');
  await stats.getByText('MPTS · Approved partner teams',{exact:true}).waitFor();
  await page.waitForFunction(()=>document.querySelector('.owner-overview-stats')?.innerText.includes('1\nMPTS · Approved partner teams'));
  assert.match(await stats.innerText(),/0\s+MPTS · Registration snapshot records/);
  assert.match(await stats.innerText(),/1\s+MPTS · Guest suggestions/);
  assert.equal(await page.evaluate(()=>window.qa.calls.filter(x=>x==='owner_settings').length),1);
  await page.locator('.owner-quick-actions').getByRole('button',{name:'Event partners'}).click();
  await page.getByRole('heading',{name:'MPTS event partners',exact:true}).waitFor();
  await page.getByRole('navigation',{name:'Owner tools'}).getByRole('button',{name:'Overview',exact:true}).click();
  await page.evaluate(()=>window.qa.fail());
  await page.getByRole('button',{name:'Refresh event'}).click();
  await page.waitForFunction(()=>document.querySelector('.owner-overview-stats')?.innerText.includes('Unavailable\nMPTS · Approved partner teams'));
  await page.evaluate(()=>window.qa.recover());
  await page.getByRole('button',{name:'Refresh event'}).click();
  await page.waitForFunction(()=>document.querySelector('.owner-overview-stats')?.innerText.includes('1\nMPTS · Approved partner teams'));
  await select.selectOption('off-air');
  await page.getByRole('heading',{name:'OFF AIR overview'}).waitFor();
  assert.equal(await page.getByRole('heading',{name:'MPTS Reception 2027 overview'}).count(),0);
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();await server?.close();await unlink(fixture).catch(()=>{});}
});
