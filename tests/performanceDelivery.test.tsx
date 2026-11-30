import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import MobileHeroArtwork from "../src/components/shared/MobileHeroArtwork";
import { mobileHeroDelivery, mobileHeroes } from "../src/lib/mobileHero.mjs";
import { initialResourceHints } from "../scripts/generate-static-heads.mjs";
import Home from "../src/pages/Home";
import Events from "../src/pages/Events";
import Community from "../src/pages/Community";
import Partners from "../src/pages/Partners";
import FAQ from "../src/pages/FAQ";
import { PreviewProviders } from "../src/cms/previews/PreviewLayout";

const attribute = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1]?.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");

// Render actual page callers: testing MobileHeroArtwork alone cannot detect
// a PageHero presentation branch overriding its responsive size hint.
for (const [route, Page] of [["/", Home], ["/events", Events], ["/community", Community], ["/partners", Partners]] as const) {
  test(`${route} actual hero matches its initial preload, including size selection`, () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, "window");
    Object.defineProperty(globalThis, "window", { configurable: true, value: {
      location: { origin: "https://mediacollective.events" }, addEventListener() {}, removeEventListener() {},
    } });
    let html: string;
    try { html = renderToStaticMarkup(createElement(PreviewProviders, { route, children: createElement(Page) })); }
    finally {
      if (original) Object.defineProperty(globalThis, "window", original);
      else Reflect.deleteProperty(globalThis, "window");
    }
    const sources = html.match(/<source\b[^>]*type="image\/webp"[^>]*>/g) ?? [];
    const heroes = sources.filter(source => source.includes(mobileHeroes[route].fallback.replace(".webp", "")));
    assert.equal(heroes.length, 1);
    const hint = initialResourceHints(route);
    assert.equal((hint.match(/rel="preload"/g) ?? []).length, 1);
    for (const [preload, picture] of [["imagesrcset", "srcSet"], ["imagesizes", "sizes"], ["media", "media"]]) {
      assert.equal(attribute(hint, preload), attribute(heroes[0], picture), `${route}: ${preload}`);
    }
    assert.equal(attribute(heroes[0], "sizes"), "100vw");
    assert.equal(attribute(heroes[0], "media"), "(width < 640px)");
  });
}

test("FAQ full-width mobile artwork has no competing preload", () => {
  const html = renderToStaticMarkup(createElement(PreviewProviders, { route: "/faq", children: createElement(FAQ) }));
  const source = html.match(/<source\b[^>]*type="image\/webp"[^>]*>/)?.[0] ?? "";
  assert.equal(attribute(source, "sizes"), "100vw");
  assert.equal(initialResourceHints("/faq"), "");
});

test("mobile preload and picture select identical responsive hero candidates", () => {
  const html = renderToStaticMarkup(createElement(MobileHeroArtwork));
  const source = html.match(/<source\b[^>]*type="image\/webp"[^>]*>/)?.[0] ?? "";
  const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
  for (const path of ["/", "/events", "/community", "/partners"] as const) {
    const routeHtml = renderToStaticMarkup(createElement(MobileHeroArtwork, { path }));
    const source = routeHtml.match(/<source\b[^>]*type="image\/webp"[^>]*>/)?.[0] ?? "";
    assert.ok(source.includes(mobileHeroes[path].srcSet));
    const hint = initialResourceHints(path).replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    assert.equal(attr(hint, "imagesrcset"), attr(source, "srcSet"));
    assert.equal(attr(hint, "imagesizes"), attr(source, "sizes"));
    assert.equal(attr(hint, "media"), attr(source, "media"));
    assert.match(hint, /fetchpriority="high"/);
  }
  assert.match(html, /fetchPriority="high"/);
  assert.doesNotMatch(html, /loading="lazy"/);
  assert.match(html, /width="1080" height="1350"/);
  assert.equal(attr(source, "sizes"), "100vw");
  assert.match(source, /website-hero-mobile-v2-640.webp 640w/);
  for (const path of ["/faq", "/privacy-policy", "/events/4", "/missing"]) assert.equal(initialResourceHints(path), "");
  for (const delivery of Object.values(mobileHeroes)) for (const candidate of delivery.srcSet.split(", ")) assert.ok(existsSync(`public${candidate.split(" ")[0]}`), candidate);
});

test("full-width hero layouts keep their own size hint without changing candidates", () => {
  const html = renderToStaticMarkup(createElement(MobileHeroArtwork, { sizes: "100vw" }));
  assert.match(html, /sizes="100vw"/);
  assert.ok(html.includes(mobileHeroDelivery.srcSet));
  assert.doesNotMatch(html, /sizes="80vw"/);
});

test("custom artwork does not inherit the default artwork's responsive candidates", () => {
  const html = renderToStaticMarkup(createElement(MobileHeroArtwork, { src: "/uploads/custom.png" }));
  assert.match(html, /srcSet="\/uploads\/custom.png"/);
  assert.doesNotMatch(html, /website-hero-mobile/);
});

test("the site keeps the same font families and weight ranges on its own origin", () => {
  const html = readFileSync("index.html", "utf8");
  const css = readFileSync("public/fonts/site-fonts.css", "utf8");
  assert.match(html, /<link rel="stylesheet" href="\/fonts\/site-fonts.css"/);
  assert.doesNotMatch(html + css + readFileSync("src/index.css", "utf8"), /fonts\.googleapis\.com|fonts\.gstatic\.com/);
  assert.match(css, /font-family: 'Montserrat';[^}]+font-weight: 300 700;/);
  assert.match(css, /font-family: 'Source Sans 3';[^}]+font-weight: 400 600;/);
  assert.match(css, /font-family: 'Satisfy';[^}]+font-weight: 400;/);
  const files = [...css.matchAll(/url\((\/fonts\/[^)]+\.woff2)\)/g)];
  assert.ok(files.length >= 3);
  for (const [, file] of files) assert.equal(readFileSync(`public${file}`).subarray(0, 4).toString(), "wOF2");
});

test("secondary mobile artwork uses the supplied page images, leaving Home unchanged", () => {
  assert.equal(mobileHeroes["/events"].source, "/uploads/website-hero-events-mobile.png");
  assert.equal(mobileHeroes["/community"].source, "/uploads/website-hero-community-mobile.png");
  assert.equal(mobileHeroes["/partners"], mobileHeroes["/community"]);
  assert.equal(mobileHeroes["/"], mobileHeroDelivery);
  assert.equal(mobileHeroDelivery.source, "/uploads/website-hero-mobile-v2.png");
  for (const path of ["/events", "/community", "/partners"] as const) {
    const html = renderToStaticMarkup(createElement(MobileHeroArtwork, { path }));
    assert.match(html, /width="675" height="844"/);
    assert.doesNotMatch(html, /website-hero-mobile-v2/);
    assert.match(html, /sm:hidden/);
  }
});
