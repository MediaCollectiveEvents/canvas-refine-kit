# Privacy review and provider transfers

Reviewed on 30 November 2026 and updated after the production form migrations on 1 December. Supabase receives new Contact us, About, invitation and partnership submissions. Historical spreadsheet entries remain in Google Sheets. Resend provides partnership acknowledgements. The staging project has its own enquiry intake and test acknowledgements. HubSpot testing and deletion-time verification are paused.

## Lawful-basis decision and assessment

| Activity | Proposed basis and scope | Evidence and limits |
| --- | --- | --- |
| General enquiries, invitation requests and partnership enquiries | Legitimate interests in receiving, reviewing and responding to requests people choose to send. | The review concerns a reply, event suitability or partnership follow-up for that request. It excludes subscription marketing and sharing with sponsors for their own purposes. |
| Confirmed registrations and agreed services | Contract where the data is necessary to perform an agreement with the individual or take requested steps before entering into that agreement. | Confirm the applicable registration or service terms. Review other purposes separately. |
| Optional event updates and optional analytics | Consent through their existing separate choices. | Keep subscription and analytics decisions independent from submitting an enquiry. HubSpot testing remains paused. |
| Form security | Legitimate interests in protecting the site and visitors from spam and abuse, subject to the security assessment below. | Separately determine whether reCAPTCHA’s browser storage can rely on an applicable PECR exception and whether a less intrusive alternative is suitable. |
| Legal requirements | Legal obligation for the specific processing required by applicable law. | Identify the relevant legal obligation when relying on this basis. |

### Legitimate-interests assessment draft

- **Purpose.** Receive and route correspondence, review event invitation and partnership requests, respond to the sender, and protect the public submission endpoints from abuse.
- **Necessity.** Email and a name allow a reply. The contact message or event and engagement selection gives the team context to make a decision. Confirm whether a company name must be mandatory for every invitation. Check whether server rate limiting or a less intrusive service could provide adequate protection for public forms before deciding how to handle reCAPTCHA storage.
- **Balance.** Someone submitting a form can reasonably expect their information to be used to handle that request. The approved scope should limit access to staff who need it, avoid reusing the details for marketing without a separate choice, explain the right to object, and allow follow-up without requesting additional information unnecessarily. Open-text enquiries can contain unexpected sensitive details, so the notice should discourage submitting sensitive information where it is unnecessary. Document the effects of automated spam checks and provide a contact option if a person cannot complete verification.
- **Implementation.** The invitation and partnership forms currently require a consent tick box. The production functions validate the submitted consent indicator, and invitation storage records a consent timestamp. If the controller approves legitimate interests for future intake, revise the policy, form wording, server validation and record semantics together. Preserve existing consent records as historical evidence. Retain the separate affirmative choice for event-update subscriptions.
- **Decision record.** The site owner approved legitimate interests for handling invitation and partnership enquiries. Confirm the outstanding form-security and minimum-data questions below, then record the effective date of the coordinated release.

### Invitation and partnership release requirements

- Replace the mandatory consent statement for these two purposes with wording such as: “We use your details to review your request and contact you about it. Read our Privacy Policy.” Submission should capture the version of the privacy notice shown. Keep the existing affirmative email-update opt-in and its separate consent record.
- Add and deploy server support for a versioned notice before enabling the new form wording. Continue accepting existing clients during the rollout. Verify that the versioned invitation and partnership notice is sent only to the configured Supabase routes.
- Preserve historical invitation consent timestamps. Add a neutral receipt timestamp and notice-version evidence for requests collected under legitimate interests. Owner queue ordering, duplicate suppression, CAPTCHA verification and acknowledgement delivery should continue to work. Avoid recording new requests as consent simply because earlier clients required a checkbox.
- Test both submission paths, rejects and retries using synthetic requests in rehearsal. Verify that an invitation or partnership enquiry creates no event-update subscription. Move the policy wording, forms and service contract to production together after the relevant transfer checks are complete. The draft public table reflects the approved basis for the future release. The live forms still use the earlier consent wording.

## Rehearsal implementation

The staging form sends notice version `enquiry-privacy-v1` for invitations and partnership enquiries. The server accepts that version for enquiry intake and continues to accept the legacy consent payload during rollout. Event updates still require their own affirmative consent. Apply rehearsal migration `202611300058_staging_enquiry_privacy_notice.sql` before deploying the revised rehearsal Edge Function and staging site. The migration uses a neutral receipt time for owner ordering and preserves historical invitation consent timestamps.

