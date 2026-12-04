import type { EventItem } from "./events";
import type { Contributor, SponsorLogo } from "./contentMetadata";
import { getContributors, getContributorById } from "./contributors";
import { getOrganisations, getOrganisationById } from "./organisations";

export interface EventParticipantSources {
  organisations?: SponsorLogo[];
  contributors?: Contributor[];
}

// Event-owned references are explicit: a logo or reverse link never implies sponsorship.
export function getEventParticipants(event: EventItem, sources: EventParticipantSources = {}) {
  const organisations = sources.organisations ?? getOrganisations();
  const contributors = sources.contributors ?? getContributors();
  const speaker = (id?: string) => getContributorById(id, contributors);
  const speakers = (ids: readonly string[] = []) => [...new Set(ids)].flatMap(id => speaker(id) ?? []);
  const companies = (ids: readonly string[] = []) => [...new Set(ids)].flatMap(id => {
    const organisation = getOrganisationById(id, organisations);
    return organisation?.name?.trim() ? [organisation] : [];
  });
  return {
    sponsors: companies(event.sponsorIds),
    mediaPartners: companies(event.mediaPartnerIds),
    coHosts: companies(event.coHostIds),
    speakers: speakers(event.speakerIds),
    panels: (event.panels ?? []).map(panel => ({ ...panel,
      moderator: speaker(panel.moderatorId), speakers: speakers(panel.speakerIds),
    })),
  };
}

export function getEventParticipantIssues(event: EventItem, sources: EventParticipantSources = {}): string[] {
  const resolved = getEventParticipants(event, sources);
  const issues: string[] = [];
  const groups = [
    [event.sponsorIds, resolved.sponsors, "sponsor"],
    [event.mediaPartnerIds, resolved.mediaPartners, "media partner"],
    [event.coHostIds, resolved.coHosts, "co-host"],
  ] as const;
  for (const [ids, organisations, role] of groups) {
    for (const id of ids ?? []) {
      if (!organisations.some(organisation => organisation.id === id)) issues.push(`Event ${event.id}: unresolved ${role} ${id}. Add a unique organisation ID and name before linking it.`);
    }
  }
  const contributors = sources.contributors ?? getContributors();
  const checkSpeaker = (id: string) => {
    if (!getContributorById(id, contributors)) issues.push(`Event ${event.id}: unresolved speaker ${id}. Add a unique contributor ID and display name before linking it.`);
  };
  [...new Set([...(event.speakerIds ?? []), ...(event.panels ?? []).flatMap(panel =>
    [...(panel.speakerIds ?? []), ...(panel.moderatorId ? [panel.moderatorId] : [])])])].forEach(checkSpeaker);
  return issues;
}
