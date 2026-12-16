import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
const content = JSON.parse(readFileSync("src/content/community.json", "utf8"));
const page = readFileSync("src/pages/Community.tsx", "utf8");

test("Community explains invitation-only events before audience evidence and participation", () => {
  assert.deepEqual(content.sections.map(section => section.id), ["community-attendance", "community-audience-snapshot", "community-organisations", "community-faq", "community-participation"]);
  assert.match(content.sections[0].body, /invitation-only events/);
  assert.match(content.sections[0].body, /There is no formal membership/);
  assert.equal(content.sections[1].heading, "75 — C-suite guests\\n321 — senior leaders*\\n661 — unique guests across 6 events".replaceAll("\\n", "\n"));
  assert.equal(content.sections[2].organisations.length, 38);
  assert.ok(page.includes("Our community in numbers"));
  assert.ok(page.includes("In their own words"));
  assert.ok(page.includes("Share your ideas"));
  assert.ok(page.includes("<Footer hideAttendanceCTA />"));
});

test("Community closes with a clear invitation to participate", () => {
  const section = content.sections.find(section => section.id === "community-participation");
  assert.equal(section.heading, "Be part of the conversation");
  assert.match(section.body, /Our events are invitation-only/);
  assert.ok(page.includes("Explore our events"));
  assert.ok(page.includes("Share your ideas"));
  assert.doesNotMatch(page, /How invitations and attendance work/);
});
