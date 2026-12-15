import { contentImage } from "../src/lib/contentImages";
import { responsiveEventImage, eventImageSizes } from "../src/lib/imageDelivery";
import assert from "node:assert/strict";
import test from "node:test";
import { createElement, type ComponentType, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Home from "../src/pages/Home";
import Community from "../src/pages/Community";
import CommunityPreview from "../src/cms/previews/CommunityPreview";
import community from "../src/content/community.json";
import eventsPage from "../src/content/eventsPage.json";
import OurEventsSection from "../src/components/sections/OurEventsSection";
import About from "../src/pages/About";
import Team from "../src/pages/Team";
import contributors from "../src/content/contributors.json";
import Events from "../src/pages/Events";
import EventDetails from "../src/pages/EventDetails";
import { Route, Routes } from "react-router-dom";
import EventsListing from "../src/components/sections/EventsListing";
import { formatEventDate, isPastEvent, getAllEvents, getPastEvents, getUpcomingEvents } from "../src/lib/events";
import Blog from "../src/pages/Blog";
import Partners from "../src/pages/Partners";
import PartnersPageRenderer from "../src/components/sections/PartnersPageRenderer";
import FAQ from "../src/pages/FAQ";
import HomepagePreview from "../src/cms/previews/HomepagePreview";
import { AboutPreview, PartnersPreview, FaqPreview, TeamPreview } from "../src/cms/previews/EditorialPagePreview";
import EventsPreview, { LegacyEventsPagePreview } from "../src/cms/previews/EventsPreview";
import BlogPagePreview from "../src/cms/previews/BlogPagePreview";
import { PreviewProviders } from "../src/cms/previews/PreviewLayout";
import EventsSection from "../src/components/sections/EventsSection";
import EventDiscoverySection from "../src/components/sections/EventDiscoverySection";
import type { EventDiscoverySection as DiscoveryContent } from "../src/lib/homepage";
import Footer from "../src/components/layout/Footer";
import type { PreviewEntry } from "../src/cms/previews/previewData";
import homepage from "../src/content/homepage.json";
import about from "../src/content/about.json";
import events from "../src/content/events.json";
import blog from "../src/content/blogPage.json";
import partners from "../src/content/partners.json";
import faq from "../src/content/faqPage.json";
import { getOrganisations } from "../src/lib/organisations";

const entry = (data: unknown): PreviewEntry => ({ getIn: () => ({ toJS: () => data }) });
function render(node: ReactElement) {
  // The live featured-event component builds share links from this origin.
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    location: { origin: "https://mediacollective.events" },
    addEventListener() {},
    removeEventListener() {},
  } });
  try { return renderToStaticMarkup(node); }
  finally {
    if (original) Object.defineProperty(globalThis, "window", original);
    else Reflect.deleteProperty(globalThis, "window");
  }
}
const cases = [
  { route: "/", Page: Home, Preview: HomepagePreview, data: homepage },
  { route: "/community", Page: Community, Preview: CommunityPreview, data: community },
  { route: "/about", Page: About, Preview: AboutPreview, data: about },
  { route: "/events", Page: Events, Preview: EventsPreview, data: events },
  { route: "/insights", Page: Blog, Preview: BlogPagePreview, data: blog },
  { route: "/partners", Page: Partners, Preview: PartnersPreview, data: partners },
  { route: "/faq", Page: FAQ, Preview: FaqPreview, data: faq },
];

