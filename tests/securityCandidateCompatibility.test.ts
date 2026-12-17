import assert from "node:assert/strict";
import test from "node:test";
import { contactSchema } from "../src/lib/contact";
import { zodResolver } from "@hookform/resolvers/zod";
import { demoUpdate, readWorkbook, writeReportWorkbook, reviewRows, demoBaseline } from "../src/lib/sponsor-reports/enriched-review";

test("actual contact schema accepts valid details and rejects malformed or oversized values", async () => {
  const valid = {fullName:" QA Example ",email:"qa@example.com",message:"Test only"};
  assert.equal(contactSchema.parse(valid).fullName,"QA Example");
  assert.equal(contactSchema.safeParse({...valid,email:"invalid"}).success,false);
  assert.equal(contactSchema.safeParse({...valid,message:"a".repeat(5001)}).success,false);
  assert.equal(contactSchema.safeParse({...valid,fullName:" "}).success,false);
  const resolve=zodResolver(contactSchema);
  const options={criteriaMode:"firstError" as const,fields:{},shouldUseNativeValidation:false};
  const accepted=await resolve(valid,{},options);
  assert.deepEqual(accepted.errors,{});
  const rejected=await resolve({...valid,email:"invalid"},{},options);
  assert.ok(rejected.errors.email);
});

test("synthetic owner report workbook can be written and read without altering identities", async () => {
  const exceljs=await import("exceljs");
  const Workbook=exceljs.Workbook??exceljs.default?.Workbook;
  const original=structuredClone(demoUpdate);
  const workbook=writeReportWorkbook(new Workbook(),original);
  const bytes=await workbook.xlsx.writeBuffer();
  const imported=new Workbook();
  await imported.xlsx.load(bytes);
  const parsed=readWorkbook(imported);
  assert.equal(parsed.rows.length,original.length);
  assert.deepEqual(parsed.rows.map(row=>row.email),original.map(row=>row.email));
  const review=reviewRows(parsed.rows,demoBaseline);
  assert.equal(review.added.length,1);
  assert.equal(review.removed.length,0);
  assert.equal(review.issues.filter(issue=>issue.blocking).length,0);
  assert.deepEqual(original,demoUpdate);
});
