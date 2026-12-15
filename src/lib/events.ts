import { getTopicById, normalizeTaxonomyMetadata, type TaxonomyMetadata } from "./taxonomy";
import aggregateContent from "@/content/events.json";

export interface EventIdentity {
  readonly routeAliases: readonly string[];
  readonly registrationId: string;
  readonly registrationTitle?: string;
}

// Only the existing caller/form mappings are confirmed. Named routes remain unassigned.
export const EVENT_IDENTITIES: Readonly<Partial<Record<number, EventIdentity>>> = Object.freeze({
  1: { routeAliases: [], registrationId: "nab-review" },
  2: { routeAliases: [], registrationId: "mpts-drinks", registrationTitle: "The Media Collective – MPTS 2026 – After Show Drinks Reception" },
  3: { routeAliases: [], registrationId: "networking-breakfast", registrationTitle: "Join us at The Media Collective Networking Breakfast @ IBC 2026" },
});

export const PROTECTED_EVENT_IDS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);

// Confirmed independent organiser, bound to the existing stable event identity.
// Association/sponsor names are not evidence of who organises an event.
const partnerOrganisers: Readonly<Partial<Record<number, string>>> = Object.freeze({ 8: "Greenline" });

export function getPartnerOrganiser(event: EventItem): string | undefined {
  if (!event.partnerEvent) return undefined;
  return partnerOrganisers[event.id] || event.attendanceStatement?.match(/Organiser:\s*([^\.\n]+)/i)?.[1].trim();
}

export type EventExperienceCategory = "networking-social" | "conference-aligned" | "knowledge-discussion";

export const EVENT_EXPERIENCE_LABELS: Readonly<Record<EventExperienceCategory, string>> = {
  "networking-social": "Networking & social",
  "conference-aligned": "Conference-aligned",
  "knowledge-discussion": "Knowledge & discussion",
};

export type EventExperienceFilter = "all" | EventExperienceCategory;

export const EVENT_EXPERIENCE_FILTERS: readonly { value: EventExperienceFilter; label: string }[] = [
  { value: "all", label: "All events" },
  ...Object.entries(EVENT_EXPERIENCE_LABELS).map(([value, label]) => ({ value: value as EventExperienceCategory, label })),
];

// Filtering retains the caller's date/status ordering and never infers categories.
export function filterEventsByExperience(events: EventItem[], category: EventExperienceFilter): EventItem[] {
  return events.filter(event => category === "all" || event.experienceCategories?.includes(category));
}

const experienceCategories = new Set<EventExperienceCategory>([
  "networking-social", "conference-aligned", "knowledge-discussion",
]);

export const EVENT_FORMAT_TAGS = [
  "networking", "social", "industry-forum", "discussion", "breakfast", "lunch", "dinner", "reception", "drinks", "journey",
] as const;
export type EventFormatTag = typeof EVENT_FORMAT_TAGS[number];

export function normalizeEventFormatTags(value: unknown): EventFormatTag[] {
  return Array.isArray(value) ? [...new Set<EventFormatTag>(["networking", ...value.filter((tag): tag is EventFormatTag =>
    typeof tag === "string" && (EVENT_FORMAT_TAGS as readonly string[]).includes(tag))])] : ["networking"];
}

export const EVENT_CONFERENCE_TAGS = ["IBC", "MPTS", "NAB", "LSE"] as const;
export type EventConferenceTag = typeof EVENT_CONFERENCE_TAGS[number];
export const EVENT_THEME_TAGS = [
  "AI", "Monetisation", "UX", "Streaming", "Broadcast", "Live sports", "Platforms", "Distribution",
  "Infrastructure", "Production", "Advertising", "Content", "Data", "Cloud", "Sustainability",
] as const;
export type EventThemeTag = typeof EVENT_THEME_TAGS[number];

function normalizeControlledTags<T extends string>(value: unknown, allowed: readonly T[]): T[] {
  return Array.isArray(value) ? [...new Set(value.filter((tag): tag is T =>
    typeof tag === "string" && (allowed as readonly string[]).includes(tag)))] : [];
}
export const normalizeEventConferenceTags = (value: unknown) => normalizeControlledTags(value, EVENT_CONFERENCE_TAGS);
export const normalizeEventThemeTags = (value: unknown) => normalizeControlledTags(value, EVENT_THEME_TAGS);

