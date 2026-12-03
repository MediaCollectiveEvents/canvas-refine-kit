import { organisations, seniorityGroup, seniorityGroups } from '@/lib/sponsor-reports/audience-profile';
import type { SponsorGuest } from '@/lib/sponsor-reports/guest-list';

type Props = {
  rows: SponsorGuest[] | null;
  attendees?: boolean;
  title?: string;
  compact?: boolean;
  classifySeniority?: typeof seniorityGroup;
  onOrganisation?: (name: string) => void;
  summary?: { organisations: ReturnType<typeof organisations>; directorShare: number };
};

export default function PartnerAudienceProfile({
  rows, onOrganisation, attendees = false, title, compact = false, summary, classifySeniority = seniorityGroup,
}: Props) {
  const total = rows?.length ?? 0;
  const groups = seniorityGroups.map(group => ({
    ...group,
    count: rows?.filter(row => classifySeniority(row.jobTitle) === group.id).length ?? 0,
  }));
  const companies = summary?.organisations ?? organisations(rows ?? []);
  const percentage = (count: number) => total ? count / total * 100 : 0;
  const directorShare = summary?.directorShare ?? Math.round(percentage(groups[0].count + groups[1].count));

  return (
    <section className={compact ? 'border-t border-white/15 pt-6' : 'mt-12'}>
      <h2 className="font-display text-[26px] font-semibold sm:text-3xl">{title ?? (attendees ? 'Attendee profile' : 'Registrant profile')}</h2>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="rounded-xl bg-[#122630] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Seniority</h3>
            <span className="text-xs text-white/65">Estimated from job titles</span>
          </div>
          {total > 0 && <p className="mt-3 text-sm text-white/75"><strong className="mr-2 font-display text-3xl text-primary">{directorShare}%</strong> director level or above</p>}
          <ul className="mt-4 space-y-3">
            {groups.map(group => (
              <li key={group.id}>
                <div className="mb-1 flex justify-between gap-2 text-sm text-white/80">
                  <span>{group.label}</span>
                  <span className="tabular-nums">{rows ? `${Math.round(percentage(group.count))}%` : '—'}</span>
                </div>
                <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full" style={{ width: `${percentage(group.count)}%`, background: group.color }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl bg-[#122630] p-5 sm:p-6">
          <h3 className="font-semibold">Organisations</h3>
          <p className="mt-4 text-white/75">
            <strong className="mr-3 font-display text-4xl font-semibold text-white">{rows ? companies.length : '—'}</strong>
            {attendees ? 'organisations represented by confirmed attendees' : 'organisations listed by registrants'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {companies.slice(0, 6).map(({ name, count }) => onOrganisation ? (
              <button key={name} type="button" onClick={() => onOrganisation(name)} className="rounded-full bg-[#1c3641] px-4 py-2 text-xs text-white/85 hover:bg-primary/20">
                {name}{count > 1 ? ` ×${count}` : ''}
              </button>
            ) : (
              <span key={name} className="rounded-full bg-[#1c3641] px-4 py-2 text-xs text-white/85">
                {name}{count > 1 ? ` ×${count}` : ''}
              </span>
            ))}
            {companies.length > 6 && <span className="rounded-full bg-[#1c3641] px-4 py-2 text-xs text-white/65">+{companies.length - 6} more</span>}
          </div>
          {onOrganisation && <button type="button" onClick={() => onOrganisation('')} className="mt-4 min-h-10 text-sm font-semibold text-primary underline underline-offset-4">
            {compact ? 'Explore the attendee directory' : 'Browse by organisation'}
          </button>}
        </div>
      </div>
    </section>
  );
}
