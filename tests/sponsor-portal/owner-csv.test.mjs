import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';
import assert from 'node:assert/strict';

const directory = await mkdtemp(join(tmpdir(), 'owner-csv-test-'));
let ownerRegistrantsCsv;
let withRegistrationDates;
try {
  for (const name of ['audience-profile', 'attendance', 'owner-registrants-csv']) {
    const source = await readFile(new URL(`../../src/lib/sponsor-reports/${name}.ts`, import.meta.url), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    await writeFile(join(directory, `${name}.js`), outputText);
  }
  const entry = join(directory, 'owner-registrants-csv.js');
  ({ ownerRegistrantsCsv, withRegistrationDates } = createRequire(entry)(entry));
} finally {
  await rm(directory, { recursive: true, force: true });
}

const csv=ownerRegistrantsCsv([{firstName:'Zoë',lastName:'Smith, Jones',email:'test@example.invalid',company:'A "Company"',jobTitle:' =HYPERLINK("bad")',linkedin:'https://www.linkedin.com/in/test'}]);
assert(csv.startsWith('\uFEFF'));assert(csv.includes('"Smith, Jones"'));assert(csv.includes('"A ""Company"""'));assert(csv.includes('"\' =HYPERLINK'));assert(csv.includes('Zoë'));assert(csv.includes('test@example.invalid'));assert(csv.includes('\r\n'));
console.log('PASS owner CSV preserves Unicode and quoted fields and neutralises spreadsheet formulas');
const base={firstName:'Example',lastName:'Guest',email:'e@example.invalid',company:'Example',jobTitle:'Director'};
let dated=withRegistrationDates([base],[{...base,registeredAt:'2026-11-19T10:30:00Z'}]);assert.equal(dated[0].registeredAt,'2026-11-19T10:30:00Z');assert(ownerRegistrantsCsv(dated).includes('19/11/2026'));
assert.equal(withRegistrationDates([base],[{...base,registeredAt:'2026-11-18T10:30:00Z'},{...base,registeredAt:'2026-11-19T10:30:00Z'}])[0].registeredAt,'');
assert(ownerRegistrantsCsv([{...base,registeredAt:'2026-06-01T23:30:00Z'}]).includes('02/06/2026'));
console.log('PASS matched registration dates, unknown/ambiguous dates blank and London timezone');