The hosted rehearsal passed for one synthetic invitation and one synthetic partnership enquiry. Each record contained the notice version. The invitation contained no consent timestamp.

## Production release candidate

Apply production migration `202611300059_production_enquiry_privacy_notice.sql` before deploying the production versions of `website-enquiry` and `partnership-enquiry`. Both handlers continue accepting existing clients. Verify the production destination and account-specific transfer evidence below before setting `PRODUCTION_ENQUIRY_PRIVACY_NOTICE=true` and deploying the website. The new wording only applies to the configured Supabase invitation and partnership routes. The Contact us and About routes already on production continue to work with the updated handler. The legacy Apps Script URL stays in the bundle during this release. After release, verify each form with one approved synthetic record and confirm the notice version, owner inbox and existing acknowledgement behaviour.

## Public provider evidence and account checks

| Provider and use | Published evidence | Account evidence still needed |
| --- | --- | --- |
| Google Analytics | [UK Google Analytics terms](https://marketingplatform.google.com/about/analytics/terms/gb/) and [Google Ads data processing terms](https://business.safety.google/adsprocessorterms/). | Confirm the contracting entity, accepted terms, applicable UK transfer mechanism and relevant product settings. |
| Google Apps Script, Sheets and reCAPTCHA | [Google Workspace data processing terms](https://workspace.google.com/terms/dpa_terms.html), [Google transfer frameworks](https://policies.google.com/privacy/frameworks?hl=en-GB) and [Google Cloud Fraud Defense data processing FAQ](https://docs.cloud.google.com/recaptcha/docs/faq#data-processing). | The production EventsRegistrations spreadsheet is owned by a personal Gmail address in Drive metadata. On 1 December 2026, Manage deployments matched the live About form URL and showed that the web app executes as the same personal Google account. Current public form routes use Supabase. Workspace or separately agreed processing terms for historical Sheets data remain unverified. Google says Fraud Defense customer data is processed under the Google Cloud terms and Cloud Data Processing Addendum from 2 April 2026. The deployed public key matches the v2 Invisible key in the MediaCollective Google Cloud Fraud Defense project. The project linkage is verified. The site owner confirmed that the project has no linked billing account. Google allows this under its free Essentials tier, so billing cannot identify the contracting customer for this project. The site owner identified Modula Media as the contracting customer for this project. This is owner-confirmed and has not been independently checked against Google’s agreement records. Document the cookie assessment separately. [Google Cloud Fraud Defense billing documentation](https://docs.cloud.google.com/recaptcha/docs/billing-information) |
| Cloudflare Web Analytics | [Cloudflare customer DPA](https://www.cloudflare.com/cloudflare-customer-dpa/). | Confirm applicability to the Web Analytics account and identify the mechanism and location for the relevant data flows. |
| Supabase enquiry storage | [Supabase DPA](https://supabase.com/legal/customer-resources/data-processing-addendum) includes a UK Addendum. | The production project dashboard shows Central EU (Frankfurt). The organisation dashboard confirms DPA coverage on the Free plan. See the Supabase findings below for the contracting entity, published safeguards and remaining project checks. |
| HubSpot event updates | [HubSpot DPA](https://legal.hubspot.com/dpa) describes UK transfer provisions. | Confirm the portal’s region, applicable agreement and routing when the paused HubSpot work resumes. |
| Resend acknowledgement email | [Resend DPA](https://resend.com/legal/dpa) describes UK transfer provisions. | The mediacollective team dashboard shows mediacollective.events verified for sending from Ireland. The DPA applies automatically under standard account terms and includes the UK Addendum. See the Resend findings below. |
| IONOS hosting | [IONOS DPA setup](https://www.ionos.co.uk/help/index.php?id=3212). | An IONOS contract confirmation is available in the account email. The linked hosting DPA and locations remain unverified because the account dashboard required sign-in. |

For each restricted transfer, record the importer, service, destination, categories of data and applicable safeguard. Check any required UK data protection test against the [ICO’s transfer guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/). Public provider terms establish the published options. The controller’s agreements and account configuration establish which option applies. Add the confirmed mechanisms to section 9 before treating the transfer review as complete.

## Supabase production findings

- The [organisation’s Legal Documents page](https://supabase.com/dashboard/org/oumnqzgyfhvcuhkhelur/documents) confirms that the [DPA](https://supabase.com/legal/customer-resources/data-processing-addendum) is incorporated into the Terms of Service. The [standard terms](https://supabase.com/terms) identify Supabase Pte. Ltd. (Singapore) as the contracting entity for direct accounts unless an order specifies otherwise. Schedule 2 incorporates the EU Standard Contractual Clauses and the UK Addendum for applicable UK transfers.
- The production database is in AWS Frankfurt. Supabase states that platform logs are ingested and stored in EU data centres and that other telemetry processing may occur outside the selected project region. Support staff may access relevant project information globally when troubleshooting or responding to security incidents. Supabase identifies its US affiliate as a provider of support and operational services. [Data Residency and Transfers FAQ](https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq)
- The [October 2026 subprocessor list](https://supabase.com/legal/subprocessor-list/October-12-2026.pdf) identifies AWS for hosting, Supabase Inc. for US support, and US providers for monitoring and tracing. The list describes service-wide relationships. The [public Transfer Impact Assessment](https://supabase.com/downloads/docs/Supabase%2BTIA%2B250314.pdf) covers US and Singapore transfers but predates that list. Use the [Trust Center](https://trust.supabase.io/) to check for a newer assessment.
- On 30 November 2026, the [production Log Drains page](https://supabase.com/dashboard/project/qtmbioguefmtwtngbava/settings/log-drains) showed the Free-plan upgrade screen and no configured destinations. Review of the production source and release candidate found no explicit invitation logging. Partnership logs use fixed acknowledgement failure messages and, where available, an HTTP status code. Neither handler explicitly logs submitted names, email addresses, companies or form bodies. This was a source and settings review. Supabase platform logs can still contain request metadata such as IP addresses and database errors. [Supabase log field reference](https://supabase.com/docs/guides/observability/log-field-reference)

## Live enquiry routing

On 1 December 2026 the deployed website bundle and production form callers were checked together. Contact us, About submissions without Attend, invitation requests and event-update requests route to the production `website-enquiry` function. The Partners page uses the dedicated `partnership-enquiry` endpoint. About submissions that include Attend go to the invitation queue. The site owner confirmed the live form receipt checks. A failed request reports a delivery error.

The Apps Script URL is still present as a legacy route, but none of the current configured public form paths select it. The spreadsheet-bound project has an active `syncOffAirInvitationsToPortal` time-driven trigger. The execution history shows successful runs 15 minutes apart on 1 December 2026. Preserve the project and trigger while examining whether the public web-app deployment has any direct or older clients. Historical records and their applicable terms remain in scope. No Apps Script deployment or spreadsheet was changed during this review.

Paskell’s original feedback was not available in the connected mail searches, so this review cannot confirm closure of each original item.

## Resend acknowledgement email

- On 1 December 2026 the Resend dashboard showed the `mediacollective` team with `mediacollective.events` verified in Ireland (`eu-west-1`). The sending region controls email routing. Resend documents storage and international transfers separately. [Resend GDPR guidance](https://resend.com/security/gdpr)
- The production function sends the recipient email address and a fixed acknowledgement subject and body through Resend. The sender is set by production configuration. The Resend mediacollective team’s sent-email log showed a delivered production partnership acknowledgement and a distinct staging test acknowledgement. This matched the production sender to the verified team without sending a new email.
- The standard [Resend Data Processing Addendum](https://resend.com/legal/dpa) names Plus Five Five, Inc. and applies upon acceptance of the Terms of Service. It provides for UK transfers under the standard contractual clauses with the UK Addendum, where applicable.

## Contact form reCAPTCHA browser check

On 2 December 2026 the live homepage had no reCAPTCHA script or iframe in the observed page before opening Contact us. Opening the dialog loaded Google and gstatic reCAPTCHA scripts and Google verification frames before any form submission. This was an in-app browser resource check. Third-party cookie writes, blocking and expiry were not observed, and no test enquiry was submitted. The cookie assessment remains open.

## Fonts

Montserrat, Source Sans 3 and Satisfy are served from `public/fonts` for both the website and CMS preview. The upstream font files, supported subsets and existing weight ranges are retained. The same directory includes the SIL Open Font License texts for Montserrat and Source Sans 3 and the Apache licence for Satisfy.
