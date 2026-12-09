import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const purposes = new Set(["events", "insights", "commercial"]);
const timestamp = value => typeof value === "string" &&
  /T.*(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));

export function prepareEventbriteEvidence(rows, reviewedMappings) {
  const operations = [];
  const holds = {};
  const mark = reason => { holds[reason] = (holds[reason] ?? 0) + 1; };
  const seen = new Set();
  for (const row of rows) {
    if (row.answeredByAttendee !== true || row.bookerProvidedAnswer === true ||
        typeof row.respondentEmail !== "string" || !row.email ||
        row.respondentEmail.trim().toLowerCase() !== row.email.trim().toLowerCase()) {
      mark("attendee_identity_not_evidenced");
      continue;
    }
    const mapping = reviewedMappings.filter(entry => entry.eventId === row.eventId &&
      entry.questionId === row.questionId && entry.wording === row.wording && entry.affirmativeResponse === row.response);
    if (mapping.length !== 1 || !mapping[0].version || !mapping[0].purposes?.length ||
        mapping[0].purposes.some(purpose => !purposes.has(purpose))) {
      mark("response_or_wording_not_approved");
      continue;
    }
    if (!row.eventName || !row.questionId || !/^\d+$/.test(row.eventId) || !/^\d+$/.test(row.attendeeId) ||
        !timestamp(row.registeredAt) || !timestamp(row.respondedAt) || Date.parse(row.respondedAt) < Date.parse(row.registeredAt)) {
      mark("registration_evidence_incomplete");
      continue;
    }
    const key = JSON.stringify([row.eventId, row.attendeeId, row.questionId]);
    if (seen.has(key)) throw Error("Duplicate attendee/question evidence requires review");
    seen.add(key);
    operations.push({
      p_event: row.eventId, p_event_name: row.eventName, p_attendee: row.attendeeId,
      p_registered_at: row.registeredAt, p_responded_at: row.respondedAt, p_email: row.email.trim().toLowerCase(),
      p_question: row.questionId, p_wording: row.wording, p_response: row.response,
      p_mapping_version: mapping[0].version, p_purposes: [...new Set(mapping[0].purposes)], p_answered_by_attendee: true,
    });
  }
  return { operations, holds };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [evidence, mappings] = process.argv.slice(2);
  if (!evidence || !mappings) throw Error("Provide attendee evidence JSON and reviewed mapping JSON");
  const result = prepareEventbriteEvidence(JSON.parse(await readFile(evidence)), JSON.parse(await readFile(mappings)));
  // Use a private staging review file when redirecting this report.
  console.log(JSON.stringify(result, null, 2));
}
