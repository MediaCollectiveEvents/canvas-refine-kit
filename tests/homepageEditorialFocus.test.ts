import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import homepage from "../src/content/homepage.json";
import events from "../src/content/events.json";
test("Home highlights the next event without repeating the full programme", () => {
  assert.equal(homepage.sections.find(s => s.type === "eventDiscovery")?.hidden, true);
  const home = readFileSync("src/pages/Home.tsx", "utf8");
  assert.ok(home.includes("articleSummaryMinutes"));
  assert.ok(home.includes("Contribute") || home.includes("Share your expertise"));
  assert.ok(home.includes("<Footer hideAttendanceCTA />"));
  assert.equal(homepage.sections.find(s => s.type === "aboutIntro")?.body?.split("\n\n").length, 2);
});
test("2027 breakfast venue is unconfirmed and historical record stays intact", () => {
  const upcoming = events.events.find(e => e.id === 6);
  assert.equal(upcoming?.venue, "Venue to be confirmed");
  assert.equal(upcoming?.location, "Amsterdam");
  assert.doesNotMatch(JSON.stringify(upcoming), /The Traveller/i);
  assert.equal(events.events.find(e => e.id === 3)?.venue, "The Traveller");
});
