import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE);
const browser=await chromium.launch({headless:true});
try{
 for(const origin of ['https://www.mediacollective.events','https://staging.mediacollective.events']){
  const context=await browser.newContext({serviceWorkers:'block'});
  await context.route('**/*',route=>route.request().url().startsWith(origin+'/')&&['GET','HEAD'].includes(route.request().method())?route.continue():route.abort());
  const page=await context.newPage();
  const response=await page.goto(origin+'/insights?verify='+Date.now(),{waitUntil:'domcontentloaded'});
  assert.ok(response?.ok(),origin+' Insights page unavailable');
  await page.getByRole('heading',{name:'OFF AIR: Is Normal Service Over?',exact:true}).waitFor();
  await page.getByRole('heading',{name:'Contribute to the conversation',exact:true}).waitFor();
  assert.equal(await page.getByText('Creating space for media industry connections',{exact:true}).count(),0);
  assert.equal(await page.getByRole('heading',{name:'Latest insights',exact:true}).count(),0);
  const removed=await page.request.get(origin+'/insights/authentic-relationships?verify='+Date.now());
  assert.equal(removed.status(),404,'Removed article should no longer resolve: '+origin);
  console.log('PASS '+origin+' — obsolete article and empty heading absent; featured article and contributor section present; old route 404');
  if(origin.includes('staging')){
   const survey=await page.request.get(origin+'/off-air-survey/');
   assert.ok(survey.ok(),'Staging survey unavailable');
   assert.match(await survey.text(),/Feedback questionnaire/);
   console.log('PASS staging questionnaire route');
  }
  await context.close();
 }
}finally{await browser.close();}
