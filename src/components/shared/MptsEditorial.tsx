import { getEventIndustryContext } from "@/lib/industryEvents";
import { formatEventDate, type EventItem } from "@/lib/events";
import { Audience, Narrative, Section } from "./EditorialEventSections";

export const isMptsReception = (event: EventItem) => event.id === 5;

/** MPTS presentation only; every paragraph remains in the existing CMS fields. */
export default function MptsEditorial({ event }: { event: EventItem }) {
  const show = getEventIndustryContext(event.id)?.event;
  return <>
    <Section title="After the Show"><Narrative text={event.description || ""} /></Section>
    <Audience text={event.whoAttends || ""} />
    {show?.startDate && show.endDate && <Section title="The trade show">
      <p>{show.name} runs from {formatEventDate(show.startDate)} to {formatEventDate(show.endDate)}.</p>
      <a href={show.sourceUrl} target="_blank" rel="noopener noreferrer" className="site-secondary-action mt-3 min-h-11">
        Official MPTS information <span className="sr-only">(opens in a new tab)</span>
      </a>
    </Section>}
  </>;
}