for (const { route, Page, Preview, data } of cases) {
  test(`${route} CMS preview matches the live page markup`, () => {
    const live = render(createElement(PreviewProviders, { route, children: createElement(Page as ComponentType) }));
    const preview = render(createElement(Preview, { entry: entry(data) }));
    if (route === "/events") {
      // CMS deliberately keeps historical content visible for editors.
      for (const event of getUpcomingEvents()) {
        assert.ok(live.includes(event.title));
        assert.ok(preview.includes(event.title));
      }
      assert.match(live, /Browse completed events/);
      assert.match(preview, /Hide completed events/);
      assert.match(live, /id="past-events" hidden=""/);
      assert.doesNotMatch(preview, /id="past-events" hidden=""/);
      for (const event of getPastEvents()) {
        assert.ok(live.includes(`href="/events/${event.id}"`));
        assert.ok(preview.includes(`href="/events/${event.id}"`));
      }
    } else assert.equal(preview, live);
  });
  test(`${route} CMS preview reads draft hero values`, () => {
    const draft = { ...data, hero: { ...data.hero, title: "Draft title under review" } };
    assert.match(render(createElement(Preview, { entry: entry(draft) })), /Draft title under review/);
  });
}

test("the live Team page and contributor preview share profiles and render draft changes", () => {
  const live = render(<PreviewProviders route="/about"><Team /></PreviewProviders>);
  assert.equal(render(<TeamPreview entry={entry(contributors)} />), live);
  const index = contributors.contributors.findIndex(person => person.teamGroup === "founder");
  const draft = { contributors: contributors.contributors.map((person, i) => i === index ? { ...person, displayName: "Draft Team Name" } : person) };
  assert.match(render(<TeamPreview entry={entry(draft)} />), /Draft Team Name/);
});

test("completed OFF AIR preview uses the same recap, credits and published article as the site", () => {
  const live = render(<PreviewProviders route="/events/4"><Routes><Route path="/events/:id" element={<EventDetails />} /></Routes></PreviewProviders>);
  const preview = render(<EventsPreview entry={entry(events)} initialEventId={4} />);
  for (const html of [live, preview]) {
    assert.match(html, /id="event-recap"/);
    assert.match(html, /off-air-team\.jpeg/);
    assert.match(html, /href="\/insights\/off-air-2026-beyond-broadcast"/);
    assert.match(html, /Event producers/);
    for (const name of ["Ateme", "Appear", "Norsk", "Waldo Consulting"]) assert.ok(html.includes(name), name);
    assert.match(html, /OFF AIR: Is Normal Service Over\?/);
    assert.match(html, /decodeTV Impact Awards/);
    assert.match(html, /Venue capacity: 120 places/);
    assert.doesNotMatch(html, />Request an Invitation<\/button>/);
  }
});

test("event layout CMS preview renders draft formats and identifies the canonical event source", () => {
  const draft = { ...eventsPage, sections: eventsPage.sections.map(section => section.type === "eventFormats" ? { ...section, hidden: false, heading: "Draft format heading" } : section) };
  const html = render(createElement(LegacyEventsPagePreview, { entry: entry(draft) }));
  assert.match(html, /Draft format heading/);
  assert.match(html, /Edit Events Content &amp; List for the hero and individual events/);
});

test("event format references use canonical capacity and omit unresolved records", () => {
  const html = render(createElement(OurEventsSection, { section: { heading: "Formats", items: [{ eventId: "5", title: "Referenced event" }, { eventId: 999, title: "Missing event" }] } }));
  assert.match(html, /Referenced event/);
  assert.match(html, />120</);
  assert.doesNotMatch(html, /Missing event/);
});

test("Events listings display confirmed editorial capacities with their attendee or seat labels", () => {
  const markup = render(createElement(PreviewProviders, { route: "/events", children: createElement(EventsListing) }));
  for (const event of getUpcomingEvents().filter(event => event.capacity_number !== undefined)) {
    assert.ok(markup.includes(`Capacity: ${event.capacity_number} ${event.capacity_label?.toLowerCase()}`), event.title);
  }
});


const listingContent = {
  hero: { title: "Event listing" },
  events: [
    { id: 90, title: "Later upcoming", date: "2099-02-01", type: "upcoming" },
    { id: 91, title: "Older past", date: "2000-01-01", type: "past" },
    { id: 92, title: "Earlier upcoming", date: "2099-01-01", type: "upcoming" },
    { id: 93, title: "Recent past", date: "2001-01-01", type: "past" },
  ],
};
const renderListing = (showPastEventsInitially = false) => render(createElement(PreviewProviders, {
  route: "/events", children: createElement(EventsListing, { content: listingContent, showPastEventsInitially }),
}));