export interface EventPanel extends TaxonomyMetadata {
  title: string;
  time?: string;
  description?: string;
  moderatorId?: string;
  speakerIds?: string[];
}

export interface EventItem extends TaxonomyMetadata {
  id: number;
  sponsorIds?: string[];
  mediaPartnerIds?: string[];
  coHostIds?: string[];
  speakerIds?: string[];
  panels?: EventPanel[];
  capacity?: number;
  historyLabel?: string;
  capacity_number?: number;
  capacity_label?: string;
  card_summary?: string;
  subtitle?: string;
  heroHighlights?: string[];
  partnerEvent?: boolean;
  partnerEventCopy?: string;
  departure?: string;
  destination?: string;
  ctaLabel?: string;
  statusLabel?: string;
  image?: string;
  whoAttends?: string;
  whyAttend?: string[];
  whatToExpect?: string[];
  programme?: { time?: string; description: string }[];
  partners?: { name: string; logo?: string; url?: string }[];
  attendanceStatement?: string;
  ctaHeading?: string;
  ctaCopy?: string;
  registrationLink?: string;
  seoTitle?: string;
  seoDescription?: string;
  socialImage?: string;
  formatTags?: EventFormatTag[];
  conferenceAlignment?: EventConferenceTag[];
  themeTags?: EventThemeTag[];
  experienceCategories?: EventExperienceCategory[];
  startsAt?: string;
  endsAt?: string;
  timeZone?: string;
  title: string;
  date: string;
  location: string;
  venue: string;
  type: string;
  imageKey?: string;
  time?: string;
  summary?: string;
  description?: string;
  details?: string;
  format?: string;
  conferenceAligned?: boolean;
  inviteOnly?: boolean;
  complimentary?: boolean;
}

/** Display existing reviewed topics only for knowledge/discussion programmes. */
export function getEventTopicLabels(event: EventItem): string[] {
  if (!event.experienceCategories?.includes("knowledge-discussion")) return [];
  return [...new Set(event.topics ?? [])].flatMap(id => {
    const topic = getTopicById(id);
    return topic ? [topic.label] : [];
  });
}

interface EventHero {
  title: string;
  eyebrow?: string;
  description?: string;
  image?: string;
  cta?: { label: string; url: string };
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function textList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && !!item.trim()) : [];
}

function referenceIds(value: unknown): string[] {
  return [...new Set(textList(value).filter(id => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)))];
}

// Editorial links can be local paths or HTTP(S), never executable URL schemes.
function editorialUrl(value: unknown): string {
  const url = text(value).trim();
  return /^(https?:\/\/|\/(?!\/))/.test(url) ? url : "";
}

function rows(source: unknown): unknown[] {
  const events = Array.isArray(source) ? source : record(source).events;
  return Array.isArray(events) ? events : [];
}

function validId(id: unknown): id is number {
  return typeof id === "number" && Number.isSafeInteger(id) && id > 0;
}

// Keep the existing listing/detail/JSON-LD precedence everywhere, including
// editorial programme displays. Invalid values are diagnosed before CMS saves.
export function getEventCapacity(event: { capacity?: unknown; capacity_number?: unknown }): number | undefined {
  return validId(event.capacity) ? event.capacity : validId(event.capacity_number) ? event.capacity_number : undefined;
}

export function getCapacityIssues(event: { capacity?: unknown; capacity_number?: unknown }): string[] {
  const issues: string[] = [];
  for (const key of ["capacity", "capacity_number"] as const) {
    if (event[key] != null && !validId(event[key])) issues.push(`${key} must be a positive whole number.`);
  }
  if (validId(event.capacity) && validId(event.capacity_number) && event.capacity !== event.capacity_number) {
    issues.push(`Conflicting capacity (${event.capacity}) and capacity_number (${event.capacity_number}); make them agree or leave one blank.`);
  }
  return issues;
}

