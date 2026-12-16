import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import PageHero from "../src/components/shared/PageHero";

for (const presentation of ["business", "editorial"] as const) {
  test(`${presentation} hero is CTA-free by default even with existing CTA content`, () => {
    const html = renderToStaticMarkup(<PageHero presentation={presentation} title="Our story" eyebrow="Our community"
      description="Supporting copy" image="/uploads/hero.png"
      primaryCtaText="Hero action" primaryCtaHref="/events"
      secondaryCtaText="Second hero action" secondaryCtaHref="/partners" />);
    assert.ok(html.includes("Our story"));
    assert.ok(html.includes("Supporting copy"));
    assert.ok(html.includes("/uploads/hero.png"));
    assert.ok(!html.includes("Hero action"));
    assert.ok(!html.includes("Second hero action"));
    assert.ok(!html.includes("<button"));
    assert.ok(!html.includes("<a "));
  });
}


test("public heroes share the responsive heading and description contract without fixed desktop height", () => {
  const html = renderToStaticMarkup(<PageHero presentation="public" eyebrow="Section" title="Example heading" description="Supporting copy" />);
  assert.ok(html.includes("site-page-h1"));
  assert.ok(html.includes("leading-[1.12]"));
  assert.ok(html.includes("font-body text-base leading-relaxed text-[#9bd3c8]"));
  assert.ok(html.includes("lg:min-h-[clamp(480px,calc(100svh-270px),560px)]"));
  assert.ok(!html.includes("lg:h-[clamp"));
});


test("public photo hero preserves the whole source image without unrelated mobile artwork", () => {
  const html = renderToStaticMarkup(<PageHero presentation="public" eyebrow="OUR TEAM" title="Different perspectives. Shared purpose." description="Supporting copy" publicPhoto={{ src: "/uploads/team/off-air-team.jpeg", alt: "Four people on stage", width: 2048, height: 512 }} />);
  assert.ok(html.includes("site-page-h1"));
  assert.ok(html.includes("lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"));
  assert.match(html, /<img[^>]*src="\/uploads\/team\/off-air-team.jpeg"[^>]*alt="Four people on stage"/);
  assert.ok(html.includes("object-contain"));
  assert.ok(!html.includes("website-hero-mobile"));
  assert.ok(!html.includes("pb-[60vw]"));
});
