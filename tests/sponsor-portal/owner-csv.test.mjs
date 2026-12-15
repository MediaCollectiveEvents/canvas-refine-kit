import fs from 'node:fs/promises';import ts from 'typescript';import assert from 'node:assert/strict';
const js=ts.transpileModule(await fs.readFile('src/lib/sponsor-reports/owner-registrants-csv.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const{ownerRegistrantsCsv}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const csv=ownerRegistrantsCsv([{firstName:'Zoë',lastName:'Smith, Jones',email:'test@example.invalid',company:'A "Company"',jobTitle:' =HYPERLINK("bad")',linkedin:'https://www.linkedin.com/in/test'}]);
assert(csv.startsWith('\uFEFF'));assert(csv.includes('"Smith, Jones"'));assert(csv.includes('"A ""Company"""'));assert(csv.includes('"\' =HYPERLINK'));assert(csv.includes('Zoë'));assert(csv.includes('test@example.invalid'));assert(csv.includes('\r\n'));
console.log('PASS owner CSV preserves Unicode and quoted fields and neutralises spreadsheet formulas');
const{withRegistrationDates}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const base={firstName:'Example',lastName:'Guest',email:'e@example.invalid',company:'Example',jobTitle:'Director'};
let dated=withRegistrationDates([base],[{...base,registeredAt:'2026-11-19T10:30:00Z'}]);assert.equal(dated[0].registeredAt,'2026-11-19T10:30:00Z');assert(ownerRegistrantsCsv(dated).includes('19/11/2026'));
assert.equal(withRegistrationDates([base],[{...base,registeredAt:'2026-11-18T10:30:00Z'},{...base,registeredAt:'2026-11-19T10:30:00Z'}])[0].registeredAt,'');
assert(ownerRegistrantsCsv([{...base,registeredAt:'2026-06-01T23:30:00Z'}]).includes('02/06/2026'));
console.log('PASS matched registration dates, unknown/ambiguous dates blank and London timezone');

const versionsJs = ts.transpileModule(await fs.readFile('src/lib/sponsor-reports/report-versions.ts','utf8'), {
  compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}
}).outputText;
const {currentReport,isCsvArchive,readArchivedGuests} = await import('data:text/javascript;base64,'+Buffer.from(versionsJs).toString('base64'));
const source = {'First name':'Fixture','Last name':'Guest','Email':'guest@example.invalid','Company':'Fixture Studio','Job title':'Producer','LinkedIn URL':'','Registration date (London)':'19/11/2026','Attendance status':'No show','Source':'Archive'};
const archive = {id:4,rows:[source]};
const active = {id:3,rows:[base]};
assert.equal(currentReport([active,archive],3),active);
assert.equal(currentReport([active,archive],0),undefined);
assert.equal(currentReport([active,archive],4),undefined);
assert(isCsvArchive(archive));
assert.deepEqual(readArchivedGuests(archive)[0],{
  firstName:'Fixture',lastName:'Guest',email:'guest@example.invalid',company:'Fixture Studio',
  jobTitle:'Producer',linkedin:'',londonDate:'19/11/2026',attendance:'No show',source:'Archive',attendeeId:'',sourceRow:2,
});
assert(!ownerRegistrantsCsv([readArchivedGuests(archive)[0]]).includes('undefined'));
assert.equal(source['Attendance status'],'No show');
console.log('PASS owner report follows the active revision and reads the original CSV archive without editing it');
