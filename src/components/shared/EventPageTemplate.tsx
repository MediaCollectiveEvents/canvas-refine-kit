import { getArticlesForEvent } from "@/lib/articles";
import { contentImage } from "@/lib/contentImages";
import EventParticipants from "./EventParticipants";
import type { EventParticipantSources } from "@/lib/eventParticipants";
import DecompressionEditorial, { decompressionAddress, isDecompressionParty } from "./DecompressionEditorial";
import OffAirEditorial from "./OffAirEditorial";
import MptsEditorial, { isMptsReception } from "./MptsEditorial";
import BreakfastEditorial, { isNetworkingBreakfast } from "./BreakfastEditorial";
import { isOffAir } from "@/lib/offAirEditorial";
import { responsiveEventImage, eventImageSizes } from "@/lib/imageDelivery";
import ClosingCTA from "./ClosingCTA";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import EventTags from "./EventTags";
import { formatEventDate, getEventCapacity, isPastEvent, type EventItem } from "@/lib/events";
import { getEventImage } from "@/lib/eventImages";
import { formatEventTime } from "@/lib/eventTimeZone";
import type { ReactNode } from "react";

export const DEFAULT_EVENT_ATTENDANCE = "Free to attend. Places are limited and invitations are carefully curated.";
export const DEFAULT_EVENT_CTA_COPY = "If you would like to attend, please submit a request for an invitation.\n\nAttendance is free, with guest numbers intentionally limited to maintain a welcoming and balanced environment.";

function Narrative({ text }: { text: string }) {
  return <div className="space-y-4">{text.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>;
}

function CopySection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="border-t border-white/10 py-8 md:py-10">
    <h2 className="mb-5 font-display text-2xl font-light md:text-3xl">{title}</h2>
    <div className="max-w-[70ch] text-base leading-[1.7] text-foreground/80 md:text-lg">{children}</div>
  </section>;
}

