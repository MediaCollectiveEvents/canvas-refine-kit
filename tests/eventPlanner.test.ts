import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { matchRoutes } from "react-router-dom";

test("Planner navigation is confined to the staging Event Hub", () => {
  const app = readFileSync("src/App.tsx", "utf8");
  const paths = [...app.matchAll(/<Route path="([^"]+)"/g)].map(match => match[1]);
  assert.ok(app.includes('<Route path="/events/calendar" element={<LegacyPublicRedirect to={isEventHubStaging ? "/eventhub/" : "/events"} />} />'));
  assert.ok(app.includes('<Route path="/eventhub/planner" element={isEventHubStaging ? <EventPlanner /> : <LegacyPublicRedirect to="/eventhub/" />}} />'));
  assert.ok(readFileSync("src/components/shared/EventHubLanding.tsx", "utf8").includes('to="/eventhub/planner"'));
  assert.doesNotMatch(readFileSync("src/components/sections/EventsListing.tsx", "utf8"), /showPlanner|\/events\/calendar|\/eventhub\/planner/);
  assert.doesNotMatch(readFileSync("src/content/events.json", "utf8"), /\/events\/calendar/);
  assert.ok(app.includes('<Route path="/events" element={<Events />} />'));
  const settings = JSON.parse(readFileSync("src/content/settings.json", "utf8"));
  assert.equal(settings.nav.find((item: { url?: string }) => item.url === "/events/calendar"), undefined);
  assert.ok(!readFileSync("src/components/sections/EventDiscoverySection.tsx", "utf8").includes('to="/events/calendar"'));
  assert.ok(settings.nav.some((item: { label?: string; href?: string }) => item.label === "Insights" && item.href === "/insights"));
  assert.ok(app.includes('<Route path="/blog" element={<LegacyPublicRedirect to="/insights" />} />'));
  assert.ok(paths.indexOf("/events/calendar") > -1);
  assert.ok(paths.indexOf("/events/calendar") < paths.indexOf("/events/:id"));
  const routes = paths.map(path => ({ path }));
  assert.equal(matchRoutes(routes, "/events/calendar")?.at(-1)?.route.path, "/events/calendar");
  for (const id of [1, 2, 3, 4]) {
    const match = matchRoutes(routes, `/events/${id}`)?.at(-1);
    assert.equal(match?.route.path, "/events/:id");
    assert.equal(match?.params.id, String(id));
  }
});
