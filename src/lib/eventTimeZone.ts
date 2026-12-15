import { getEventCalendar } from "./eventCalendar";
import type { EventItem } from "./events";

export function getEventTimeZoneLabel(event: EventItem): string | undefined {
  if (!event.startsAt || !event.timeZone || !getEventCalendar(event)) return undefined;
  return new Intl.DateTimeFormat("en-GB", { timeZone: event.timeZone, timeZoneName: "short" })
    .formatToParts(new Date(event.startsAt)).find(part => part.type === "timeZoneName")?.value;
}

export function formatEventTime(event: EventItem): string | undefined {
  if (!event.time || /\b(?:GMT(?:[+-]\d+)?|BST|CET|CEST|UTC)\b/i.test(event.time)) return event.time;
  const zone = getEventTimeZoneLabel(event);
  return zone ? `${event.time} (${zone})` : event.time;
}
