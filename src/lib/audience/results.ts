export const outcomes = ['Attended', 'No show', 'Unable to attend', 'Unconfirmed', 'Unknown'] as const;

export interface AttendanceRow {
  event_id: string;
  person_id: string;
  company: string;
  title: string;
  function_area: string;
  seniority: string;
  side: string;
  category: string;
  status: typeof outcomes[number];
}

export function audienceTotals(rows: AttendanceRow[]) {
  const attended = rows.filter(row => row.status === 'Attended');
  const distinctAttendances = new Set(attended.map(row => JSON.stringify([row.event_id, row.person_id])));
  const eligibleOutcomes = rows.filter(row => row.status === 'Attended' || row.status === 'No show');
  return {
    uniqueAttendees: new Set(attended.map(row => row.person_id)).size,
    attendances: distinctAttendances.size,
    eligibleOutcomes: eligibleOutcomes.length,
    attendanceRate: eligibleOutcomes.length ? Math.round(attended.length / eligibleOutcomes.length * 100) : null,
    byStatus: Object.fromEntries(outcomes.map(status => [status, rows.filter(row => row.status === status).length])),
  };
}

export function smallCell(count: number) {
  return count > 0 && count < 5 ? 'Fewer than 5' : String(count);
}

export const filterFields = ['event_id','company','title','function_area','seniority','side','category'] as const;
export type AudienceFilters = Partial<Record<typeof filterFields[number], string>>;

export function filterAudience(rows: AttendanceRow[], filters: AudienceFilters) {
  return rows.filter(row => filterFields.every(field => {
    const query = filters[field]?.trim().toLowerCase();
    return !query || (field === 'event_id' ? row[field] === query : row[field].toLowerCase().includes(query));
  }));
}
