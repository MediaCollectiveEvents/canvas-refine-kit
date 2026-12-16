import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { PreviewProviders } from "../src/cms/previews/PreviewLayout";
import Partners from "../src/pages/Partners";
import OurEventsSection from "../src/components/sections/OurEventsSection";
import AuthorityStrip from "../src/components/sections/AuthorityStrip";
import homepage from "../src/content/homepage.json";
import partners from "../src/content/partners.json";

const renderPartners = () => renderToStaticMarkup(<PreviewProviders route="/partners"><Partners /></PreviewProviders>);

test("editorial event heading falls back to the label without empty headings", () => {
  const html = renderToStaticMarkup(<OurEventsSection presentation="editorial" section={{ eyebrow: "OUR EVENTS", heading: " ", body: "Programme introduction" }} />);
  assert.match(html, /<h2[^>]*>OUR EVENTS<\/h2>/);
  assert.doesNotMatch(html, /<h2[^>]*>\s*<\/h2>/);
  assert.match(html, /max-w-\[65ch\]/);
});

test("Partners links to Community and displays only partnership testimonials", () => {
  assert.equal(renderToStaticMarkup(<AuthorityStrip section={{ heading: " ", body: "\n" }} />), "");
  const html = renderPartners();
  assert.doesNotMatch(html, /2026 COMMUNITY SNAPSHOT/);
  assert.match(html, /role="region" aria-label="Testimonials"/);
  assert.equal((html.match(/aria-label="Show testimonial \d+"/g) || []).length, 4);
  assert.match(html, /href="\/community"[^>]*>Explore the community/);
  assert.equal(partners.sections.find(section => section.id === "Partner quote")!.hidden, false);
  assert.match(html, /id="partner-perspectives"/);
  assert.ok(html.includes("Working with The Media Collective has been key to elevating our profile"));
  assert.ok(html.includes("The IBC Decompression Party started as a simple idea"));
  assert.ok(html.includes("Great event! Proud to be a sponsor!"));
  assert.doesNotMatch(html, /I never hesitate to say yes|Great event and great connections/);
});

test("CTA correction preserves action, destination and approved typography", () => {
  const html = renderPartners();
  const cta = partners.sections.find(section => section.id === "cta")!;
  assert.equal(cta.heading, "Let\'s build a partnership around your objectives.");
  assert.equal(cta.cta!.label, "Arrange a Call");
  assert.equal(cta.cta!.url, "https://calendly.com/mediacollective/call-with-chris");
  assert.doesNotMatch(html, /!text-\[25\.6px\]/);
  assert.match(html, /lg:text-\[44px\]/);
  assert.match(html, /Build your presence\. Grow your relationships\./);
  assert.match(html, /id="partner-community"[^>]*site-section-compact/);
});


test("the partner carousel includes the four OFF AIR sponsors and explains Event Hub access", () => {
  const html = renderPartners();
  const community = html.slice(html.indexOf('id="partner-community"'), html.indexOf('</section>', html.indexOf('id="partner-community"')));
  for (const name of ["Ateme", "Norsk", "Appear", "Waldo"]) assert.ok(community.includes(name), name);
  assert.doesNotMatch(community, /Visit website|Norsk Video develops/);
  assert.match(html, /More than sponsorship\. A coordinated partnership\./);
  assert.match(html, /aria-keyshortcuts="Space"/);
});


test("the Event Hub leads the partnership journey before audience and events", () => {
  const html = renderPartners();
  for (const heading of ["Event sponsorship", "Programme contributions", "Event development"]) assert.ok(html.includes(heading));
  const positions = ['id="partner-opportunities"', 'id="partner-objectives"', 'id="partner-formats"', 'id="partner-authority"', 'id="partner-events"', 'id="partner-community"', 'id="partner-perspectives"', 'id="partner-conversation"'].map(marker => html.indexOf(marker));
  assert.ok(positions.every((position, index) => position >= 0 && (index === 0 || position > positions[index - 1])));
  assert.match(html, /class="[^"]*rounded-full[^"]*"[^>]*>Arrange a Call/);
});


test("partner hero links to horizontally aligned enquiry actions in the opportunities section", () => {
  const html = renderPartners();
  const hero = html.slice(html.indexOf("<h1"), html.indexOf('id="partner-opportunities"'));
  assert.match(hero, /href="#partner-opportunities"[^>]*>Explore opportunities/);
  assert.doesNotMatch(hero, /Sponsor an event<\/button>/);
  const opportunities = html.slice(html.indexOf('id="partner-opportunities"'), html.indexOf('id="partner-objectives"'));
  assert.ok(opportunities.includes("md:grid-cols-3"));
  assert.equal((opportunities.match(/mt-auto pt-6/g) || []).length, 3);
  for (const label of ["Sponsor an event", "Contribute", "Develop an event"]) {
    assert.match(opportunities, new RegExp('class="[^"]*rounded-full[^"]*"[^>]*>' + label + '</button>'));
  }
});

test("partner event listings use consistent capacity wording and distinguish actual attendance", () => {
 const html = renderPartners();
 const events = html.slice(html.indexOf('id="partner-events"'), html.indexOf('</section>', html.indexOf('id="partner-events"')));
 assert.ok(events.includes("103 guests attended in 2026"));
 assert.ok(events.includes("Capacity: 120 guests"));
 assert.ok(events.includes("Capacity: 200 guests"));
 assert.ok(events.includes("Capacity: 78 seats"));
 assert.doesNotMatch(events, /Attendees capacity|Seats capacity/);
});

test("partnership journey uses three distinct stages and the Hub illustration contains no guest data", () => {
  const html = renderPartners();
  const journey = html.slice(html.indexOf('id="partner-formats"'), html.indexOf('id="partner-authority"'));
  for (const label of ["Before the event", "During the event", "After the event", "Post-event attendance reporting"]) assert.ok(journey.includes(label), label);
  assert.ok(journey.includes("md:grid-cols-3"));
  assert.ok(journey.includes("agreed partnership"));
  const hub = html.slice(html.indexOf('id="partner-objectives"'), html.indexOf('</section>', html.indexOf('id="partner-objectives"')));
  for (const label of ["Event information", "Registration progress", "Permitted registrant information", "Marketing materials", "Post-event reporting", "Published event content"]) assert.ok(hub.includes(label), label);
  assert.match(hub, /a bespoke platform built to help you maximise the value of your partnership/);
  assert.match(hub, /align social media activity and announcements with our communications calendar/);
  assert.match(hub, /identify potential prospects and build business relationships/);
  assert.match(hub, /Illustration of the partner interface/);
  assert.match(hub, /no live guest data shown/);
  assert.match(hub, /href="\/eventhub\/"[^>]*>Open the Event Hub/);
  assert.doesNotMatch(hub, /<input|<table|<button|<iframe/);
});
