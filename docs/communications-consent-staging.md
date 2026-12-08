# Communications consent on staging

The rehearsal Supabase project holds the append-only consent history. A checked form box records a request for the email shown on that form. Public requests are held as `pending_identity` and excluded from effective account preferences and any delivery. Confirm email ownership before introducing a flow that promotes those requests. Account choices apply to the account’s current verified email. A previously recorded withdrawal remains effective against later public requests. An authenticated user can provide fresh consent by explicitly choosing a purpose.

Invitations, enquiries, partner account setup and kiosk registration continue using their existing service workflows. A failed preference write can be retried separately through account preferences or support. Guests and registrations handled by Eventbrite require their own affirmative consent interface. Do not carry a booker’s choices to guest rows. Existing consent history and provider opt-outs require separate reconciliation before sending.

## Provider synchronisation

The new flows use Supabase only. HubSpot contact classification, contact imports, enrichment and general enquiries have no subscription side effects. The legacy staging HubSpot form remains available to existing deployed clients under its separate provider guard and wording. Retire or disable it after the new staging flows pass acceptance checks. Use a separate HubSpot test account for provider testing.

Before activating an adapter, confirm the HubSpot account’s supported Communication Preferences API operations, required permissions, subscription definitions and mapping for each purpose. Key synchronisation by normalised email, channel and purpose. Treat global and purpose-specific opt-outs plus any other provider suppression as sending vetoes. Never convert public pending evidence into a provider subscribe operation. An address change produces a separate identity for delivery and does not inherit permission.

Use a delivery queue keyed by consent event and provider subscription ID. Before retrying, check the latest local decision and re-read the provider state. Prioritise withdrawals, invalidate superseded grants and reconcile uncertain responses by reading the provider before another write. Record delivery outcome separately from the evidence. Use bounded backoff for transient failures and alert on permanent failures or prolonged withdrawal drift. Any sender must exclude local withdrawals, unknown consent states and HubSpot suppressions even while the queue is backlogged. Until this is implemented and verified, keep these new records out of marketing delivery.

## Privacy Policy amendments for approval

- Identify the three email purposes, their consent basis, and the distinction from service and event administration.
- Describe Supabase consent history, email-identity checks and any later transfer of preferences to HubSpot. Confirm provider terms, account-specific transfer safeguards and access controls.
- Explain account controls, unsubscribe links and the support route for people without accounts. Explain that withdrawals stop future marketing and that a minimal suppression record may need to be retained.
- Approve specific retention for pending identity requests, active consent evidence, withdrawals and synchronisation logs. Agree an expiry and erasure procedure before release.
- Explain that The Media Collective sends the emails and that consent gives no sponsor or third party permission to market directly.

## Deployment order

Apply the migration to rehearsal project `ioynilkvrfujnmudaped` and deploy the updated `website-enquiry` and `walk-in-registration` functions there. Use an isolated kiosk window and the staging CAPTCHA configuration for synthetic registration tests. Then deploy the staging website and verify enquiry receipts, newsletter opt-in and skip, partner activation, account preferences and the kiosk. Keep provider transmission disabled for the new flow.