export function getEventIssues(source: unknown = aggregateContent): string[] {
  const counts = new Map<number, number>();
  const issues: string[] = [];
  const checkReferences = (value: unknown, label: string) => {
    if (value === undefined) return;
    if (!Array.isArray(value)) { issues.push(`${label} must be a list of stable IDs.`); return; }
    const seen = new Set<string>();
    value.forEach(id => {
      if (typeof id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) issues.push(`${label} contains an invalid stable ID.`);
      else if (seen.has(id)) issues.push(`${label} repeats ${id}.`);
      else seen.add(id);
    });
  };
  rows(source).forEach((value, index) => {
    const row = record(value);
    const { id } = row;
    if (!validId(id)) issues.push(`Event ${index + 1} needs a unique positive integer ID.`);
    else counts.set(id, (counts.get(id) ?? 0) + 1);
    issues.push(...getCapacityIssues(row).map(issue => `Event ${id ?? index + 1}: ${issue}`));
    checkReferences(row.sponsorIds, `Event ${index + 1} sponsors`);
    checkReferences(row.mediaPartnerIds, `Event ${index + 1} media partners`);
    checkReferences(row.coHostIds, `Event ${index + 1} co-hosts`);
    checkReferences(row.speakerIds, `Event ${index + 1} speakers`);
    if (row.panels !== undefined && !Array.isArray(row.panels)) issues.push(`Event ${index + 1} panels must be a list.`);
    if (Array.isArray(row.panels)) row.panels.forEach((value, panelIndex) => {
      const panel = record(value);
      const label = `Event ${index + 1} panel ${panelIndex + 1}`;
      if (!text(panel.title).trim()) issues.push(`${label} needs a title.`);
      checkReferences(panel.speakerIds, `${label} speakers`);
      if (panel.moderatorId !== undefined && panel.moderatorId !== "") checkReferences([panel.moderatorId], `${label} moderator`);
    });
  });
  counts.forEach((count, id) => {
    if (count > 1) issues.push(`Event ID ${id} is duplicated; its records cannot be resolved safely.`);
  });
  return issues;
}

export function getEventEditIssues(source: unknown, baseline: unknown = aggregateContent): string[] {
  const issues = getEventIssues(source);
  const protectedIds = new Set([...PROTECTED_EVENT_IDS, ...rows(baseline).map(value => record(value).id).filter(validId)]);
  const draftIds = new Set(rows(source).map(value => record(value).id).filter(validId));
  for (const id of protectedIds) if (!draftIds.has(id)) issues.push(`Keep event ID ${id}; existing event URLs and references must not be removed or renumbered.`);
  return issues;
}

