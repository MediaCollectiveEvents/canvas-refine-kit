import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import EventPageTemplate from "../src/components/shared/EventPageTemplate";
import { getAllEvents, getEventById } from "../src/lib/events";
import { getOffAirUpcomingEvents } from "../src/lib/offAirEditorial";

const event = getEventById(4)!;
const render = (value = event) => renderToStaticMarkup(createElement(EventPageTemplate, { event: value, onRequest() {} }));

test("the completed OFF AIR recap leads with the approved copy and offers analysis and updates", () => {
  const html = renderToStaticMarkup(createElement(EventPageTemplate, {
    event, onRequest() {}, onEventUpdates() {},
  }));
  assert.match(html, />OFF AIR 2026 recap<\/h1>/);
  assert.match(html, /When viewers find programmes on YouTube/);
  assert.ok(html.indexOf("Read the OFF AIR analysis") < html.indexOf("What we covered"));
  assert.match(html, /href="\/insights\/off-air-2026-beyond-broadcast"/);
  assert.match(html, /Get updates about future events/);
  for (const title of ["The Debrief", "AI Survival Guide", "Faultline Futures", "decodeTV Impact Awards"]) {
    assert.match(html, new RegExp(`>${title}</h3>`));
  }
  for (const name of ["Stuart Thomson", "Damon Neale", "Tommy Flanagan", "Signal Shift", "Waldo Consulting"]) {
    assert.ok(html.includes(name), name);
  }
  assert.match(html, /Panellists on stage at White City House/);
  assert.doesNotMatch(html, /103 guests|>Why Attend<\/h2>|>Request an Invitation<\/button>|>Register interest<\/button>/);
});

test("OFF AIR content fields remain editable and host association records remain authoritative", () => {
  const html = render({ ...event, description: "Draft introduction", programme: [{ description: "DRAFT SESSION\n\nDraft session copy" }], partners: [{name: "Future host", url: "https://example.com"}] });
  assert.match(html, /Draft introduction/);
  assert.match(html, />DRAFT SESSION<\/h3>/);
  assert.match(html, /Draft session copy/);
  assert.match(html, />Future host<\/h3>/);
  assert.doesNotMatch(html, />Faultline<\/h3>/);
});

test("OFF AIR recommendations resolve the three existing canonical upcoming editions", () => {
  const events = getOffAirUpcomingEvents();
  assert.deepEqual(events.map(item => item.id), [5, 8, 6]);
  for (const item of events) assert.ok(getAllEvents().some(existing => existing.id === item.id && existing.title === item.title));
});

test("other events retain their own actions and the recap has a navigation fallback", () => {
  assert.match(render(getEventById(3)!), />Event overview<\/h2>/);
  assert.match(render({ ...getEventById(5)!, startsAt: undefined, endsAt: undefined, date: "2099-05-12" }), />Request an Invitation<\/button>/);
  assert.match(render(), />Browse upcoming events<\/a>/);
  assert.doesNotMatch(render(), /Get updates about future events/);
});
