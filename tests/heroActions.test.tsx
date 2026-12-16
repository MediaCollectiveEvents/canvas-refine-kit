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
  assert.ok(html.includes("grid gap-6 sm:gap-8"));
  assert.ok(html.includes("OUR TEAM"));
  assert.ok(html.includes("max-w-full whitespace-pre-line"));
  assert.ok(!html.includes("sm:min-h-[440px]"));
  assert.match(html, /<img[^>]*src="\/uploads\/team\/off-air-team.jpeg"[^>]*alt="Four people on stage"/);
  assert.ok(html.includes("object-contain"));
  assert.ok(!html.includes("website-hero-mobile"));
  assert.ok(!html.includes("pb-[60vw]"));
});

test("public hero CTA links wrap without changing the lozenge design", () => {
 const html = renderToStaticMarkup(<PageHero presentation="public" title="Insights" showCtas primaryCtaText="Browse insights" primaryCtaHref="#browse-insights" secondaryCtaText="Contribute to Insights" secondaryCtaHref="#contribute-to-insights" />);
 assert.match(html, /class="[^"]*rounded-full[^"]*"[^>]*>Browse insights/);
 assert.match(html, /class="[^"]*rounded-full[^"]*"[^>]*>Contribute to Insights/);
 assert.ok(html.includes("whitespace-normal"));
});

test("community hero supports a narrower description to keep copy clear of artwork", () => {
  const html = renderToStaticMarkup(<PageHero presentation="public" title="A connected community" description="Supporting copy" descriptionClassName="sm:!max-w-[min(340px,32vw)]" />);
  assert.match(html, /<p[^>]*sm:!max-w-\[min\(340px,32vw\)\][^>]*>/);
});
