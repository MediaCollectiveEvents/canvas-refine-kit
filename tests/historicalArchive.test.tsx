import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import EventPageTemplate from "../src/components/shared/EventPageTemplate";
import EventsListing from "../src/components/sections/EventsListing";
import OurEventsSection from "../src/components/sections/OurEventsSection";
import { existsSync } from "node:fs";
import { getHistoricalEventPhotos } from "../src/lib/historicalEventPhotos";
import { eventSeo } from "../src/lib/pageSeo";
import { getAllEvents, getEventById, getEventIssues, getPastEvents, getUpcomingEvents, getRegistrationId } from "../src/lib/events";
import history from "../src/content/historicalEventRecords.json";
import { getCanonicalRoutes } from "../src/lib/canonicalRoutes.mjs";
import content from "../src/content/events.json";

const clock = new Date("2026-12-31T12:00:00Z");
test("all eight 2026 archive records remain available without shifting existing IDs or publishing attendance counts", () => {
  const rows=getPastEvents(undefined,clock).filter(e=>e.date.startsWith("2026"));
  assert.equal(rows.length,8);
  assert.deepEqual(new Set(rows.map(e=>e.id)),new Set([1,2,3,4,9,10,11,12]));
  assert.ok(rows.every(e=>!/^\d+/.test(e.attendanceStatement || "")));
  assert.equal(getAllEvents().length,20);
  assert.deepEqual(getUpcomingEvents(undefined,undefined,clock).map(e=>e.id),[5,8,6,7]);
  assert.equal(getEventIssues().length,0);
  for(const id of [9,10,11,12,13,14,15,16,17,18,19,20]) {
    assert.equal(getRegistrationId(id),undefined);
    assert.ok(getCanonicalRoutes(content).some(r=>r.path===`/events/${id}`));
  }
  assert.equal(getCanonicalRoutes(content).length,29);
  assert.equal(history.length,6);
  assert.ok(history.every(r=>!Object.hasOwn(r,"date")));
});

test("completed pages show historical overview and a forward-looking link without attendance figures, never a stale signup", () => {
  for(const event of getPastEvents(undefined,clock)){
    const html=renderToStaticMarkup(createElement(EventPageTemplate,{event,onRequest:()=>{throw Error("unexpected submission")}}));
    assert.match(html,/Completed event/);
    assert.match(html,/Browse upcoming events/);
    assert.doesNotMatch(html,/>Why Attend<\/h2>|>What To Expect<\/h2>|>Request an Invitation<\/button>|>Register interest<\/button>|Capacity:|Time to be confirmed/);
    assert.match(html,/(?:Event overview|OFF AIR 2026 recap)/);
    assert.doesNotMatch(html,/\b\d+\s+(?:guests|participants|recorded attendees)\b/i);
    assert.doesNotMatch(html,/>Attendance<\/dt>/);
    assert.doesNotMatch(eventSeo(event).description || "",/\b\d+\s+(?:guests|participants|attendees)\b/i);
  }
  const off=renderToStaticMarkup(createElement(EventPageTemplate,{event:getEventById(4)!,onRequest:()=>{}}));
  assert.match(off,/Event producers/);
  assert.match(off,/\/insights\/off-air-2026-beyond-broadcast/);
  assert.doesNotMatch(off,/103 guests attended/);
  assert.match(off,/Panels/);
});

test("archive is grouped by descending year with dated details and separate year-only records", () => {
  const html=renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:["/events"]},createElement(EventsListing,{showPastEventsInitially:true})));
  let previous=-1;
  for(const year of [2026,2025,2024,2023,2022]){
    const idx=html.indexOf(`id="archive-year-${year}"`);
    assert.ok(idx>previous, String(year)); previous=idx;
  }
  for(const id of [1,2,3,4,9,10,11,12,13,14,15,16,17,18,19,20]) assert.ok(html.includes(`href="/events/${id}"`));
  assert.match(html,/Top Gun: Maverick private screening/);
  const archive=html.slice(html.indexOf('id="past-events"'),html.indexOf('id="attending"'));
  assert.doesNotMatch(archive,/\b\d+\s+(?:guests|participants|recorded attendees)\b/i);
  assert.ok(history.every(r=>!Object.hasOwn(r,"attended")));
  assert.doesNotMatch(html,/Exact event date not in the published archive/);
  assert.doesNotMatch(html,/1 January 2022/);
});

test("past event overview tiles omit exact attendance or capacity numbers", () => {
  for(const presentation of ["editorial", undefined] as const) {
    const html=renderToStaticMarkup(createElement(OurEventsSection,{section:{items:[{eventId:4}]},presentation}));
    assert.match(html,/Past event/);
    assert.doesNotMatch(html,/103|Capacity:|Attendees/);
  }
});


test("approved photography is shown only on its historical event edition", () => {
  const expected = new Map([[1,1],[2,1],[4,1],[13,2],[14,1]]);
  const archive=renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:["/events"]},createElement(EventsListing,{showPastEventsInitially:true})));
  for (const event of getAllEvents()){
    const photos=getHistoricalEventPhotos(event);
    assert.equal(photos.length,expected.get(event.id) ?? 0,String(event.id));
    const html=renderToStaticMarkup(createElement(EventPageTemplate,{event,onRequest:()=>{}}));
    for (const photo of photos) {
      assert.ok(existsSync("public"+photo.src));
      assert.ok(existsSync("public"+photo.small));
      assert.ok(html.includes(photo.src));
      assert.ok(html.includes(photo.alt.replace(/&/g,"&amp;")));
    }
    if (photos[0]) assert.ok(archive.includes(photos[0].small));
    else if (!isNaN(Date.parse(event.date)) && event.date >= "2027") assert.doesNotMatch(html,/uploads\/event-archive\//);
  }
});
