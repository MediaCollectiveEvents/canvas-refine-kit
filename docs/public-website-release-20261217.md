# Public website release — 17 December 2026

Status: preparation only; NOT a deployable candidate. No production promotion authorised.

## Frozen references

- Production base: `51e1411bb8d07c6c837d611147345584bf2dc6b3` (last successful deployment run 49375000033; retained artifact 16801746600).
- Accepted staging: `40a643e98ea34aa76476a525c9b26a1eb187ef17` (deployment 50048150084; artifact 17112283977).
- Public acceptance: 28/28 (run 50057259444). Targeted contact: 10/10 (run 50059969099). Screenshots and test records retained in Actions. Contact test blocked non-CAPTCHA POSTs and is not a new real delivery test; previous staging delivery is recorded in the website implementation tracker.
- Main and staging are divergent (223 staging-only and 49 main-only commits). Do NOT merge staging wholesale.

## Scope to reconcile from the accepted public website

Home: `src/pages/Home.tsx`, HomepageRenderer, homepage content, WhoAttendsSection, OurEventsSection, EventsSection, shared hero and testimonial presentation. Reconcile article cards with the production Insights publication state.

Events: Events page, event discovery/listing, events content and attendance guidance. Preserve production event details, report and registration behavior; exclude the staging planner and its download intake.

Community: Community page, community content, testimonial allocation and approved carousel, shared hero and footer. Keep the approved invitation-only and no-formal-membership wording.

Partners: Partners page, PartnersPageRenderer, partners content and Event Hub proposition. Reconcile contextual CTA labels and enquiry subjects into existing production forms. Preserve production partnership enquiry routing and acknowledgements.

Team: staged Team page, team images, contributor/media partner records, navigation and SEO. Production /about currently redirects to Home. Enable only as part of an explicitly approved public-page release with correct static routes and metadata.

Insights: listing, article summaries, approved editorial content, contributor CTA. Production currently redirects legacy /blog routes and does not expose /insights. Separate public publication from staging-only contributor submission/review and published-Insights RPC; use approved static articles unless production RPC compatibility and editorial approval are verified.

Cross-cutting: reconcile Header, Footer, public PageHero, navigation focus and anchors, public SEO/canonical/shell generation, CMS preview parity and assets. Verify every new public link resolves. Treat shared components as shared dependencies, not safe wholesale copies.

## Protect production

Preserve current production enquiryTransport, contact payload and Supabase routing, EventRegistrationForm, existing partner and owner portals, commercial intelligence, OFF AIR attendance/reporting, authentication, production CMS publishing settings, and backend configuration. Adapt UI to these contracts, not the reverse. No rehearsal-only services, migrations, Supabase functions, planner intake, guest-directory or MPTS recruitment code, taxonomy/CRM work, security dependency changes, or staging-specific hosting settings in this design release. Security changes may be promoted under their separate reviewed release. Preserve existing public URLs or explicitly map redirects.

Do not copy staging App.tsx or Apache configuration wholesale: their public and private routing decisions differ. Do not replace production ContactForm/contact/enquiryTransport with staging equivalents; staging transport explicitly targets a rehearsal endpoint and production has newer routing.

## Acceptance for the selective candidate

1. Reconcile only the above public paths against main; review actual main-to-candidate diff including assets and imports. Confirm no Event Hub/backend/production config regressions and no new schema prerequisites. Record route publication decisions for Team and Insights.
2. Build and validate production-target payload on this isolated release branch, without SFTP/deployment. Run targeted public route, hero, testimonial, enquiry and delivery tests; retain existing production behavior. Check no staging noindex/host/backend leaks and validate public SEO shells and links.
3. Test the exact candidate with controlled browser checks; previous staging acceptance does not certify the reconciled production artifact. Verify form payload routing and existing partner/owner routes without creating live records. Confirm real production enquiry delivery separately using an authorised controlled test.
4. Present diff, candidate SHA, build/test evidence, retained production artifact and rollback procedure for owner approval. No push or merge to main before explicit approval (main triggers production SFTP automatically).
5. After approval and release, verify public pages, forms, CMS and existing Event Hub entry points. Roll back using retained production payload/source if required; do not assume a source ref alone restores live data or hosting state.

## Outstanding decision

The staging review covered six pages, including Team and Insights. Their live publication is currently disabled in production. Confirm their inclusion in the first public release, or defer both and keep their navigation/links hidden until publication. This is a release-scope choice, not a request to reopen approved design. No application changes have been made on this preparation branch yet.