test("public listing initially hides past records in the DOM and sorts upcoming events earliest first", () => {
  const markup = renderListing();
  assert.ok(markup.indexOf("Earlier upcoming") < markup.indexOf("Later upcoming"));
  const pastMarkup = markup.slice(markup.indexOf('id="past-events"'));
  assert.ok(pastMarkup.includes("Older past"));
  assert.ok(pastMarkup.includes("Recent past"));
  assert.match(markup, /aria-controls="past-events"/);
  assert.match(markup, /id="past-events" hidden=""/);
});

test("expanded listing retains upcoming order and sorts past events most recent first", () => {
  const markup = renderListing(true);
  assert.ok(markup.indexOf("Earlier upcoming") < markup.indexOf("Later upcoming"));
  assert.ok(markup.indexOf("Later upcoming") < markup.indexOf("Recent past"));
  assert.ok(markup.indexOf("Recent past") < markup.indexOf("Older past"));
  assert.match(markup, /aria-controls="past-events"/);
  assert.match(markup, /id="past-events"/);
  assert.doesNotMatch(markup, /id="past-events" hidden=""/);
});


test("direct past-event routes still render their event details", () => {
  const event = getPastEvents()[0];
  const markup = render(<PreviewProviders route={`/events/${event.id}`}>
    <Routes><Route path="/events/:id" element={<EventDetails />} /></Routes>
  </PreviewProviders>);
  assert.ok(markup.includes(event.title));
  assert.match(markup, /Past event/);
  assert.match(markup, /About This Event|Event recap/);
});


test("homepage introduces the Collective, signature events and attendee testimonials", () => {
  const markup = render(createElement(PreviewProviders, { route: "/", children: createElement(Home) }));
  assert.ok(markup.includes(homepage.hero.description));
  assert.match(markup, /Signature events/);
  assert.match(markup, /A programme of industry events designed for conversation, introductions and fresh perspectives\./);
  assert.doesNotMatch(markup, /id="homepage-event-4"/);
  assert.match(markup, /MPTS Networking Reception 2027/);
  assert.match(markup, /The Green Line to IBC 2027/);
  assert.match(markup, /About the Collective/);
  assert.ok(!markup.includes("By interest"));
  assert.match(markup, /WHAT PEOPLE SAY/);
  assert.match(markup.replace(/<[^>]*>/g, ""), /In their words/);
  assert.ok(!markup.includes("WELCOME"));
  assert.ok(!markup.includes("Browse by interest"));
  assert.ok(!markup.includes("Full calendar"));
  assert.ok(!markup.includes("See what’s coming up"));
  assert.ok(!markup.includes("Explore upcoming events or register your interest for future gatherings."));
});

test("homepage event index shows all canonical upcoming events in order without selection controls", () => {
  const section = homepage.sections.find(section => section.type === "eventDiscovery") as DiscoveryContent;
  const markup = render(createElement(PreviewProviders, { route: "/", children: createElement(EventDiscoverySection, { section }) }));
  const expected = getUpcomingEvents(5);
  const destinations = [...markup.matchAll(/href="\/events\/(\d+)"/g)].map(match => Number(match[1]));
  assert.deepEqual(destinations, expected.map(event => event.id));
  assert.equal(markup.split("<article ").length - 1, expected.length);
  assert.ok(!markup.includes("Learn more"));
  assert.equal(markup.split('aria-labelledby="homepage-event-').length - 1, expected.length);
  assert.match(markup, /focus-visible:outline-2/);
  assert.match(markup, /grid-rows-\[subgrid\]/);
  for (const event of expected) {
    assert.ok(markup.includes(event.title));
    const location = event.imageKey === "greenline" ? "London to Amsterdam" : event.location.split(",").slice(-1)[0].trim();
    assert.ok(markup.includes(location));
  }
  for (const image of ["Handandflower.png", "Eurostar.png", "RAI.png", "Livepiano.png"]) {
    assert.ok(markup.includes(responsiveEventImage(`/uploads/Venue tiles/${image}`, eventImageSizes.discovery).src));
  }
  assert.match(markup, /href="\/events"[^>]*>View all events/);
  assert.ok(!markup.includes('href="/events/calendar"'));
  assert.ok(!markup.includes("aria-pressed"));
  assert.ok(!markup.includes("<button"));
});

