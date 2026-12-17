// QA-only helper; not imported by the website or production build.
export async function createReviewWorkbook() {
  const exceljs=await import("exceljs");
  return exceljs.Workbook??exceljs.default?.Workbook;
}
