import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { formatEventDate, getUpcomingEvents } from "@/lib/events";

interface EventsSectionProps {
  section?: { heading?: string; description?: string; note?: string; cta?: { label?: string; url?: string }; secondaryCta?: { label?: string; url?: string } };
  onRegisterClick?: () => void;
}

// A compact homepage signpost. The dedicated event page holds the programme,
// admission information and invitation form; this banner has one destination.
export default function EventsSection(_props: EventsSectionProps) {
  const event = getUpcomingEvents().find(event => !event.partnerEvent);
  if (!event) return null;
  const location = [event.venue, event.location?.split(",").slice(-1)[0].trim()]
    .filter(Boolean).filter((value, index, list) => list.indexOf(value) === index).join(", ");
  return (
    <section id="next-event" aria-label="Next event" className="site-gutter border-y border-[#35C5BB]/20 bg-[#172b31] py-4 text-[#f7f3eb] sm:py-5">
      <article className="site-container grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-5 lg:gap-8">
        <div className="grid min-w-0 gap-2 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-6">
          <p className="font-body text-xs font-semibold uppercase tracking-wider text-[#8FC7C1]">Next event</p>
          <div className="min-w-0">
            <h2 className="font-display text-xl font-medium leading-snug sm:text-2xl">{event.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#f7f3eb]/80 sm:text-base">
              <time dateTime={event.date}>{formatEventDate(event.date)}</time>{location && <> · {location}</>}
            </p>
          </div>
        </div>
        <Link to={`/events/${event.id}`} className="site-secondary-action w-fit gap-2 justify-self-start sm:justify-self-end">
          View event details <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </article>
    </section>
  );
}
