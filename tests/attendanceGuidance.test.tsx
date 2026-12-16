import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import EventsListing from "../src/components/sections/EventsListing";
import { PreviewProviders } from "../src/cms/previews/PreviewLayout";

test("event listing provides practical attendance guidance at the legacy FAQ destination", () => {
 const html = renderToStaticMarkup(<PreviewProviders route="/events"><EventsListing /></PreviewProviders>);
 assert.match(html, /id="attending"/);
 for (const question of ["Who are the events for?", "How do invitations and registration work?", "How much does it cost to attend?", "What if I have accessibility requirements?"]) assert.ok(html.includes(question), question);
 assert.match(html, /href="\/privacy-policy"[^>]*>Privacy Policy/);
});
