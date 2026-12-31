import { Link } from "react-router-dom";
import { responsiveEventImage, eventImageSizes } from "@/lib/imageDelivery";
// Shared listing content for the public events page and Decap draft preview.
import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

import PageHero from "@/components/shared/PageHero";
import EventTags from "@/components/shared/EventTags";
import OurEventsSection from "./OurEventsSection";
import EventCategoriesSection from "./EventCategoriesSection";
import eventsPageContent from "@/content/eventsPage.json";
import attendanceContent from "@/content/eventAttendance.json";
import historicalEventRecords from "@/content/historicalEventRecords.json";
import PageSection from "@/components/shared/PageSection";
import FAQSection from "./FAQSection";

import { getEventCapacity, getEventContent, getUpcomingEvents, getPastEvents, formatEventDate, isPastEvent, type EventItem } from "@/lib/events";

import { formatEventTime } from "@/lib/eventTimeZone";
import { isOffAir } from "@/lib/offAirEditorial";
import { getEventImage } from "@/lib/eventImages";
import { getHistoricalEventPhotos } from "@/lib/historicalEventPhotos";
import HistoricalEventPhoto from "@/components/shared/HistoricalEventPhoto";

interface EventCardProps {
  event: EventItem;
  index: number;
}

const EventCard: React.FC<EventCardProps> = ({ event, index }) => {
  const reducedMotion = useReducedMotion();
  const imageSrc = getEventImage(event, false);
  const imageOnRight = index % 2 === 1;
  const textColumn = imageOnRight ? "lg:col-start-1" : "lg:col-start-2";
  const capacity = getEventCapacity(event);
  return (
    <motion.article
      initial={reducedMotion ? false : { opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.6 }}
      viewport={{ once: true }}
      className={`grid items-start gap-y-4 border-b border-white/10 pb-8 last:border-0 site-event-grid ${imageOnRight ? "site-event-grid-reversed" : ""} lg:gap-y-5 lg:pb-12`}
    >
      <div className={`col-span-2 lg:col-span-1 lg:row-start-1 ${textColumn}`}>
        <p className="mb-3 font-display text-base font-medium text-primary"><time dateTime={event.date}>{formatEventDate(event.date)}</time>{isPastEvent(event) && <span className="ml-3 text-muted-foreground">Past event</span>}</p>
        <h4 className="font-display text-2xl font-light leading-tight text-white md:text-3xl lg:text-4xl">{event.title}</h4>
        {event.historyLabel && <p className="mt-3 font-body text-sm text-white/65">{event.historyLabel}</p>}
      </div>
      <figure className={`col-start-1 row-start-2 lg:row-start-1 lg:row-span-2 ${imageOnRight ? "lg:col-start-2" : "lg:col-start-1"}`}>
        {imageSrc && <img {...responsiveEventImage(imageSrc, eventImageSizes.listing)} alt="" loading="lazy" width={1080} height={1080} className="aspect-square w-full rounded-xl object-contain" />}
      </figure>
      <div className={`min-w-0 space-y-4 lg:row-start-2 ${textColumn}`}>
        <p className="font-body text-base leading-relaxed text-white/75">{event.time && <span className="block">{formatEventTime(event)}</span>}{event.venue}{event.venue && event.location && " · "}{event.location}</p>
        {capacity !== undefined && !(isPastEvent(event) && isOffAir(event)) && <p className="font-body text-base leading-relaxed text-white/75">Capacity: {capacity}{event.capacity_label ? ` ${event.capacity_label.toLowerCase()}` : ""}</p>}
        {!isPastEvent(event) && event.attendanceStatement && <p className="font-body text-base leading-[1.6] text-white/65">{event.attendanceStatement}</p>}
        <EventTags event={event} />
        <p className="max-w-[75ch] font-body text-base leading-[1.7] text-muted-foreground">{event.summary || event.card_summary || event.description || "Programme details will be announced."}</p>
        <Link to={`/events/${event.id}`} className="site-secondary-action">{isPastEvent(event) ? isOffAir(event) ? "Read the OFF AIR recap" : "View past event" : event.partnerEvent ? "View travel and ticket details" : "View event details"}</Link>
      </div>
    </motion.article>
  );
};

