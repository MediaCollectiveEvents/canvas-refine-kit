import { getOrganisationById } from "./organisations";
import { getUpcomingEvents, type EventItem } from "./events";

// Organisation profiles share the same CMS copy on OFF AIR and the Team page.
export const offAirHostProfiles: Record<string, { paragraphs: string[]; focus: string }> = {
  "The Media Collective": {
    paragraphs: ["A curated network for leaders and innovators across media, entertainment and technology.", "Through events, executive gatherings and networking experiences, The Media Collective creates opportunities for fresh thinking, valuable introductions and industry collaboration."],
    focus: "Media • Technology • Networking • Executive Events • Community",
  },
  ...Object.fromEntries(["faultline", "decodetv"].flatMap(id => {
    const profile = getOrganisationById(id);
    return profile?.name && profile.description ? [[profile.name, {
      paragraphs: profile.description.split(/\n\s*\n/),
      focus: profile.contribution ?? "",
    }]] : [];
  })),
};

export const isOffAir = (event: EventItem) => event.id === 4;

// Resolve the requested existing editions from the canonical data, never new URLs.
export function getOffAirUpcomingEvents() {
  const upcoming = getUpcomingEvents();
  return ["mpts-networking-reception-2027", "greenline", "ibc-networking-breakfast-2027"]
    .flatMap(key => upcoming.find(event => event.imageKey === key) ?? []);
}