test("homepage upcoming presentation shows only the next chronological event", () => {
  const markup = render(<PreviewProviders route="/"><EventsSection /></PreviewProviders>);
  const [next, ...later] = getUpcomingEvents();
  assert.ok(next);
  assert.ok(markup.includes(next.title));
  assert.equal(markup.split(`href="/events/${next.id}"`).length - 1, 1);
  assert.equal(markup.split("<article ").length - 1, 1);
  for (const event of later) {
    assert.ok(!markup.includes(event.title));
    assert.ok(!markup.includes(`href="/events/${event.id}"`));
  }
  assert.ok(!markup.includes("What to expect"));
});

test("Events listing retains OFF AIR, contextual metadata and chronological year groups", () => {
  const markup = render(<PreviewProviders route="/events"><EventsListing /></PreviewProviders>);
  assert.ok(markup.includes("OFF AIR: The Unfiltered Future of Media"));
  assert.ok(markup.includes('href="/events/4"'));
  assert.ok(!markup.includes("Illustrative artwork"));
  for (const event of getUpcomingEvents()) {
    assert.ok(markup.includes(formatEventDate(event.date)));
    assert.ok(markup.includes(event.location));
  }
  const years = [...new Set(getUpcomingEvents().map(event => event.date.slice(0, 4)))];
  assert.ok(years.every((year, index) => index === 0 || markup.indexOf(`>${year}</h3>`) > markup.indexOf(`>${years[index - 1]}</h3>`)));
});


test("homepage uses the updated attendance description and one shared closing CTA", () => {
  const markup = render(<PreviewProviders route="/"><Home /></PreviewProviders>);
  assert.match(markup.replace(/<[^>]*>/g, ""), /300\+ companies have been represented/);
  assert.match(markup, /invitations are carefully curated/i);
  assert.equal(markup.split("Come to our next event").length - 1, 1);
  assert.ok(markup.indexOf("Come to our next event") < markup.indexOf('<footer'));
});

test("shared attendance CTA appears on public pages but not admin routes", () => {
  for (const route of ["/", "/events", "/events/calendar"]) {
    const markup = render(<PreviewProviders route={route}><Footer /></PreviewProviders>);
    assert.equal(markup.split(route === "/" ? "Come to our next event" : route === "/events/calendar" ? "Want to attend a Media Collective event?" : "Want to attend our next event?").length - 1, 1);
    assert.ok(markup.includes("Request an invitation"));
  }
  for (const route of ["/admin/", "/manage", "/events/4", "/blog", "/partners", "/faq", "/privacy-policy"]) {
    const markup = render(<PreviewProviders route={route}><Footer /></PreviewProviders>);
    assert.ok(!markup.includes("Want to attend our next event?"));
    assert.ok(markup.includes("<footer"));
  }
  const eventsMarkup = render(<PreviewProviders route="/events"><Events /></PreviewProviders>);
  assert.equal(eventsMarkup.split("Want to attend our next event?").length - 1, 1);
});


