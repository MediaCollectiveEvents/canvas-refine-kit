export type RepresentationCategory = {
  label: string;
  panellists: number;
  combined: number;
  panellistsPercent: number;
  combinedPercent: number;
};

export type RepresentationEvent = {
  id: string;
  name: string;
  draft: RepresentationCategory[] | null;
  approved: RepresentationCategory[] | null;
  revision: number;
};

export const representationGroups = [
  { label: 'Panellists', count: 'panellists', percent: 'panellistsPercent' },
  { label: 'Panellists and moderators combined', count: 'combined', percent: 'combinedPercent' },
] as const;

export function representationCsv(eventName: string, rows: RepresentationCategory[]) {
  const cell = (value: string | number) => {
    const text = String(value);
    return '"' + (/^\s*[=+@-]/.test(text) ? "'" + text : text).replaceAll('"', '""') + '"';
  };
  return [
    ['Event', 'Group', 'Gender category', 'Count', 'Percentage'],
    ...representationGroups.flatMap(group => rows.map(row =>
      [eventName, group.label, row.label, row[group.count], row[group.percent]])),
  ].map(row => row.map(cell).join(',')).join('\r\n');
}
