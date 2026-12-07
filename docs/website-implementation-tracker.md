# Website implementation tracker

Phase 1 reconciliation against the programme brief and local Waldo UX review. The two local PDFs with the Waldo review title each contain 21 pages. The separately named original tracker was unavailable in the attachments or local files checked. This is a working tracker for the items examined here.

Production source reference is `7ee0eba`. The staging baseline is `0f2ca34`. Browser receipt and provider delivery are separate acceptance checks.

| Original recommendation | Priority | Production status | Staging status | Evidence and acceptance criteria | Remaining action or dependency |
| --- | --- | --- | --- | --- | --- |
| Contact and invitation forms, keyboard and CAPTCHA recovery | Critical | Code implemented. Live submission unverified | Code implemented. Verification lifecycle reset on close or leaving the verification step | Waldo pp. 15–17. Both forms share `useEnquiryVerification.ts`. Controlled tests cover cancellation, timeout, retained entries, in-flight duplicates and truthful receipts. | Verify a real challenge with keyboard and pointer, then confirm accepted delivery and test mobile recovery. |
| Event invitation recipient and storage | Critical | Source routes through Apps Script | Code implemented. Supabase intake when staged endpoint is configured | Edge function validates CAPTCHA and hostname before RPC; invitation migration links OFF AIR requests to owner intake. | A real MPTS CAPTCHA submission stored exactly one request with status Requested. Verify the signed-in owner UI and acknowledgements. |
| Event updates, separate consent and unsubscribe | Critical | Staging-only changes pending production approval | Blocked for live testing. Controlled tests cover consent, deduplication and uncertain provider response. | Staging requires a separate HubSpot destination. The account switcher showed only the production portal, and the owner confirmed no separate test portal is available. | Configure a separate HubSpot portal, form and subscription type before testing opt-in, matching and unsubscribe with a controlled inbox. |
| General, partner, sponsor and speaking enquiries | High | Apps Script route in source. Delivery unverified | Code implemented and staging intake migration applied | Staging transport is pinned to the rehearsal endpoint. Database checks exercised duplicate suppression and access restrictions with a rollback. A real browser CAPTCHA submission created exactly one labelled general enquiry in staging. The Partners page exposes the commercial form in staging. The FAQ still sends speaking proposals through general contact. | The live form confirmed receipt and saved exactly one Sponsor fixture. The test found a historical edition label where future-series interest was selected. The staging form now uses the displayed series label. Recheck a final submitted record and verify the signed-in owner inbox and acknowledgement. |
| UK English acknowledgements and CRM follow-up | High | Outstanding verification | Functionally verified in staging | Resend reported delivery of all three acknowledgements to the approved test inbox. A contact retry produced one stored record and one delivered email. Automated tests cover provider failure after persistence. | CRM matching and owner follow-up remain separate. Event updates need a separate HubSpot test portal. |
| Privacy, cookies, fonts, Community and team, accessibility, media, Insights, taxonomy, SEO | Later phases | Reconciliation pending | Reconciliation pending | Earlier successful staging releases include Insights, taxonomy and the website image catalogue. These releases do not establish functional acceptance of the wider programme. | Reconcile row by row after Phase 1 and carry forward remaining acceptance criteria. |

## Consolidated staging review — 4 December 2026

| Status | Area | Evidence or remaining work |
| --- | --- | --- |
| Already complete | Archive, navigation, testimonials and Team | Staging keeps the past-event disclosure, distinct archived event status, carousel controls and existing Team and media partner profiles. |
| Complete on staging | Homepage and commercial journeys | Event and partnership actions, a featured Insight and the existing partnership form are visible from their entry points. |
| Complete on staging | Completed events and editorial links | Event detail pages surface linked articles. OFF AIR uses the supplied panorama alongside existing coverage. |
| Already complete | Enquiry implementation and staging isolation | Retain the existing rehearsal intake, verification components and acknowledgement flow. The prior tracker records accepted rehearsal submissions and delivery. |
| Dependent on other development | Onboarding, profile approvals, keywords and editorial submissions | Keep the existing staged directories, taxonomy, contributor form and review queue. Continue the account-linked workflow under its own brief. |
| Requires a decision | CRM automation and commercial claims | A separate HubSpot test destination is still outstanding. Package pricing, a speaking-proposal workflow, and any new public testimonial require commercial or publication approval. |
| Requires a decision | Privacy policy evidence and additional archives | Account-specific transfer terms, lawful basis and retention wording need confirmation. Further event photography and recaps need approved source material. |