test("Media Collective detail pages provide contextual invitation actions without a duplicate global CTA", () => {
  for (const event of getAllEvents().filter(event => !event.partnerEvent)) {
    const markup = render(<PreviewProviders route={`/events/${event.id}`}>
      <Routes><Route path="/events/:id" element={<EventDetails />} /></Routes>
    </PreviewProviders>);
    const heading = isPastEvent(event) ? "Interested in a future event?" : [4, 5, 6, 7].includes(event.id) ? event.ctaHeading || "Request an Invitation" : "Want to join us?";
    assert.ok(markup.includes(`>${heading}</h2>`));
    if (isPastEvent(event)) {
      assert.doesNotMatch(markup, />Request an Invitation<\/button>|>Register interest<\/button>/i);
      assert.match(markup, /View upcoming events/);
    } else {
      const action = event.ctaLabel || "Request an Invitation";
      const buttons = markup.split(`>${action}</button>`).length - 1;
      const links = markup.split(`>${action}</a>`).length - 1;
      assert.equal(buttons + links, 2);
    }
    assert.ok(!markup.includes("Want to attend our next event?"));
  }
});


test("event listing does not offer empty detail expansions", () => {
  const markup = render(<PreviewProviders route="/events"><EventsListing /></PreviewProviders>);
  assert.ok(!markup.includes("View details"));
  assert.ok(!markup.includes("Explore by experience"));
  for (const event of getUpcomingEvents()) assert.ok(markup.includes(`href="/events/${event.id}"`));
});


test("audience proof retains the approved homepage figures", () => {
  const markup = render(<PreviewProviders route="/"><Home /></PreviewProviders>);
  assert.match(markup.replace(/<[^>]*>/g, ""), /300\+ companies have been represented/);
  assert.ok(!markup.includes("not a guaranteed audience"));
  const titles = homepage.sections.find(section => section.type === "whoAttends")!.highlights!.map(item => item.title);
  const positions = titles.map(title => markup.indexOf(`aria-label="${title}"`));
  assert.ok(positions.every((position, index) => position >= 0 && (index === 0 || position > positions[index - 1])));
  assert.match(markup, /Top Tech Giants/);
  assert.match(markup, /data-audience-numeral/);
  assert.doesNotMatch(markup, /unique guests across 6 events/);
  assert.ok(markup.includes(">Request an invitation</button>"));
});

test("partner scope distinguishes benefits and optional programme participation", () => {
  const markup = render(<PreviewProviders route="/partners"><Partners /></PreviewProviders>);
  const text = markup.replace(/<[^>]*>/g, "").replaceAll("&#x27;", "'").replaceAll("&amp;", "&");
  for (const section of partners.sections.filter(section => !section.hidden && ["partnersTiers", "partnersBenefits"].includes(section.type))) {
    for (const copy of [section.heading, section.body, ...(section.blocks ?? []).flatMap(block => [block.title, block.description])]) {
      for (const line of (copy ?? "").split("\n").filter(Boolean)) assert.ok(text.includes(line), line);
    }
  }
  assert.doesNotMatch(markup, /id="partner-process"|A simple process\.|Identify the right fit/);
  assert.ok(markup.indexOf('id="partner-objectives"') < markup.indexOf('id="partner-conversation"'));
});


test("motion sections retain keyboard pause support without visible pause buttons", () => {
  const home = render(<PreviewProviders route="/"><Home /></PreviewProviders>);
  const partners = render(<PreviewProviders route="/partners"><Partners /></PreviewProviders>);
  assert.doesNotMatch(home, />Pause testimonials<|>Resume testimonials</);
  assert.doesNotMatch(partners, />Pause logo movement<|>Resume logo movement</);
  assert.match(home, /role="region" aria-label="Testimonials" aria-keyshortcuts="Space"/);
  assert.match(partners, /aria-label="Partner logos"/);
  assert.ok(partners.indexOf('id="partner-community"') < partners.indexOf('id="partner-conversation"'));
  const logoSection = render(<PartnersPageRenderer sections={[{ type: "partnersLogos" }]} onRegister={() => {}} />);
  assert.match(logoSection, /role="region" aria-label="Partner logos" aria-keyshortcuts="Space"/);
  assert.match(home, /aria-label="Show testimonial 2"/);
});