export function normalizeEvents(source: unknown = aggregateContent): EventItem[] {
  const records = rows(source).map(record);
  const counts = new Map<number, number>();
  records.forEach(({ id }) => {
    if (validId(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
  });
  return records.filter(row => validId(row.id) && counts.get(row.id) === 1).map(row => ({
    id: row.id as number,
    sponsorIds: referenceIds(row.sponsorIds),
    mediaPartnerIds: referenceIds(row.mediaPartnerIds),
    coHostIds: referenceIds(row.coHostIds),
    speakerIds: referenceIds(row.speakerIds),
    panels: Array.isArray(row.panels) ? row.panels.map(record).filter(item => text(item.title).trim())
      .map(item => ({ ...normalizeTaxonomyMetadata(item), title: text(item.title).trim(), time: text(item.time), description: text(item.description),
        moderatorId: referenceIds([item.moderatorId])[0], speakerIds: referenceIds(item.speakerIds) })) : [],
    historyLabel: text(row.historyLabel),
    heroHighlights: textList(row.heroHighlights),
    partnerEvent: row.partnerEvent === true, partnerEventCopy: text(row.partnerEventCopy),
    departure: text(row.departure), destination: text(row.destination), ctaLabel: text(row.ctaLabel),
    subtitle: text(row.subtitle), statusLabel: text(row.statusLabel), image: editorialUrl(row.image),
    whoAttends: text(row.whoAttends), whyAttend: textList(row.whyAttend), whatToExpect: textList(row.whatToExpect),
    programme: Array.isArray(row.programme) ? row.programme.map(record).filter(item => text(item.description).trim())
      .map(item => ({ time: text(item.time), description: text(item.description) })) : [],
    partners: Array.isArray(row.partners) ? row.partners.map(record).filter(item => text(item.name).trim())
      .map(item => ({ name: text(item.name), logo: editorialUrl(item.logo), url: editorialUrl(item.url) })) : [],
    attendanceStatement: text(row.attendanceStatement), ctaHeading: text(row.ctaHeading), ctaCopy: text(row.ctaCopy),
    registrationLink: editorialUrl(row.registrationLink), seoTitle: text(row.seoTitle),
    seoDescription: text(row.seoDescription), socialImage: editorialUrl(row.socialImage),
    capacity: typeof row.capacity === "number" && Number.isSafeInteger(row.capacity) && row.capacity > 0
      ? row.capacity : undefined,
    capacity_number: typeof row.capacity_number === "number" && Number.isSafeInteger(row.capacity_number) && row.capacity_number > 0
      ? row.capacity_number : undefined,
    capacity_label: text(row.capacity_label), card_summary: text(row.card_summary),
    ...normalizeTaxonomyMetadata(row),
    formatTags: normalizeEventFormatTags(row.formatTags),
    conferenceAlignment: normalizeEventConferenceTags(row.conferenceAlignment),
    themeTags: normalizeEventThemeTags(row.themeTags),
    experienceCategories: Array.isArray(row.experienceCategories)
      ? [...new Set(row.experienceCategories.filter((value): value is EventExperienceCategory =>
        typeof value === "string" && experienceCategories.has(value as EventExperienceCategory)))]
      : undefined,
    startsAt: typeof row.startsAt === "string" ? row.startsAt : undefined,
    endsAt: typeof row.endsAt === "string" ? row.endsAt : undefined,
    timeZone: typeof row.timeZone === "string" ? row.timeZone : undefined,
    title: text(row.title), date: text(row.date), location: text(row.location),
    venue: text(row.venue), type: text(row.type), imageKey: text(row.imageKey),
    time: text(row.time), summary: text(row.summary), description: text(row.description),
    details: text(row.details), format: text(row.format),
    conferenceAligned: row.conferenceAligned === true,
    inviteOnly: row.inviteOnly === true, complimentary: row.complimentary === true,
  }));
}

export function getEventContent(source: unknown = aggregateContent) {
  const root = record(source);
  const hero = record(root.hero);
  const cta = record(hero.cta);
  const intro = record(root.intro);
  return {
    hero: {
      title: text(hero.title), eyebrow: text(hero.eyebrow), description: text(hero.description),
      image: text(hero.image),
      cta: { label: text(cta.label), url: text(cta.url) },
    } satisfies EventHero,
    intro: { title: text(intro.title), body: text(intro.body) },
    events: normalizeEvents(source),
  };
}

export function getLondonCalendarDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find(value => value.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function getEventCountdownDays(date: string, now = new Date()): number | undefined {
  const calendarDate = date.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(calendarDate)) return undefined;
  const eventDay = Date.parse(`${calendarDate}T00:00:00Z`);
  if (!Number.isFinite(eventDay) || new Date(eventDay).toISOString().slice(0, 10) !== calendarDate) return undefined;
  const today = Date.parse(`${getLondonCalendarDate(now)}T00:00:00Z`);
  return Math.max(0, (eventDay - today) / 86_400_000);
}

export function isPastEventDate(date: string, now = new Date()): boolean {
  const today = getLondonCalendarDate(now);
  return !!date && /^\d{4}-\d{2}-\d{2}/.test(date) && date.slice(0, 10) < today;
}

export function isPastEvent(event: EventItem, now = new Date()): boolean {
  return event.type === "past" || isPastEventDate(event.date, now);
}

export function sortEvents(events: EventItem[], order: "asc" | "desc" = "asc"): EventItem[] {
  return [...events].sort((a, b) => {
    const aDate = Date.parse(a.date);
    const bDate = Date.parse(b.date);
    if (!Number.isFinite(aDate)) return Number.isFinite(bDate) ? 1 : a.id - b.id;
    if (!Number.isFinite(bDate)) return -1;
    return (order === "asc" ? aDate - bDate : bDate - aDate) || a.id - b.id;
  });
}

export function getAllEvents(source: unknown = aggregateContent): EventItem[] {
  return sortEvents(normalizeEvents(source));
}

// Discovery by approved category overlap only, never an endorsement or inferred relationship.
export function getRelatedEvents(current: EventItem, source: unknown = aggregateContent): EventItem[] {
  const categories = new Set(current.experienceCategories?.filter(category => experienceCategories.has(category)));
  const currentDate = Date.parse(current.date);
  return getAllEvents(source).filter(event => event.id !== current.id).map(event => {
    const shared = new Set(event.experienceCategories?.filter(category => categories.has(category))).size;
    const date = Date.parse(event.date);
    const distance = Number.isFinite(currentDate) && Number.isFinite(date) ? Math.abs(date - currentDate) : Infinity;
    return { event, shared, distance };
  }).filter(candidate => candidate.shared > 0).sort((a, b) =>
    b.shared - a.shared || (a.distance === b.distance ? 0 : a.distance - b.distance) || a.event.id - b.event.id
  ).slice(0, 2).map(candidate => candidate.event);
}

export function getUpcomingEvents(limit?: number, source: unknown = aggregateContent, now = new Date()): EventItem[] {
  const events = getAllEvents(source).filter(event => !isPastEvent(event, now));
  return typeof limit === "number" ? events.slice(0, limit) : events;
}

export function getPastEvents(source: unknown = aggregateContent, now = new Date()): EventItem[] {
  return sortEvents(normalizeEvents(source).filter(event => isPastEvent(event, now)), "desc");
}

export function getEventById(identifier: string | number | undefined, source: unknown = aggregateContent): EventItem | undefined {
  if (identifier === undefined) return undefined;
  const events = normalizeEvents(source);
  return events.find(event => String(event.id) === String(identifier)) ??
    events.find(event => EVENT_IDENTITIES[event.id]?.routeAliases.includes(String(identifier)));
}

export function getRegistrationId(id: number, source: unknown = aggregateContent): string | undefined {
  return getEventById(id, source) ? EVENT_IDENTITIES[id]?.registrationId : undefined;
}

// CTA eligibility only: historical mappings and form options remain intact.
export function getAttendanceRegistrationId(event: EventItem, source: unknown = aggregateContent, now = new Date()): string | undefined {
  return isPastEvent(event, now) ? undefined : getRegistrationId(event.id, source);
}

export function formatEventDate(date: string): string {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
}

const REGISTRATION_DISPLAY_LABELS: Readonly<Record<string, string>> = {
  "nab-review": "NAB Review",
  "mpts-drinks": "MPTS Reception",
  "networking-breakfast": "IBC Breakfast",
  "all-events": "All future Media Collective events",
};

// Keep edition-specific submission labels separate from future-series display copy.
// Existing behaviour allows past events. Only explicitly mapped events are selectable.
export function getRegistrationOptions(source: unknown = aggregateContent): { id: string; label: string; displayLabel: string }[] {
  const options = getAllEvents(source).flatMap(event => {
    const id = getRegistrationId(event.id, source);
    if (!id) return [];
    const title = EVENT_IDENTITIES[event.id]?.registrationTitle ?? event.title;
    const label = `${title}${event.location ? ` - ${event.location}` : ""}${event.date ? ` (${formatEventDate(event.date)})` : ""}`;
    return [{ id, label, displayLabel: REGISTRATION_DISPLAY_LABELS[id] ?? label }];
  });
  return [...options, { id: "all-events", label: "All Events", displayLabel: REGISTRATION_DISPLAY_LABELS["all-events"] }];
}

export interface EventPlannerMonth {
  month: number;
  events: EventItem[];
  announcedCount: number;
}

export function getEventYear(event: EventItem): number | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(event.date)) return undefined;
  const date = new Date(`${event.date}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== event.date) return undefined;
  return Number(event.date.slice(0, 4));
}

export function getEventMonths(year: number, category: EventExperienceFilter = "all", source: unknown = aggregateContent): EventPlannerMonth[] {
  const events = getAllEvents(source).filter(event => getEventYear(event) === year);
  return Array.from({ length: 12 }, (_, index) => {
    const announced = events.filter(event => Number(event.date.slice(5, 7)) === index + 1);
    return { month: index + 1, events: filterEventsByExperience(announced, category), announcedCount: announced.length };
  });
}

export function getPlannerEmptyMessage(month: EventPlannerMonth): string | undefined {
  if (month.events.length) return undefined;
  return month.announcedCount ? "No matching events this month" : "No events announced";
}