export default function EventPageTemplate({ event, onRequest, context, participantSources }: {
  event: EventItem; onRequest: () => void; context?: ReactNode; participantSources?: EventParticipantSources;
}) {
  const party = isDecompressionParty(event);
  const mpts = isMptsReception(event);
  const breakfast = isNetworkingBreakfast(event);
  const editorial = isOffAir(event) || party || mpts || breakfast;
  const highlights = !party && !!event.heroHighlights?.length;
  const dateLabel = party && Number.isFinite(Date.parse(event.date)) ? new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(event.date)) : formatEventDate(event.date);
  const past = isPastEvent(event);
  const offAirRecap = past && isOffAir(event);
  const recapArticles = past ? getArticlesForEvent(event.id) : [];
  const hasRecap = offAirRecap || recapArticles.length > 0;
  const closed = event.statusLabel?.toLowerCase() === "registration closed";
  const image = getEventImage(event);
  const time = formatEventTime(event) || "Time to be confirmed";
  const partner = event.partnerEvent;
  const hasAction = past || !partner || !!event.registrationLink;
  const capacity = getEventCapacity(event);
  const capacityText = capacity !== undefined ? `${capacity}${event.capacity_label ? ` ${event.capacity_label.toLowerCase()}` : ""}` : undefined;
  const attendance = event.attendanceStatement || (partner ? "Paid tickets. Places are limited and advance booking is required." : DEFAULT_EVENT_ATTENDANCE);
  const actionLabel = event.ctaLabel || (partner ? "Register Interest" : "Request an Invitation");
  const action = (large = false) => past
    ? <Button asChild variant="brand" size={large ? "lg" : "default"}><a href="/events">View upcoming events</a></Button>
    : partner
    ? event.registrationLink
      ? <Button asChild variant="brand" size={large ? "lg" : "default"}><a href={event.registrationLink}>{actionLabel}</a></Button>
      : null
    : closed ? <p className="text-muted-foreground">Registration closed</p>
    : event.registrationLink ? <Button asChild variant="brand" size={large ? "lg" : "default"}><a href={event.registrationLink}>{actionLabel}</a></Button>
    : <Button variant="brand" size={large ? "lg" : "default"} onClick={onRequest}>{actionLabel}</Button>;
  const heading = <>
    <p className="site-eyebrow mb-5 text-primary">{past ? "Past event" : partner ? "Partner Event" : party ? `IBC ${event.date.slice(0, 4)}` : event.statusLabel || "Upcoming Event"}</p>
    <h1 className="site-page-h1 break-words font-display text-3xl font-light leading-tight md:text-5xl">{event.title}</h1>
    {highlights && <ul aria-label="Event highlights" className="mt-4 flex flex-wrap gap-2 lg:flex-nowrap lg:gap-1 xl:gap-2">
      {event.heroHighlights!.map((label, index) => <li key={index}><Badge variant="outline" className="whitespace-nowrap border-primary/20 bg-primary/10 px-2 py-1 font-display text-xs font-medium leading-5 tracking-wide text-[#9bd3c8]">{label}</Badge></li>)}
    </ul>}
  </>;

  return <><div className="site-gutter"><div className="site-container pt-8">
    <nav aria-label="Breadcrumb" className="mb-5 min-w-0 text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <li><a href="/">Home</a></li><li aria-hidden="true">/</li>
        <li><a href="/events">Events</a></li><li aria-hidden="true">/</li>
        <li aria-current="page" className="break-words">{event.title}</li>
      </ol>
    </nav>
    <header className={`grid items-start gap-8 pb-10 lg:gap-12 md:pb-14 ${highlights ? "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"}`}>
      {partner && <div className="min-w-0 lg:col-span-2">{heading}</div>}
      <div className="min-w-0">
        {!partner && heading}
        {event.subtitle && <p className={`mt-4 ${partner ? "" : "max-w-[60ch]"} text-lg text-foreground/80`}>{event.subtitle}</p>}
        <div className="mt-6 space-y-2 text-base text-muted-foreground">
          <p><time dateTime={event.date}>{dateLabel}</time></p>
          <p>{time}</p>
          <p>{[event.venue, event.location].filter(Boolean).join(" · ") || "Location to be confirmed"}</p>
          {capacityText && <p>{offAirRecap ? "Venue capacity" : "Capacity"}: {capacityText}</p>}
        </div>
        {!past && <p className="mt-3 text-base text-foreground/80">{party ? "Attendance by invitation" : attendance}</p>}
        {!highlights && <EventTags event={event} />}
        {hasAction && <div className="mt-6 flex flex-wrap items-center gap-3">
          {!hasRecap && action()}
          {hasRecap && <a href="#event-recap" className="site-secondary-action min-h-11">Read the event recap</a>}
          {mpts && !past && <a href="/partners" className="site-secondary-action min-h-11">Explore event partnerships</a>}
        </div>}
      </div>
      {image && <img {...responsiveEventImage(image, eventImageSizes.detail)} alt="" width={1080} height={1080} className="aspect-square w-full rounded-xl object-contain" />}
    </header>

    {hasRecap && <section aria-labelledby="event-recap" className="scroll-mt-48 border-t border-white/10 py-8 md:py-10">
      <h2 id="event-recap" className="font-display text-2xl font-light md:text-3xl">Event recap</h2>
      {offAirRecap && <>
        <p className="mt-4 max-w-[65ch] text-foreground/80">{event.description}</p>
        <figure className="mt-6">
          <img src="/uploads/team/off-air-team.jpeg" alt="Panellists on stage beside the OFF AIR title screen" width={2048} height={512} loading="lazy" className="h-auto w-full rounded-lg" />
          <figcaption className="mt-2 text-sm text-muted-foreground">OFF AIR at White City House</figcaption>
        </figure>
      </>}
      {recapArticles.length > 0 && <ul className="mt-6 space-y-6">
        {recapArticles.map(article => <li key={article.slug} className="grid items-start gap-4 sm:grid-cols-[minmax(0,12rem)_1fr]">
          {article.image && <img src={contentImage(article.image)} alt="" loading="lazy" className="aspect-video w-full rounded-md object-cover" />}
          <div>
            <h3 className="font-display text-lg font-medium"><a href={`/insights/${article.slug}`} className="text-primary underline underline-offset-4">{article.title}</a></h3>
            {article.excerpt && <p className="mt-2 max-w-[65ch] text-foreground/80">{article.excerpt}</p>}
          </div>
        </li>)}
      </ul>}
    </section>}
    {editorial ? party ? <DecompressionEditorial event={event} /> : mpts ? <MptsEditorial event={event} /> : breakfast ? <BreakfastEditorial event={event} /> : <OffAirEditorial event={event} completed={offAirRecap} /> : <>
    <CopySection title="About This Event"><Narrative text={event.description || event.summary || "Event details will be announced."} /></CopySection>
    {event.whoAttends && <CopySection title={past ? "Who Attended" : "Who Attends"}><Narrative text={event.whoAttends} /></CopySection>}
    {!!event.whyAttend?.length && <CopySection title={past ? "Event focus" : "Why Attend"}><ul className="list-disc space-y-2 pl-5">{event.whyAttend.map((item, i) => <li key={i}>{item}</li>)}</ul></CopySection>}
    {(!!event.whatToExpect?.length || event.details) && <CopySection title={past ? "Event format" : "What To Expect"}>
      {event.whatToExpect?.length ? <ul className="list-disc space-y-2 pl-5">{event.whatToExpect.map((item, i) => <li key={i}>{item}</li>)}</ul> : <Narrative text={event.details!} />}
    </CopySection>}
    </>}
    {!mpts && !offAirRecap && <CopySection title="Event Details">
      <dl className="grid gap-6 sm:grid-cols-2">
        <div><dt className="text-muted-foreground">Date</dt><dd className="mt-1"><time dateTime={event.date}>{dateLabel}</time></dd></div>
        <div><dt className="text-muted-foreground">{partner && event.departure ? "Journey Time" : "Time"}</dt><dd className="mt-1">{time}</dd></div>
        {partner && event.departure && <div><dt className="text-muted-foreground">Departure</dt><dd className="mt-1">{event.departure}</dd></div>}
        {partner && event.destination && <div><dt className="text-muted-foreground">Destination</dt><dd className="mt-1">{event.destination}</dd></div>}
        {!(partner && event.departure) && <div><dt className="text-muted-foreground">Location</dt><dd className="mt-1">{party ? <div className="space-y-1"><p>{event.venue}</p>{decompressionAddress.map(line => <p key={line}>{line}</p>)}</div> : [event.venue, event.location].filter(Boolean).join(" · ") || "Location to be confirmed"}</dd></div>}
        <div><dt className="text-muted-foreground">Attendance</dt><dd className="mt-1">{party ? <Narrative text={attendance} /> : attendance}</dd></div>
        {capacityText && <div><dt className="inline text-muted-foreground">Capacity: </dt><dd className="inline">{capacityText}</dd></div>}
      </dl>
    </CopySection>}
    {!editorial && !!event.programme?.length && <CopySection title="Programme"><ol className="space-y-4">{event.programme.map((item, i) => <li key={i} className="flex flex-wrap gap-x-4 gap-y-1">{item.time && <span className="font-medium text-primary">{item.time}</span>}<span>{item.description}</span></li>)}</ol></CopySection>}
    <EventParticipants event={offAirRecap ? {
      ...event,
      // The published opening-panel recap verifies this roster. The other panel
      // rosters stay in the event record pending final event evidence.
      panels: event.panels?.filter(panel => panel.title === "The Debrief").map(panel => ({ ...panel, time: undefined })),
    } : event} sources={participantSources} />
    {partner && event.partnerEventCopy && <CopySection title="Partner Event"><Narrative text={event.partnerEventCopy} /></CopySection>}
    {!editorial && !!event.partners?.length && <CopySection title="In Association With"><ul className="flex flex-wrap gap-8">{event.partners.map((partner, i) => <li key={i}>
      {partner.logo && <img src={partner.logo} alt="" loading="lazy" className="mb-3 h-16 w-40 rounded-lg bg-white p-2 object-contain" />}
      {partner.url ? <a href={partner.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{partner.name}<span className="sr-only"> (opens in a new tab)</span></a> : <span>{partner.name}</span>}
    </li>)}</ul></CopySection>}
    {context && <div className="pb-10">{context}</div>}
  </div></div>
    <ClosingCTA
      eyebrow={party ? "IBC DECOMPRESSION PARTY" : undefined}
      heading={past ? "Interested in a future event?" : closed ? "Registration Closed" : partner || editorial ? event.ctaHeading || "Request an Invitation" : "Want to join us?"}
      support={past ? undefined : partner || editorial ? <Narrative text={event.ctaCopy || "Please register your interest with the organisers. Paid tickets are limited and subject to availability."} /> : <p>{attendance}</p>}
      action={hasAction ? action(true) : undefined}
    />
  </>;
}