// The archive is intentionally compact and text-first; imagery appears only
// where an event already has an explicitly assigned public visual asset.
function ArchiveCard({ event }: { event: EventItem }) {
  const image = getEventImage(event, false);
  const photo = getHistoricalEventPhotos(event)[0];
  return <article className="min-w-0 rounded-xl border border-white/10 p-5 md:p-6">
    <div className={photo ? "grid items-start gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : image ? "grid grid-cols-[minmax(0,1fr)_minmax(0,3fr)] items-start gap-4" : ""}>
      {photo ? <HistoricalEventPhoto photo={photo} thumbnail /> : image && <img {...responsiveEventImage(image, eventImageSizes.listing)} alt="" loading="lazy" width={1080} height={1080} className="aspect-square w-full rounded-lg object-contain" />}
      <div className="min-w-0">
        <p className="mb-2 text-sm font-medium text-primary"><time dateTime={event.date}>{formatEventDate(event.date)}</time></p>
        <h4 className="font-display text-xl font-medium leading-snug text-white">{event.title}</h4>
        {(event.venue || event.location) && <p className="mt-2 text-sm text-white/75">{[event.venue,event.location].filter(Boolean).join(" · ")}</p>}
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">{event.summary || event.description}</p>
        <Link to={`/events/${event.id}`} className="site-secondary-action mt-3">{isOffAir(event) ? "Read the OFF AIR recap" : "View past event"}<span className="sr-only">: {event.title}</span></Link>
      </div>
    </div>
  </article>;
}

function HistoricalGroups({ events }: { events: EventItem[] }) {
  const years = [...new Set([...events.map(event=>event.date.slice(0,4)),...historicalEventRecords.map(record=>String(record.year))])].sort((a,b)=>b.localeCompare(a));
  return <div className="space-y-10">{years.map(year=><section key={year} aria-labelledby={`archive-year-${year}`}>
    <h3 id={`archive-year-${year}`} className="mb-5 border-b border-white/10 pb-3 font-display text-xl font-medium text-primary">{year}</h3>
    <div className="grid gap-4 md:grid-cols-2">{events.filter(event=>event.date.startsWith(year)).map(event=><ArchiveCard key={event.id} event={event}/>)}
      {historicalEventRecords.filter(record=>String(record.year)===year).map(record=><article key={record.title} className="rounded-xl border border-white/10 p-5 md:p-6">
        <p className="mb-2 text-sm text-primary">{year}</p>
        <h4 className="font-display text-xl font-medium text-white">{record.title}</h4>
      </article>)}
    </div>
  </section>)}</div>;
}

function ChronologicalGroups({ events }: { events: EventItem[] }) {
  const years = [...new Set(events.map(event => event.date.slice(0, 4)))];
  return <div className="space-y-12 lg:space-y-16">{years.map(year => <section key={year} aria-labelledby={`events-year-${year}-${isPastEvent(events[0]) ? "past" : "upcoming"}`}>
    <h3 id={`events-year-${year}-${isPastEvent(events[0]) ? "past" : "upcoming"}`} className="mb-6 border-b border-white/10 pb-3 font-display text-xl font-medium text-primary">{year}</h3>
    <div className="space-y-8 lg:space-y-16">{events.map((event, index) => event.date.startsWith(year) ? <EventCard key={event.id} event={event} index={index} /> : null)}</div>
  </section>)}</div>;
}

export default function EventsListing({ content, layoutContent = eventsPageContent, showPastEventsInitially = false }: {
  content?: unknown;
  layoutContent?: typeof eventsPageContent;
  // Editors must still see historical records in the draft preview.
  showPastEventsInitially?: boolean;
}) {
  const [showPastEvents, setShowPastEvents] = useState(showPastEventsInitially);
  const { hero, intro } = getEventContent(content);
  const layoutIntro = layoutContent.sections.find(section => section.type === "eventsIntro" && !section.hidden);
  const displayedIntro = intro.title ? intro : layoutIntro;
  const upcomingEvents = getUpcomingEvents(undefined, content);
  const pastEvents = getPastEvents(content);
  return (
      <main id="main-content" tabIndex={-1} className="bg-[#101d24] site-header-clearance">
        {/* HERO */}
        <PageHero
          presentation="public" mobileArtworkPath="/events"
          eyebrow={hero.eyebrow}
          title={hero.title}
          description={hero.description}
          image={hero.image}
          primaryCtaText={hero.cta?.label}
          primaryCtaHref={hero.cta?.url}
        />

        {/* INTRO SECTION */}
        {displayedIntro?.title && (
          <section className="site-section border-b border-white/10 !pb-8 md:!pb-10">
            <div className="site-container">
              <h2 className="site-heading text-[#f7f3eb]">{displayedIntro.title}{"accentWord" in displayedIntro && displayedIntro.accentWord && ` ${displayedIntro.accentWord}`}</h2>
              {displayedIntro.body && (
                <p className="mt-4 text-muted-foreground font-body text-base leading-[1.6] md:text-lg">
                  {displayedIntro.body}
                </p>
              )}
            </div>
          </section>
        )}

        <div id="event-results">
        {/* UPCOMING EVENTS */}
        {upcomingEvents.length > 0 && <section aria-label="Upcoming event listings" className={`site-section relative ${displayedIntro?.title ? "!pt-8 md:!pt-10" : ""}`}>
          <div className="site-container relative z-10">
            {![displayedIntro?.title, displayedIntro && "accentWord" in displayedIntro ? displayedIntro.accentWord : undefined].filter(Boolean).join(" ").toLowerCase().includes("upcoming events") && <h2 className="mb-8 font-display text-[30px] font-light leading-tight text-white md:mb-12 md:text-4xl">Upcoming events</h2>}
            <ChronologicalGroups events={upcomingEvents} />
          </div>
        </section>}

        {/* PAST EVENTS */}
        {pastEvents.length > 0 && <div className="site-container py-6">
          <button type="button" aria-expanded={showPastEvents} aria-controls="past-events" onClick={() => setShowPastEvents(value => !value)} className="site-secondary-action min-h-11 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">{showPastEvents ? "Hide past events" : "Browse past events"}</button>
        </div>}

        {pastEvents.length > 0 && (
          <section id="past-events" hidden={!showPastEvents} className="site-section border-b border-white/10">
            <div className="site-container">
              <h2 className="mb-8 font-display text-[30px] font-light leading-tight text-white md:mb-12 md:text-4xl">Past events</h2>
              <p className="mb-8 max-w-[70ch] text-base leading-relaxed text-muted-foreground">Explore past gatherings by year, with programme details where available.</p>
              <HistoricalGroups events={pastEvents} />
            </div>
          </section>
        )}

        </div>

        {/* Practical guidance lives with the event listings rather than on a separate page. */}
        <PageSection id="attending" tabIndex={-1} aria-label="Attending our events" className="scroll-mt-28 lg:scroll-mt-48 border-b border-white/10">
          <FAQSection title="Attending our events" presentation="editorial" compact expandable faqs={attendanceContent} />
          <p className="mt-5 text-base leading-relaxed text-white/75">For other questions, use Contact us at the top of the page. Read our <Link to="/privacy-policy" className="text-primary underline underline-offset-4">Privacy Policy</Link> for information about guest details.</p>
        </PageSection>

        {/* OPTIONAL PROGRAMME REFERENCES FOLLOW THE DATED LISTINGS */}
        {layoutContent.sections.filter(section => section.type === "eventFormats" && !section.hidden).map(section => <OurEventsSection key={section.id} section={section} content={content} />)}
        {layoutContent.sections.filter(section => section.type === "eventCategories" && !section.hidden).map(section => <EventCategoriesSection key={section.id} section={section} content={content} />)}
      </main>
  );
}
