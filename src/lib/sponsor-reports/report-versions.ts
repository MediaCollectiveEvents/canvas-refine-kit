import type { Guest } from './enriched-review';

export type Version = { id: number; name: string; at: string; rows: Guest[] };
export type ArchivedGuest = Guest & { attendance: string; londonDate: string; source: string };
type StoredVersion = Omit<Version, 'rows'> & { rows: Record<string, unknown>[] };

export function isCsvArchive(version: StoredVersion) {
  return version.rows.some(row => 'First name' in row || 'Last name' in row);
}

export function readArchivedGuests(version: StoredVersion): ArchivedGuest[] {
  return version.rows.map((row, index) => {
    const value = (key: string) => typeof row[key] === 'string' ? row[key] as string : '';
    return {
      firstName: value('First name'), lastName: value('Last name'), email: value('Email'),
      company: value('Company'), jobTitle: value('Job title'), linkedin: value('LinkedIn URL'),
      attendance: value('Attendance status'), londonDate: value('Registration date (London)'),
      source: value('Source'), attendeeId: '', sourceRow: index + 2,
    };
  });
}

export function currentReport(versions: Version[], revision: number) {
  const version = versions.find(candidate => candidate.id === revision);
  return version && !isCsvArchive(version) ? version : undefined;
}
