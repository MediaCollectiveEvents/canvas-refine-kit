import assert from "node:assert/strict";
import test from "node:test";
import { getPlannerExportRows, buildPlannerWorkbook } from "../src/lib/plannerExport";

test("whole-year planner includes verified independent events and canonical events", () => {
  const rows = getPlannerExportRows(2027);
  assert.equal(rows.length, 15);
  assert.deepEqual(rows.map(row => row.startDate), rows.map(row => row.startDate).sort());
  assert.ok(rows.some(row => row.name === "DVB World 2027" && row.startDate === "2027-03-16"));
  assert.ok(rows.some(row => row.url === "https://www.mediacollective.events/events/5"));
  assert.equal(new Set(rows.map(row => row.name)).size, rows.length);
  assert.throws(() => getPlannerExportRows(2027.5));
});

test("workbook retains real date cells, official links, filters and notes", async () => {
  const { book, count, filename } = await buildPlannerWorkbook(2027);
  const sheet = book.getWorksheet("Events")!;
  assert.equal(filename, "media-collective-2027-year-planner.xlsx");
  assert.equal(sheet.rowCount, count + 1);
  assert.ok(sheet.getCell("A2").value instanceof Date);
  assert.ok(sheet.autoFilter);
  assert.ok(book.getWorksheet("About"));
  assert.ok((await book.xlsx.writeBuffer()).byteLength > 0);
});
