# Privacy review and provider transfers

Reviewed on 30 November 2026 against the website forms, analytics controls and public provider terms. The production contact form stores messages in Google Sheets via Apps Script. Supabase receives configured production invitation and partnership requests. Resend provides partnership acknowledgements. The staging project has its own enquiry intake and test acknowledgements. HubSpot testing and deletion-time verification are paused.

## Proposed wording and decisions before production

The staged policy maps general enquiries and fraud prevention to legitimate interests, requested invitation and partnership processing to the permission currently asked for on the forms, confirmed registration and agreed services to contract where required for that agreement, optional event updates and analytics to consent, and statutory obligations to legal obligation.

Confirm these bases with the controller. Record a legitimate-interests assessment for general correspondence and form protection. Review whether the compulsory invitation and partnership tick box provides a suitable basis. If an assessment supports another basis, align the form wording and policy in the same release. Confirm the rules for reCAPTCHA storage separately from the lawful basis for processing data. The current placement and verification controls continue to apply.

## Public provider evidence and account checks

| Provider and use | Published evidence | Account evidence still needed |
| --- | --- | --- |
| Google Analytics | [UK Google Analytics terms](https://marketingplatform.google.com/about/analytics/terms/gb/) and [Google Ads data processing terms](https://business.safety.google/adsprocessorterms/). | Confirm the contracting entity, accepted terms, applicable UK transfer mechanism and relevant product settings. |
| Google Apps Script, Sheets and reCAPTCHA | [Google Workspace data processing terms](https://workspace.google.com/terms/dpa_terms.html), [Google transfer frameworks](https://policies.google.com/privacy/frameworks?hl=en-GB) and [reCAPTCHA terms](https://developers.google.com/recaptcha/terms). | Confirm whether the account that owns Apps Script and Sheets is covered by Workspace terms. Establish which terms and roles apply to reCAPTCHA separately. |
| Cloudflare Web Analytics | [Cloudflare customer DPA](https://www.cloudflare.com/cloudflare-customer-dpa/). | Confirm applicability to the Web Analytics account and identify the mechanism and location for the relevant data flows. |
| Supabase enquiry storage | [Supabase DPA](https://supabase.com/legal/customer-resources/data-processing-addendum) includes a UK Addendum. | Confirm the production region, applicable agreement and onward transfers, including subprocessors. |
| HubSpot event updates | [HubSpot DPA](https://legal.hubspot.com/dpa) describes UK transfer provisions. | Confirm the portal’s region, applicable agreement and routing when the paused HubSpot work resumes. |
| Resend acknowledgement email | [Resend DPA](https://resend.com/legal/dpa) describes UK transfer provisions. | Confirm the agreement for the production sending account and which safeguard covers message processing. |
| IONOS hosting | [IONOS DPA setup](https://www.ionos.co.uk/help/index.php?id=3212). | Confirm the active hosting contract, DPA and locations for the site and hosting logs. |

For each restricted transfer, record the importer, service, destination, categories of data and applicable safeguard. Check any required UK data protection test against the [ICO’s transfer guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/). Public provider terms establish the published options. The controller’s agreements and account configuration establish which option applies. Add the confirmed mechanisms to section 9 before treating the transfer review as complete.

## Fonts

Montserrat, Source Sans 3 and Satisfy are served from `public/fonts` for both the website and CMS preview. The upstream font files, supported subsets and existing weight ranges are retained. The same directory includes the SIL Open Font License texts for Montserrat and Source Sans 3 and the Apache licence for Satisfy.
