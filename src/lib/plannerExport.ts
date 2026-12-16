import { getAllEvents, getPartnerOrganiser, EVENT_EXPERIENCE_LABELS } from "./events";
import { getIndustryEvents, getIndustryPlannerMonths, isIndustryDate } from "./industryEvents";

export interface PlannerExportRow {
  startDate: string;
  endDate: string;
  name: string;
  organiser: string;
  location: string;
  type: string;
  status: string;
  url: string;
}

// Export the whole selected year, independent of interactive filters.
// Only approved website records are included, never unpublished research slots.
export function getPlannerExportRows(year: number): PlannerExportRow[] {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw Error("Invalid planner year");
  return getIndustryPlannerMonths(year, "all", getAllEvents(), getIndustryEvents().filter(event => event.status === "confirmed"))
    .flatMap(month => month.entries).flatMap((entry): PlannerExportRow[] => {
      if (entry.kind === "media-collective") {
        const event = entry.event;
        if (!isIndustryDate(event.date)) return [];
        return [{
          startDate: event.date, endDate: "", name: event.title,
          organiser: event.partnerEvent ? getPartnerOrganiser(event) ?? "" : "The Media Collective",
          location: [event.venue, event.location].filter(Boolean).join(" · "),
          type: event.partnerEvent ? "Partner event" : (event.experienceCategories ?? []).map(category => EVENT_EXPERIENCE_LABELS[category]).join(" / ") || "Media Collective event",
          status: "Announced", url: "https://www.mediacollective.events/events/" + event.id,
        }];
      }
      const event = entry.event;
      if (!isIndustryDate(event.startDate)) return [];
      return [{
        startDate: event.startDate, endDate: event.endDate ?? "", name: event.name,
        organiser: event.organiser, location: [event.city, event.country].filter(Boolean).join(" · "),
        type: event.category === "trade-show" ? "Industry show" : "Industry event",
        status: "Confirmed", url: event.sourceUrl,
      }];
    });
}

// Load ExcelJS only when building the file. Strings remain literal cell values.
export async function buildPlannerWorkbook(year: number) {
  const exceljs = await import("exceljs");
  // CommonJS ExcelJS may expose its constructor through the default export in Node,
  // while the browser build exposes the named export.
  const Workbook = exceljs.Workbook ?? (exceljs as typeof exceljs & { default?: typeof exceljs }).default?.Workbook;
  if (typeof Workbook !== "function") throw Error("Excel workbook support could not be loaded.");
  const rows = getPlannerExportRows(year);
  const book = new Workbook();
  book.creator = "The Media Collective";
  const sheet = book.addWorksheet("Events", { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = [
    { header: "Start date", key: "startDate", width: 15 },
    { header: "End date", key: "endDate", width: 15 },
    { header: "Event", key: "name", width: 52 },
    { header: "Organiser", key: "organiser", width: 28 },
    { header: "Location", key: "location", width: 38 },
    { header: "Event type", key: "type", width: 34 },
    { header: "Date status", key: "status", width: 18 },
    { header: "Official information", key: "url", width: 55 },
  ];
  sheet.getRow(1).height = 27;
  sheet.getRow(1).eachCell(cell => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF101D24" } };
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.alignment = { vertical: "middle" };
  });
  for (const row of rows) {
    const record = sheet.addRow({
      ...row,
      startDate: new Date(row.startDate + "T00:00:00Z"),
      endDate: row.endDate ? new Date(row.endDate + "T00:00:00Z") : null,
    });
    record.getCell(1).numFmt = "dd mmm yyyy";
    record.getCell(2).numFmt = "dd mmm yyyy";
    record.alignment = { vertical: "top", wrapText: true };
    if (record.number % 2 === 0) record.eachCell(cell => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEAF4F2" } };
    });
    if (/^https?:\/\//i.test(row.url)) {
      record.getCell(8).value = { text: row.url, hyperlink: row.url };
      record.getCell(8).font = { color: { argb: "FF245D55" }, underline: true };
    }
  }
  sheet.autoFilter = { from: "A1", to: "H" + Math.max(1, rows.length + 1) };
  const notes = book.addWorksheet("About");
  notes.getColumn(1).width = 105;
  notes.addRows([
    ["The Media Collective — " + year + " Year Event Planner"],
    ["Full-year snapshot generated " + new Date().toISOString().slice(0, 10) + ". Independent of on-screen filters."],
    ["Dates can change. Check the official event information before making arrangements."],
    ["External events are independently organised. A listing does not confirm attendance."],
    ["Blank end dates mean an end date has not been established in the published record."],
    ["Unverified and undated industry research records are excluded."],
  ]);
  notes.getRow(1).font = { bold: true, size: 16, color: { argb: "FF245D55" } };
  notes.eachRow(row => { row.alignment = { wrapText: true, vertical: "top" }; row.height = 32; });
  return { book, count: rows.length, filename: "media-collective-" + year + "-year-planner.xlsx" };
}

// Intentionally not exposed in the public UI until the download registration
// endpoint and privacy notice have been reviewed and tested.
