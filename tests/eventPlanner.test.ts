import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { matchRoutes } from "react-router-dom";

test("App temporarily redirects Calendar while event listings and details remain public", () => {
  const app = readFileSync("src/App.tsx", "utf8");
  const paths = [...app.matchAll(/<Route path="([^"]+)"/g)].map(match => match[1]);
  assert.ok(app.includes('<Route path="/events/calendar" element={<Navigate to="/events" replace />} />'));
  assert.ok(app.includes('<Route path="/events" element={<Events />} />'));
  const settings = JSON.parse(readFileSync("src/content/settings.json", "utf8"));
  assert.equal(settings.nav.find((item: { url?: string }) => item.url === "/events/calendar"), undefined);
  assert.ok(!readFileSync("src/components/sections/EventDiscoverySection.tsx", "utf8").includes('to="/events/calendar"'));
  assert.deepEqual(settings.nav.filter((item: { type?: string }) => item.type === "blog").map((item: { href?: string }) => item.href), ["/insights"]);
  assert.ok(app.includes('<Route path="/blog" element={<LegacyBlogRedirect />} />'));
  assert.ok(paths.indexOf("/events/calendar") > -1);
  assert.ok(paths.indexOf("/events/calendar") < paths.indexOf("/events/:id"));
  const routes = paths.map(path => ({ path }));
  assert.equal(matchRoutes(routes, "/events/calendar")?.at(-1)?.route.path, "/events/calendar");
  for (const id of [1, 2, 3, 4, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) {
    const match = matchRoutes(routes, `/events/${id}`)?.at(-1);
    assert.equal(match?.route.path, "/events/:id");
    assert.equal(match?.params.id, String(id));
  }
});