This batch changes the shared public hero, Home, Partners, the next-event anchor and event details. It places the audience definition beneath the reported metrics and corrects the coverage typo. It uses the existing OFF AIR image, event and article records. Hosting and credentials stay within the staging release workflow.

### Follow-up staging polish

- Shared navigation normalises trailing slashes for active sections, including nested Event Hub pages. Main navigation is labelled on desktop and mobile.
- The event template links directly to available recaps from the completed-event header. Participant sections use consistent logo tiles, circular headshots when supplied and a compact timed panel layout.
- The partnership logo carousel has a visible pause and resume control alongside existing keyboard and reduced-motion handling.
- Contact and event enquiry dialogs use the current viewport height and contain scrolling on short screens. Existing verification and submission logic is reused.
- Further recaps and publication-ready testimonials depend on approved material. Onboarding, editorial workflow, Event Hub reporting and HubSpot changes remain in their separate workstreams.

## Waldo and Paskell low-effort workstream closeout

**Status: Complete.** This closes the agreed low-effort website improvements. The historical phase and review notes above remain the record of the work as it was assessed at the time.

| Category | Closeout record |
| --- | --- |
| Completed and tested | The consolidated batch restored homepage and partnership actions, surfaced featured Insights, moved the audience definition below its figures and added the OFF AIR recap and photo. TypeScript, 73 targeted tests, desktop and mobile journeys, keyboard access to the partnership form and staging search exclusion passed. The follow-up batch added the recap jump link, compact programme layout, consistent logo tiles and circular speaker portraits where supplied, visible carousel pause and resume, active navigation for nested Event Hub pages and short-screen enquiry scrolling. TypeScript, 34 targeted tests, the staging build and deployed desktop, mobile and keyboard checks passed. These batches did not submit live enquiries. Earlier rehearsal intake and acknowledgement evidence remains above. |
| Live on staging | Consolidated improvements deployed from `f808b6b` ([staging release](https://github.com/MediaCollectiveEvents/canvas-refine-kit/actions/runs/47362367245)). Follow-up polish deployed from `6ca475e` ([staging release](https://github.com/MediaCollectiveEvents/canvas-refine-kit/actions/runs/47881384255)). See the [homepage](https://staging.mediacollective.events/), [Partners](https://staging.mediacollective.events/partners) and [OFF AIR](https://staging.mediacollective.events/events/4). Existing navigation, archive, testimonials, Team profiles and enquiry verification were retained. |
| Outstanding content requirements | Additional archive photography and recaps need approved source material. The previously selected OFF AIR 2026 testimonials are approved for website use. Exact-source verification and the shared staging placement are recorded below. Future testimonial selections still require approval. Privacy copy still needs confirmation of account-specific transfer safeguards, lawful bases and retention wording. |
| Outstanding commercial decisions | Decide the offer and any public pricing before introducing sponsorship packages. Agree whether a dedicated speaking-proposal process is needed and how it should work. |
| Deferred functionality | Public sponsorship packages and pricing, a dedicated speaking-proposal workflow, and wider archive enhancements that require new content or substantial development. |
| Separate workstream dependencies | Onboarding and account-linked profiles, media partner profiles, keyword classification, article submission and editorial workflows, Event Hub reporting and HubSpot integration remain in their own workstreams. Live staging HubSpot verification still needs a separate test destination. |

This closeout updates the repository tracker only. It adds no new test or deployment results.

### OFF AIR 2026 testimonial approval

Publication approval is complete. The shared Home and Partners collection contains seven OFF AIR 2026 additions verified in the original feedback workbook: Tuncay Pervaz, Nic Kemp, Stephen Stewart, Dom Robinson, Barney MacDonald, Paskell Etesse and Ben Schofield. The original comments were retained, with surrounding whitespace trimmed and Barney’s “Exaclty” corrected to “Exactly”. Each new record names OFF AIR 2026 and references event ID 4. All existing testimonials were preserved. The public event page has no event-specific testimonial placement. Matthew Williams-Neale remains excluded pending source verification. The low-effort Waldo and Paskell workstream remains complete.
