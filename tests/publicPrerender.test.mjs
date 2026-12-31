import assert from "node:assert/strict";
import test from "node:test";
import { injectBody, privateClientShell } from "../scripts/public-shells.mjs";

const empty = '<html><head><title>Site</title></head><body><div id="root"></div></body></html>';
test("public HTML is visible without JS and inactive animation is stripped", () => {
  const html = injectBody(empty, '<main id="main-content"><h1 style="opacity:0;transform:translateY(40px)">Public heading</h1><a href="/events">Events</a><p style="opacity:0.5">Unchanged</p></main>');
  assert.match(html, /<h1 style="">Public heading<\/h1>/);
  assert.match(html, /opacity:0.5/);
  assert.match(html, /<main id="main-content">/);
  assert.match(html, /href="\/events"/);
  assert.throws(() => injectBody(html, "repeat"));
});
test("protected client stays empty, retains script and declares noindex in raw head", () => {
  const html = empty.replace("</head>", '<script type="module" src="/assets/app.js"></script></head>');
  const protectedShell = privateClientShell(html);
  assert.match(protectedShell, /<div id="root"><\/div>/);
  assert.match(protectedShell, /name="robots" content="noindex, nofollow, noarchive"/);
  assert.match(protectedShell, /src="\/assets\/app.js"/);
  assert.doesNotMatch(protectedShell, /data-public-prerender|<main/);
  assert.throws(() => privateClientShell(protectedShell));
});
