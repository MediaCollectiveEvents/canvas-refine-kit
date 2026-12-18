import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { CookieSettingsButton } from "@/components/shared/CookieConsent";
import { analyticsConsentPolicy } from "@/lib/analyticsConsentPolicy";
import { privacySeo } from "@/lib/pageSeo";
import { usesSupabaseEventEnquiries } from "@/lib/enquiryTransport";
import ClosingCTA from "@/components/shared/ClosingCTA";
import { Button } from "@/components/ui/button";
import { motion, useReducedMotion } from "framer-motion";
import Seo from "@/components/shared/Seo";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

const preferenceDays = analyticsConsentPolicy.maxAgeMs === null ? null : analyticsConsentPolicy.maxAgeMs / 86_400_000;

const controllerName = "Modula Media Ltd";
const controllerAddress = "10 Heathfield Terrace, Chiswick, London, UK, W4 4JE";
const privacyEmail = "chris@mediacollective.events";

function PrivacyEmailLink() {
  return (
    <a
      href={`mailto:${privacyEmail}`}
      className="text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      {privacyEmail}
    </a>
  );
}

const PrivacyPolicy = () => {
  const reducedMotion = useReducedMotion();
  const { hash, key } = useLocation();
  const cookiesSection = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hash !== "#cookies") return;
    cookiesSection.current?.scrollIntoView({ block: "start" });
    cookiesSection.current?.focus({ preventScroll: true });
  }, [hash, key]);
  return (
    <div className="min-h-screen bg-background">
      <Seo {...privacySeo()} />
      <Header />

      {/* Hero Section */}
      <main id="main-content" tabIndex={-1} className="site-header-clearance">
      <section className="site-section border-b border-white/10">
        <div className="site-container">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.8 }}
            className="text-left"
          >
            <h1 className="site-page-h1 font-display font-light text-[28px] leading-tight md:text-4xl text-foreground mb-6">
              Privacy Policy
            </h1>
            <p className="text-muted-foreground font-display text-sm uppercase tracking-widest">
              Last Updated: 18 December 2026
            </p>
          </motion.div>
        </div>
      </section>

      {/* Content */}
      <section className="site-section">
        <div className="site-container">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.6, delay: reducedMotion ? 0 : 0.2 }}
            className="prose prose-lg max-w-[65ch]"
          >
            {/* Introduction */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                1. Introduction
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                This Privacy Policy explains how {controllerName} ("we", "our" or "us") handles personal data when you use The Media Collective website, register for our events, or interact with our services.
              </p>
              <p className="text-muted-foreground font-body leading-[1.7]">
                This notice explains your choices and rights under data protection law. You choose separately whether to allow analytics and whether to sign up for event updates.
              </p>
            </div>

            {/* Data Controller */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                2. Data Controller
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                {controllerName} is the data controller responsible for the personal data covered by this notice. If you have any questions about this Privacy Policy or our data practices, please contact us at:
              </p>
              <div className="bg-muted/50 p-6 rounded-lg">
                <p className="text-foreground font-body">
                  <strong>Email:</strong> <PrivacyEmailLink /><br />
                  <strong>Address:</strong> {controllerName}, {controllerAddress}
                </p>
              </div>
            </div>

            {/* Information We Collect */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                3. Information We Collect
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                We collect the following categories of personal data:
              </p>
              
              <h3 className="font-display text-lg uppercase tracking-wide text-foreground mb-3 mt-6">
                3.1 Information You Provide Directly
              </h3>
              <ul className="list-disc pl-6 text-muted-foreground font-body space-y-2 mb-4">
                <li><strong>Identity Data:</strong> Full name, job title, company name</li>
                <li><strong>Contact Data:</strong> Email address, phone number, business address</li>
                <li><strong>Event Preferences:</strong> Events you wish to attend, sponsorship interests, speaking opportunities</li>
                <li><strong>Communications:</strong> Correspondence with us, feedback, and survey responses</li>
              </ul>

              <h3 className="font-display text-lg uppercase tracking-wide text-foreground mb-3 mt-6">
                3.2 Information Collected Automatically
              </h3>
              <ul className="list-disc pl-6 text-muted-foreground font-body space-y-2">
                <li><strong>Technical Data:</strong> IP address, browser type, device information, operating system</li>
                <li><strong>Cookie Data:</strong> Information collected through cookies and similar technologies (see the <a href="#cookies" className="text-primary underline underline-offset-4">Cookies section</a> below)</li>
              </ul>
            </div>

            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                4. Why We Use Your Data
              </h2>
              <div className="overflow-x-auto rounded-lg border border-border text-muted-foreground font-body">
                <table className="w-full border-collapse text-left text-sm">
                  <caption className="sr-only">Purposes and lawful bases for using personal data</caption>
                  <thead>
                    <tr className="border-b border-border text-foreground">
                      <th scope="col" className="p-3">What we do</th>
                      <th scope="col" className="p-3">Lawful basis</th>
                    </tr>
                  </thead>
                  <tbody className="[&_td]:p-3 [&_th]:p-3 [&_tr]:border-b [&_tr]:border-border [&_tr]:align-top">
                    <tr><th scope="row">Respond to general enquiries</th><td>Legitimate interests in answering messages and managing correspondence.</td></tr>
                    <tr><th scope="row">Review an invitation request or a partnership enquiry</th><td>Legitimate interests in assessing the request, responding to you and following up about that request.</td></tr>
                    <tr><th scope="row">Manage a confirmed registration or provide an agreed service</th><td>Contract, where the information is needed to fulfil an agreement with you.</td></tr>
                    <tr><th scope="row">Verify attendance, administer attendee-only content and evaluate event feedback</th><td>Legitimate interests in managing secure access, improving events and understanding audience preferences, subject to our assessment of necessity and your rights.</td></tr>
                    <tr><th scope="row">Send event-update emails</th><td>Consent you give when you sign up. You can unsubscribe at any time.</td></tr>
                    <tr><th scope="row">Measure website use and performance</th><td>Consent you give in Cookie settings.</td></tr>
                    <tr><th scope="row">Protect website forms against spam and abuse</th><td>Legitimate interests in protecting the website and its users.</td></tr>
                    <tr><th scope="row">Meet legal requirements</th><td>Legal obligation, where a law requires us to keep or disclose information.</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                5. What You Choose to Share
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7]">
                You can browse the site without submitting a form. We need the required details on a form to respond to the enquiry, review the request or set up the subscription you choose. Sections 6 and 7 explain what we collect through each form and how long we generally keep it.
              </p>
            </div>

            {/* Data Sharing */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                6. Data Sharing and Third Parties
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                We do not sell your personal data. We may share your data with:
              </p>
              <ul className="list-disc pl-6 text-muted-foreground font-body space-y-2 mb-4">
                <li><strong>Event Venues:</strong> To facilitate event logistics and attendance management</li>
                <li><strong>Service Providers:</strong> Trusted third parties who assist with email delivery and website hosting (under strict data processing agreements)</li>
                <li><strong>Event Sponsors:</strong> Only with your explicit consent and for networking purposes</li>
                <li><strong>Legal Authorities:</strong> When required by law or to protect our legal rights</li>
              </ul>
              <p className="text-muted-foreground font-body leading-[1.7]">
                All third-party processors are required to implement appropriate security measures and process data only on our instructions.
              </p>
              <p className="mt-4 text-muted-foreground font-body leading-[1.7]">
                {usesSupabaseEventEnquiries
                  ? "On this staging site, we use Supabase to receive and store website enquiries and invitation requests. We use Resend to send test acknowledgements to a designated test address."
                  : "We use Google Apps Script and Google Sheets to receive and store website enquiries and invitation requests."}
                {" "}We use Google reCAPTCHA to help prevent automated submissions.
              </p>
              <p className="mt-4 text-muted-foreground font-body leading-[1.7]">
                {usesSupabaseEventEnquiries
                  ? "Event-update subscriptions are unavailable on this staging site until a separate HubSpot test account is configured."
                  : "When you sign up for event updates, we use HubSpot to manage the email subscription and your unsubscribe preferences. We keep a record of the email address, the date and time of your signup, and the consent wording you agreed to."}
                {" "}Requesting an event invitation does not subscribe you to event updates.
              </p>
              <h3 className="font-display text-lg text-foreground mb-3 mt-6" id="website-form-data">Website form data</h3>
              <div className="overflow-x-auto rounded-lg border border-border text-muted-foreground font-body">
                <table className="w-full border-collapse text-left text-sm">
                  <caption className="sr-only">Data collected through public website forms, service providers and retention</caption>
                  <thead>
                    <tr className="border-b border-border text-foreground">
                      <th scope="col" className="p-3">Form</th>
                      <th scope="col" className="p-3">What you provide</th>
                      <th scope="col" className="p-3">How we use it and who receives it</th>
                      <th scope="col" className="p-3">How long we keep it</th>
                    </tr>
                  </thead>
                  <tbody className="[&_td]:p-3 [&_th]:p-3 [&_tr]:border-b [&_tr]:border-border [&_tr]:align-top">
                    <tr>
                      <th scope="row">Contact enquiry</th>
                      <td>Name, email address and message.</td>
                      <td>We record the enquiry in {usesSupabaseEventEnquiries ? "Supabase" : "Google Sheets via Google Apps Script"} so we can respond and follow up.</td>
                      <td>Generally up to 12 months after the enquiry closes.</td>
                    </tr>
                    <tr>
                      <th scope="row">Partnership and other event enquiries</th>
                      <td>Name, email address, company, event or series of interest, and how you want to take part.</td>
                      <td>We record the enquiry in {usesSupabaseEventEnquiries ? "Supabase" : "Google Sheets via Google Apps Script"} so we can review your interests and follow up.</td>
                      <td>Generally up to 12 months after the enquiry closes.</td>
                    </tr>
                    <tr>
                      <th scope="row">Event invitation request</th>
                      <td>Name, email address, company, event of interest and attendance choice.</td>
                      <td>We record the request in {usesSupabaseEventEnquiries ? "Supabase" : "Google Sheets via Google Apps Script"} to review it and contact you about the outcome.</td>
                      <td>Generally up to 12 months after the event or final decision, whichever is later.</td>
                    </tr>
                    <tr>
                      <th scope="row">Event-update subscription</th>
                      {usesSupabaseEventEnquiries ? (
                        <td colSpan={3}>Subscriptions are unavailable on this staging site.</td>
                      ) : (
                        <>
                          <td>Name, email address, company, event and notification choices, and signup consent. We also record the time and the consent wording you agreed to.</td>
                          <td>We record the request and consent evidence in Google Sheets via Google Apps Script. We send your email address and consent details to HubSpot to manage event updates and unsubscribe preferences.</td>
                          <td>We review subscriptions after 12 months without meaningful engagement. We keep consent evidence while we rely on it and review what we need to retain after you unsubscribe.</td>
                        </>
                      )}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mb-12" id="event-questionnaires">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">Event questionnaires and attendee-only content</h2>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">For OFF AIR, we use your verified email and our reviewed registration and attendance records to confirm that you attended. We collect your name, questionnaire answers, privacy acknowledgement, optional marketing choice and submission date. We use these to administer access to the recordings and transcripts, evaluate our events and plan future programmes. We use Supabase for authentication and secure storage and our configured email service to deliver personal access links. Pending questionnaire answers expire after 24 hours if you do not confirm your email by opening the link; expired drafts are removed by scheduled cleanup.</p>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">Individual answers are restricted to authorised staff and the service providers needed to operate the service. Event partners do not have access to identifiable questionnaire results. We may share genuinely anonymised aggregate findings, after assessing the risk of identifying individuals. Please do not include sensitive personal details about yourself or others in free-text responses.</p>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">Completion of the questionnaire is required to access these recordings; you can choose not to submit it and forgo access. Agreeing to marketing emails is optional and does not affect access. An unticked marketing box does not alter existing email preferences. Contact us if you cannot verify your email, believe your attendance record is incorrect, or want to discuss an objection to this processing.</p>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">We retain identifiable answers for up to 12 months after submission, unless longer retention is required by law. A separate, minimal completion record (verified email, account identifier, completion date and privacy notice version) is kept while it is needed to provide access, and removed when that purpose ends. Anonymous statistical findings may be kept for longer. We retain only the minimum evidence of any marketing consent we actually rely on, separately from feedback, and honour withdrawals. Access-link request rate-limit records are retained for up to 24 hours; other service security logs follow their applicable retention rules.</p>
              <p className="text-muted-foreground font-body leading-[1.7]">You have the right to object to processing based on legitimate interests. To exercise your rights, correct your attendance record or withdraw a marketing choice, contact <PrivacyEmailLink />. See sections 8 and 9 for rights and international transfers.</p>
            </div>
            {/* Data Retention */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                7. Data Retention
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                We keep personal data for as long as we need it for the purposes described in this notice. We may keep relevant records for longer where needed for an ongoing relationship, a legal obligation or a dispute.
              </p>
              <ul className="list-disc pl-6 text-muted-foreground font-body space-y-2">
                <li><strong>Enquiries:</strong> We generally keep them for up to 12 months after they close.</li>
                <li><strong>Event and invitation requests:</strong> We generally keep them for up to 12 months after the event or final decision, whichever is later.</li>
                <li><strong>Event updates:</strong> We review subscriptions after 12 months without meaningful engagement, such as a reply, link click or event registration. We keep evidence of consent while we rely on it to send you updates. After you unsubscribe, we review what evidence we still need to keep and retain the minimum information needed to respect your choice.</li>
                <li><strong>Analytics:</strong> See the <a href="#cookies" className="text-primary underline underline-offset-4">Cookies section</a> for the reporting and retention periods.</li>
              </ul>
            </div>

            {/* Your Rights */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                8. Your Rights Under GDPR
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                Under GDPR, you have the following rights regarding your personal data:
              </p>
              <ul className="list-disc pl-6 text-muted-foreground font-body space-y-3">
                <li>
                  <strong>Right of Access (Article 15):</strong> Request a copy of the personal data we hold about you
                </li>
                <li>
                  <strong>Right to Rectification (Article 16):</strong> Request correction of inaccurate or incomplete data
                </li>
                <li>
                  <strong>Right to Erasure (Article 17):</strong> Request deletion of your personal data ("right to be forgotten")
                </li>
                <li>
                  <strong>Right to Restriction (Article 18):</strong> Request limitation of processing in certain circumstances
                </li>
                <li>
                  <strong>Right to Data Portability (Article 20):</strong> Receive your data in a structured, machine-readable format
                </li>
                <li>
                  <strong>Right to Object (Article 21):</strong> Object to processing based on legitimate interests or for direct marketing
                </li>
                <li>
                  <strong>Right to Withdraw Consent:</strong> Withdraw consent at any time without affecting the lawfulness of prior processing. For event updates, use the unsubscribe link in any update email or contact us at <PrivacyEmailLink />.
                </li>
              </ul>
              <p className="text-muted-foreground font-body leading-[1.7] mt-4">
                To exercise any of these rights, please contact us at <PrivacyEmailLink />. We respond without undue delay and normally within one calendar month. If the law allows more time, we will tell you within that month and explain why.
              </p>
            </div>

            {/* International Transfers */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                9. International Data Transfers
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7]">
                Providers that help us run the site, including Google, Cloudflare, Supabase, HubSpot and Resend where used, may process personal data outside the UK. Where UK law requires a safeguard for a transfer, the applicable safeguard depends on the provider and where it processes the data. Email us at <PrivacyEmailLink /> for details about a specific transfer or to request a copy of the relevant safeguards.
              </p>
            </div>

            {/* Security */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                10. Data Security
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7]">
                Information you send through our website forms is transmitted over HTTPS.
              </p>
            </div>

            {/* Cookies */}
            <div id="cookies" ref={cookiesSection} tabIndex={-1} className="mb-12 scroll-mt-44">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                11. Cookies
              </h2>
              <CookieSettingsButton className="my-3 min-h-11 rounded-full border border-primary px-5 font-medium text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary" />
              <h3 className="mb-3 mt-6 font-display text-lg text-foreground">Cookies and browser storage</h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <caption className="sr-only">Website cookies, storage and retention</caption>
                  <thead>
                    <tr className="border-b border-border text-foreground">
                      <th scope="col" className="p-3">Service or item</th>
                      <th scope="col" className="p-3">Purpose</th>
                      <th scope="col" className="p-3">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="[&_td]:p-3 [&_th]:p-3 [&_tr]:border-b [&_tr]:border-border">
                    <tr>
                      <th scope="row">Analytics preference <code className="break-all">tmc.analytics-consent.v{analyticsConsentPolicy.version}</code></th>
                      <td>First-party local storage remembers whether you accept or reject analytics.</td>
                      <td>{preferenceDays === null
                        ? "The site keeps your choice until you change it or clear site data."
                        : `The site honours your choice for ${preferenceDays} days. You can change it or clear browser storage sooner.`}</td>
                    </tr>
                    <tr>
                      <th scope="row">Google Analytics <code>_ga</code> and <code>_ga_…</code></th>
                      <td>First-party cookies distinguish browsers and preserve analytics session state after you accept.</td>
                      <td>Google documents a default lifetime of two years. Browser limits and clearing site data can shorten it.</td>
                    </tr>
                    <tr>
                      <th scope="row">Cloudflare Web Analytics</th>
                      <td>Measures page views and performance after you accept. Cloudflare documents that the beacon uses no cookies or browser storage.</td>
                      <td>No browser storage duration.</td>
                    </tr>
                    <tr>
                      <th scope="row">Google reCAPTCHA <code>_GRECAPTCHA</code></th>
                      <td>Google uses this cookie for automated submission checks when reCAPTCHA runs. Form verification operates independently of your analytics choice.</td>
                      <td>Google controls the expiry. We have not verified a fixed lifetime for this site.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <h3 className="font-display text-lg text-foreground mb-3 mt-6">Your analytics choice</h3>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                Google Analytics and Cloudflare Web Analytics help us understand how people use the site. Both services stay off until you accept analytics. Advertising consent stays off. We serve the site’s fonts directly from this website.
              </p>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                Use Cookie settings to change your choice. If you withdraw permission, select Reject and reload. Finish any open form first because reloading clears unsent entries. Withdrawing permission stops future analytics and clears the Google Analytics cookies this site can remove. It leaves previously collected data subject to the retention periods below.
              </p>
              <h3 className="font-display text-lg text-foreground mb-3 mt-6">How long analytics data is kept</h3>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                Google Analytics is set to keep detailed user and event data for two months. New activity does not restart that period. Standard summary reports are governed separately.
              </p>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                Cloudflare says it keeps detailed Web Analytics data for seven days before combining it into summaries. Its reports cover the previous six months. Cloudflare does not publish a final deletion date for the summaries in its Web Analytics FAQ.
              </p>
              <h3 className="font-display text-lg text-foreground mb-3 mt-6">Form verification</h3>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                We use Google reCAPTCHA to check for automated submissions. It loads when you open the contact form or reach the verification step on an event form. Form verification operates separately from your analytics choice. Google may receive information about your browser and connection when the check runs.
              </p>
            </div>

            {/* Children */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                12. Children's Privacy
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7]">
                Our services are not directed at individuals under 18 years of age. We do not knowingly collect personal data from children. If we become aware that we have collected data from a child, we will take steps to delete it promptly.
              </p>
            </div>

            {/* Changes */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                13. Changes to This Policy
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7]">
                We may update this Privacy Policy from time to time. We will notify you of significant changes by posting the updated policy on our website and updating the "Last Updated" date. We encourage you to review this policy periodically.
              </p>
            </div>

            {/* Complaints */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                14. Complaints
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                If you have concerns about how we handle your personal data, you can contact us at <PrivacyEmailLink />.
              </p>
              <p className="text-muted-foreground font-body leading-[1.7]">
                You also have the right to lodge a complaint with a supervisory authority. In the UK, this is the Information Commissioner's Office (ICO): <a href="https://ico.org.uk" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">ico.org.uk</a>
              </p>
            </div>

          </motion.div>
        </div>
      </section>

      <ClosingCTA heading="Contact Us"
        support={<><p>For any questions or concerns about this Privacy Policy or your personal data, please contact:</p><p><strong>{controllerName}</strong><br />{controllerAddress}</p></>}
        action={<Button variant="brand" size="lg" asChild><a href={`mailto:${privacyEmail}`}>Email: {privacyEmail}</a></Button>} />
      </main>
      <Footer />
    </div>
  );
};

export default PrivacyPolicy;
