# OFF AIR production candidate — not authorised for deployment

This branch applies only the approved standalone questionnaire, email-link attendee replay, and owner-only questionnaire reporting changes to the current production commit. It does not merge staging, alter unrelated public content, or deploy anything. The previous Insights query redirects to the dedicated questionnaire; no new public promotional block is added. The original questionnaire HTML is a source-only visual regression fixture, not a published form.

## Acceptance and release gates

- [x] Confirm one authoritative reviewed OFF AIR report, 103 attended source rows, and three audio/transcript pairs in non-public storage. Aggregate-only production check; no raw production data exported.
- [ ] Reconcile six attended rows containing multiple email addresses. Only 97 rows currently contain one valid mailbox; the existing exact-email gate would reject the other six. Resolve each to a single evidence-backed address in a private, audited mapping, without publishing personal addresses to GitHub or overwriting source evidence. Retest all 103 unique eligible addresses and ambiguity/denial cases. The mailout CSV is not an entitlement write.
- [x] Local production build and payload validation; synthetic SQL and mocked browser checks; eight-option agreement.
- [ ] Rehearsal: apply only missing email-link migration and deploy the matching gateway. Confirm retention job, approved test-only mail recipient, provider delivery and access link expiry; test actual emailed link, eligible and ineligible identities, completed and not-completed states, audio and transcripts. Never use actual attendee data in tests.
- [ ] Controller approves privacy/retention assessment, provider configuration and release, including access limitation and separate optional marketing choice.
- [ ] Production: take schema/function/config rollback references; apply five reviewed migrations in order, keeping enabled=false; configure and test gateway and daily retention job; check access policies and private storage. These are separate approved production operations.
- [ ] Promote branch only after explicit approval: main automatically deploys. Confirm exact deployed build and routes, verify authenticated access through controlled acceptance, then enable replay only after all checks and separate approval. Do not send attendee campaign until live journey verified.

Rollback: disable replay immediately if an access or delivery check fails, revert the isolated website changes through the normal production release process and preserve legitimate submitted records and audit evidence. Do not delete answers or restore wider media access as an automatic rollback. Verify any restoration of prior media access separately.

The latest source QA branch already passed its mocked journey; this candidate requires its own isolated validation. A passing mocked test does not establish live email delivery.
