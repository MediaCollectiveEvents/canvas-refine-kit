import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import WhoAttendsSection from "../src/components/sections/WhoAttendsSection";
import Community from "../src/pages/Community";
import { PreviewProviders } from "../src/cms/previews/PreviewLayout";
import homepage from "../src/content/homepage.json";

const section = homepage.sections.find(item => item.type === "whoAttends")!;
const home = renderToStaticMarkup(<WhoAttendsSection section={section} />);

test("Home retains the approved In Good Company figures and labels", () => {
  assert.match(home, /300\+/);
  for (const value of ["THE 3", "THE 5", "THE 8", "Top Tech Giants", "Major Hollywood Studios", "Leading Streamers", "md:text-[66px]", "md:text-[74px]", "md:text-[88px]"]) assert.ok(home.includes(value), value);
  assert.doesNotMatch(home, /href=|<svg|unique guests across 6 events/);
});

test("Home uses equal-width desktop columns and compact mobile label rows without oversized captions", () => {
  assert.match(home, /mt-8 grid md:grid-cols-3/);
  assert.match(home, /grid-cols-\[112px_minmax\(0,1fr\)\]/);
  assert.match(home, /md:first:border-l-0/);
  assert.match(home, /font-body text-base font-medium/);
  assert.match(home, /md:mt-3 md:text-xl/);
  assert.doesNotMatch(home, /min-h-\[2\.6em\]|site-section-compact/);
});

test("Community reduces its figures, matches label typography and keeps snapshot content intact", () => {
  const html = renderToStaticMarkup(<PreviewProviders route="/community"><Community /></PreviewProviders>);
  const start = html.indexOf('id="community-audience-snapshot"');
  const snapshot = html.slice(start, html.indexOf('</section>', start));
  assert.equal((snapshot.match(/text-\[48px\]/g) || []).length, 3);
  assert.equal((snapshot.match(/md:text-\[64px\]/g) || []).length, 3);
  assert.match(snapshot, /grid-cols-\[112px_minmax\(0,1fr\)\]/);
  assert.match(snapshot, /mt-6 max-w-3xl font-body text-sm/);
  assert.doesNotMatch(snapshot, /text-8xl|text-6xl|site-section-compact/);
  for (const value of ['75', '321', '661', 'C-suite guests', 'senior leaders*', 'unique guests across 6 events']) assert.ok(snapshot.includes(value));
});

test("Partners links to Community without republishing the audience snapshot", async () => {
  const { default: Partners } = await import('../src/pages/Partners');
  const html = renderToStaticMarkup(<PreviewProviders route="/partners"><Partners /></PreviewProviders>);
  assert.match(html, /id="partner-authority"/);
  assert.match(html, /href="\/community"[^>]*>Explore the community/);
  assert.doesNotMatch(html, /unique guests across 6 events|senior leaders\*/);
});


test("Community explains participation without implying membership and points to specific next steps", () => {
  const html = renderToStaticMarkup(<PreviewProviders route="/community"><Community /></PreviewProviders>);
  assert.ok(html.includes("A connected community of industry peers"));
  assert.ok(html.includes("Shaped by shared interests, professional relationships and friendships that extend beyond our events."));
  assert.ok(html.includes("A community that grows naturally"));
  assert.ok(html.includes("There is no formal membership."));
  assert.ok(html.includes("There is no formal membership."));
  assert.match(html, /href="\/events#attending"[^>]*>How invitations and attendance work/);
  assert.match(html, /href="\/events"[^>]*>Explore our events/);
  assert.match(html, /class="[^"]*rounded-full[^"]*"[^>]*>Suggest a topic or contribute/);
  assert.doesNotMatch(html, /Do you organise events for companies\?|How can my company partner with The Media Collective\?/);
});

test("Community includes Laurissa Yeung Shea’s testimonial with the supplied company and wording", () => {
  const html = renderToStaticMarkup(<PreviewProviders route="/community"><Community /></PreviewProviders>);
  assert.ok(html.includes("With the Media Collective events, I never hesitate to say yes as I know the event will always be engaging."));
  assert.ok(html.includes("I know it is always a friendly community to learn and network."));
  assert.ok(html.includes("Laurissa Yeung Shea · Skydance"));
});