test("restored partner carousel retains the canonical logo sequence and closing CTA order", () => {
  const markup = render(<PreviewProviders route="/partners"><Partners /></PreviewProviders>);
  const section = markup.slice(markup.indexOf('id="partner-community"'), markup.indexOf('id="partner-conversation"'));
  const sources = [...section.matchAll(/<img[^>]* src="([^"]+)"/g)].map(match => match[1]);
  const expected = getOrganisations().filter(organisation =>
    !organisation.partnershipTypes?.includes("media-partner")
  ).map(organisation => contentImage(organisation.src)!.replace(/&/g, "&amp;").replace(/"/g, "&quot;"));
  assert.ok(expected.length > 0);
  assert.deepEqual(sources, [...expected, ...expected], "primary sequence and seamless duplicate preserve directory order");
  assert.match(section, /aria-hidden="true"/);
  assert.match(section, /motion-safe:animate-scroll/);
  assert.match(section, /motion-reduce:animate-none/);
  assert.match(section, /group-hover:\[animation-play-state:paused\]/);
});

test("upcoming detail pages keep event context beside the attendance action", () => {
  for (const event of getUpcomingEvents()) {
    const markup = render(<PreviewProviders route={`/events/${event.id}`}><Routes><Route path="/events/:id" element={<EventDetails />} /></Routes></PreviewProviders>);
    const main = markup.slice(markup.indexOf("<main"));
    const header = main.slice(0, main.indexOf("</header>"));
    assert.ok(header.includes(event.title));
    assert.ok(header.includes(formatEventDate(event.date)));
    assert.ok(header.includes(event.location));
    assert.ok(header.includes(`Capacity: ${event.capacity ?? event.capacity_number}`));
    if (event.partnerEvent && !event.registrationLink) {
      assert.ok(header.includes("Organiser: Greenline"));
      assert.ok(header.includes("Paid tickets."));
      assert.doesNotMatch(main, /disabled=""|>Register Interest<\/button>/);
    } else {
      const action = event.ctaLabel || "Request an Invitation";
      assert.equal(main.split(`>${action}</button>`).length - 1, 2);
      assert.ok(header.indexOf(formatEventDate(event.date)) < header.indexOf(`>${action}</button>`));
      assert.ok(header.indexOf("Capacity:") < header.indexOf(`>${action}</button>`));
    }
  }
});


test("Community places the verified 2026 seniority snapshot between organisations and FAQ", () => {
  const markup = render(<PreviewProviders route="/community"><Community /></PreviewProviders>);
  const start = markup.indexOf('id="community-audience-snapshot"');
  assert.ok(markup.indexOf('id="community-organisations"') < start);
  assert.ok(start < markup.indexOf('id="community-faq"'));
  const snapshot = markup.slice(start, markup.indexOf('</section>', start));
  for (const text of [community.sections.find(section => section.id === "community-audience-snapshot")!.eyebrow!, "321", "senior leaders*", "75", "C-suite guests", "661", "guests across 6 events", "* Founder, Executive, President, Director, Head of Function or equivalent senior leadership titles."]) assert.ok(snapshot.includes(text));
  assert.doesNotMatch(snapshot, /%|620\+/);
});

test("Community organisation introduction precedes the company list", () => {
  const markup = render(<PreviewProviders route="/community"><Community /></PreviewProviders>);
  const section = markup.slice(markup.indexOf('id="community-organisations"'), markup.indexOf('id="community-audience-snapshot"'));
  const body = community.sections.find(section => section.id === "community-organisations")!.body!;
  const renderedBody = body.replaceAll("'", "&#x27;");
  assert.ok(section.indexOf(renderedBody) >= 0);
  assert.ok(section.indexOf(renderedBody) < section.indexOf("<ul"));
  assert.doesNotMatch(markup, /Thoughtful discussion, introductions and collaboration\./);
});
