import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { CookieSettingsButton } from "@/components/shared/CookieConsent";
import { analyticsConsentPolicy } from "@/lib/analyticsConsentPolicy";
import { privacySeo } from "@/lib/pageSeo";
import { aboutEnquiriesOnSupabase, contactEnquiriesOnSupabase, isStagingEnquiryBuild, partnershipEnquiriesEnabled, usesSupabaseEventEnquiries } from "@/lib/enquiryTransport";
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
              Last updated: 31 December 2026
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
                This notice explains your rights under UK data protection law and, where applicable, EU data protection law. Reading this notice or using our website does not itself give us your consent to marketing, analytics or any other optional processing.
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
                  <strong>Registered office:</strong> {controllerName}, {controllerAddress}<br />
                  <strong>Company number:</strong> <a href="https://find-and-update.company-information.service.gov.uk/company/12965776" className="text-primary underline underline-offset-4">12965776</a> (England and Wales)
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
                <li><strong>Identity Data:</strong> Full name, job title, company name and, where relevant, professional profile details</li>
                <li><strong>Contact Data:</strong> Email address, phone number, business address</li>
                <li><strong>Event Preferences:</strong> Events you wish to attend, invitation and attendance status, sponsorship interests, speaking opportunities</li>
                <li><strong>Communications:</strong> Correspondence with us, feedback, and survey responses</li>
              </ul>

              <h3 className="font-display text-lg uppercase tracking-wide text-foreground mb-3 mt-6">
                3.2 Information Collected Automatically
              </h3>
              <ul className="list-disc pl-6 text-muted-foreground font-body space-y-2">
                <li><strong>Technical Data:</strong> IP address, browser type, device information, operating system</li>
                <li><strong>Cookie Data:</strong> Information collected through cookies and similar technologies (see the <a href="#cookies" className="text-primary underline underline-offset-4">Cookies section</a> below)</li>
              </ul>
              <h3 className="font-display text-lg uppercase tracking-wide text-foreground mb-3 mt-6">3.3 Information from other sources</h3>
              <p className="text-muted-foreground font-body leading-[1.7]">
                We also receive information from Eventbrite registrations and check-in records, event collaborators and guest bookings, and professional sources such as LinkedIn connections and publicly available company or professional profiles. These may include your name, business contact details, employer, job title, profile link and registration or attendance history. We use these records to administer events, reconcile attendance and keep professional information accurate; their availability does not by itself permit marketing or disclosure to a sponsor. If we receive information about you indirectly, you can ask us about its source and how it is being used.
              </p>
            </div>

            {/* Legal Basis */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                4. Legal Basis for Processing
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                The basis for processing depends on why we need your information. The following explains our purposes and the relevant lawful grounds.
              </p>
              <dl className="space-y-4 text-muted-foreground font-body leading-[1.7]">
                <div><dt className="font-semibold text-foreground">Enquiries and invitations</dt><dd>We use your details to respond to your request and review invitations. Our legitimate interests are responding to enquiries and organising events. Where you ask us to take steps towards a booking or agreement, we use the information necessary for those steps.</dd></div>
                <div><dt className="font-semibold text-foreground">Registration, attendance and event administration</dt><dd>We process information needed for an event booking or agreement (contract). For check-in, reconciling records and arranging event logistics where not required by a contract, our legitimate interests are accurate attendance records and effective event administration.</dd></div>
                <div><dt className="font-semibold text-foreground">Event feedback, recordings and future-event interest</dt><dd>Our legitimate interests are improving our programmes, understanding guest feedback and limiting attendee-only content to eligible guests. We distinguish these activities from optional marketing. See the event questionnaire section for details and retention.</dd></div>
                <div><dt className="font-semibold text-foreground">Professional and partner relationships</dt><dd>Our legitimate interests are keeping relevant business contacts accurate, arranging event participation and facilitating introductions. Where an agreement requires processing, we rely on contract for the necessary information. We require explicit consent to share identifiable guest details with event partners for networking. Registering for an event or agreeing to its booking terms does not, on its own, give that permission.</dd></div>
                <div><dt className="font-semibold text-foreground">Event updates and optional analytics</dt><dd>We rely on consent for event-update subscriptions and optional website analytics. We record subscription preferences, honour withdrawals and retain limited suppression information to avoid contacting people who have opted out. Event registration alone is not consent to marketing.</dd></div>
                <div><dt className="font-semibold text-foreground">Security and legal obligations</dt><dd>Our legitimate interests are protecting the website, verifying submissions, managing access and preventing misuse. We rely on legal obligation where law requires us to keep or disclose records.</dd></div>
              </dl>
              <p className="mt-4 text-muted-foreground font-body leading-[1.7]">
                When we rely on legitimate interests, we take account of the impact on you and your right to object. Where we rely on consent, you may withdraw it at any time. See sections 6–11 for information about sharing, retention and choices.
              </p>
            </div>

            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">5. Required and optional information</h2>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                We mark required fields on our forms. The confirmation on an enquiry form relates only to handling that request; it is not permission to send unrelated marketing or to share your information with sponsors. If you do not give us the details needed to respond, assess an invitation, confirm a booking or verify eligibility, we may not be able to complete that request. Marketing subscriptions and analytics are separate, optional choices and are not conditions of registering or attending.
              </p>
              <p className="text-muted-foreground font-body leading-[1.7]">
                We use automated checks to identify possible spam, verify email and attendance eligibility, and control access to restricted content. If a check prevents you from accessing a service, contact us so a person can review your case. You can also ask us about any profiling or automated decisions affecting you and request a review where applicable.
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
                <li><strong>Service Providers:</strong> IONOS (website hosting), Supabase (event records and authentication), Google (forms, verification and optional analytics), Resend (email delivery), HubSpot (event updates and contact management), Eventbrite (ticketing and registration) and Cloudflare (optional web analytics)</li>
                <li><strong>Event partners:</strong> Approved event partners may use event-specific guest information to arrange participation, relevant introductions and follow-up. Sharing identifiable guest information requires explicit consent; permission to share is separate from consent to receive marketing.</li>
                <li><strong>Legal Authorities:</strong> When required by law or to protect our legal rights</li>
              </ul>
              <p className="text-muted-foreground font-body leading-[1.7]">
                Service providers may act as our processors or, depending on the service, as separate controllers for their own purposes. Our event-partner terms restrict access to authorised teams and prohibit unrelated marketing, resale and onward sharing. The Event Hub may display guest names, companies, roles, professional profile links and registration or attendance information to authorised partners; contact details are subject to separate event-specific permissions. Event partners do not receive identifiable questionnaire answers.
              </p>
              <p className="mt-4 text-muted-foreground font-body leading-[1.7]">
                We use {contactEnquiriesOnSupabase ? "Supabase" : "Google Apps Script and Google Sheets"} for contact enquiries. We use Google reCAPTCHA to help prevent automated submissions. When speakers or partners provide profile, logo, biography, headshot and contact information for event administration, we use the details to coordinate their participation. Where publication is agreed, approved public speaker or partner information may appear on our website and event materials.
              </p>
              <p className="mt-4 text-muted-foreground font-body leading-[1.7]">
                Requesting an event invitation does not subscribe you to event updates.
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
                      <td>We record the enquiry in {contactEnquiriesOnSupabase ? "Supabase" : "Google Sheets via Google Apps Script"} so we can respond and follow up.</td>
                      <td>Generally up to 12 months after the enquiry closes.</td>
                    </tr>
                    <tr>
                      <th scope="row">{aboutEnquiriesOnSupabase ? "Partnership enquiries" : "Partnership and other event enquiries"}</th>
                      <td>Name, email address, company, event or series of interest, how you want to take part and the confirmation required by the form.</td>
                      <td>{partnershipEnquiriesEnabled
                        ? "We record partnership enquiries in Supabase so we can review your interests and follow up. Resend uses your email address to send an acknowledgement."
                        : "We record the enquiry in Google Sheets via Google Apps Script so we can review your interests and follow up."}</td>
                      <td>Generally up to 12 months after the enquiry closes.</td>
                    </tr>
                    {aboutEnquiriesOnSupabase && <tr>
                      <th scope="row">About page enquiry</th>
                      <td>Name, email address, company, event or series of interest, how you want to take part and the confirmation required by the form.</td>
                      <td>We record the enquiry in Supabase so we can review it and follow up.</td>
                      <td>Generally up to 12 months after the enquiry closes.</td>
                    </tr>}
                    <tr>
                      <th scope="row">Event invitation request</th>
                      <td>Name, email address, company, event of interest, attendance choice and the confirmation required by the form.</td>
                      <td>We record the request in {usesSupabaseEventEnquiries ? "Supabase" : "Google Sheets via Google Apps Script"} to review it and contact you about the outcome.</td>
                      <td>Generally up to 12 months after the event or final decision, whichever is later.</td>
                    </tr>
                    <tr>
                      <th scope="row">Event-update subscription</th>
                      {isStagingEnquiryBuild && !usesSupabaseEventEnquiries ? (
                        <td colSpan={3}>Subscriptions are unavailable on this staging site.</td>
                      ) : (
                        <>
                          <td>Name, email address, company, event and notification choices, and signup consent. We also record the time and the consent wording you agreed to.</td>
                          <td>{usesSupabaseEventEnquiries
                            ? "We keep evidence of your consent in Supabase."
                            : "We record the request and consent evidence in Google Sheets via Google Apps Script."} We use HubSpot to manage event updates and unsubscribe preferences.</td>
                          <td>We review subscriptions after 12 months without engagement. We keep consent evidence while we rely on it and review what we need to retain after you unsubscribe.</td>
                        </>
                      )}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mb-12" id="event-questionnaires">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">Event questionnaires and attendee-only content</h2>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">For OFF AIR, we use your verified email and our reviewed registration and attendance records to confirm that you attended. We collect your name, questionnaire answers, privacy acknowledgement, optional marketing choice and submission date. We use these to administer access to the recordings and transcripts, evaluate our events and plan future programmes. We use Supabase for authentication and storage and Resend to deliver personal access links. Pending questionnaire answers expire after 24 hours if you do not confirm your email by opening the link; expired drafts are removed by scheduled cleanup.</p>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">You may optionally record interest in attending the next OFF AIR event or bringing a guest on the recordings page. We use your selections to plan the event and administer early access; they do not reserve tickets, send invitations, collect guest personal details or change your marketing preferences. Authorised staff can view your choices. You can change or withdraw them on the recordings page; we retain them for up to 12 months after the last update and remove them when you withdraw.</p>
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
                <li><strong>Event updates:</strong> We review subscriptions after 12 months without engagement, such as a reply, link click or event registration. We keep evidence of consent while we rely on it to send you updates. After you unsubscribe, we review what evidence we still need to keep and retain the minimum information needed to respect your choice.</li>
                <li><strong>Event Hub and professional records:</strong> We retain records while needed for current event administration, managing our professional relationships and keeping attendance history accurate. Event partner access and downloads must be limited to the agreed event and the period necessary for that purpose.</li>
                <li><strong>Questionnaire answers and analytics:</strong> See the event questionnaire section and <a href="#cookies" className="text-primary underline underline-offset-4">section 11</a> for their specific retention periods.</li>
              </ul>
            </div>

            {/* Your Rights */}
            <div className="mb-12">
              <h2 className="font-display text-2xl font-medium text-foreground mb-4">
                8. Your data protection rights
              </h2>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                Depending on the circumstances, you have the following rights regarding your personal data:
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
                  <strong>Right to Object (Article 21):</strong> You can object to processing based on legitimate interests. You can object to direct marketing at any time, and we must stop using your information for that purpose.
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
                Our main Event Hub database is hosted by Supabase in Frankfurt, Germany. Some providers may process personal data outside the UK or European Economic Area (EEA), including in the United States. The location of a database does not necessarily determine where support, email delivery or other services process data. For restricted transfers, the applicable safeguards may include adequacy regulations, approved contractual clauses and the UK International Data Transfer Addendum. You can contact us for details of the applicable arrangements, countries and copies of relevant safeguards.
              </p>
              <ul className="mt-4 list-disc pl-6 text-muted-foreground font-body space-y-2">
                <li><a className="text-primary underline" href="https://supabase.com/legal/customer-resources/data-processing-addendum">Supabase</a> describes its international transfer clauses and UK addendum in its data processing terms.</li>
                <li><a className="text-primary underline" href="https://resend.com/legal/dpa">Resend</a> publishes contractual safeguards for its email service.</li>
                <li><a className="text-primary underline" href="https://legal.hubspot.com/dpa">HubSpot</a> describes its transfer mechanisms, including approved clauses.</li>
                <li><a className="text-primary underline" href="https://business.safety.google/adsdatatransfers/">Google</a> describes transfer mechanisms for analytics; its <a className="text-primary underline" href="https://policies.google.com/privacy">privacy policy</a> explains other Google services.</li>
                <li><a className="text-primary underline" href="https://www.cloudflare.com/trust-hub/gdpr/">Cloudflare</a> describes its international transfer safeguards in its GDPR information.</li>
                <li><a className="text-primary underline" href="https://www.ionos.co.uk/help/index.php?id=3212">IONOS</a> describes its hosting data processing agreements; <a className="text-primary underline" href="https://www.eventbrite.co.uk/help/en-gb/articles/891292/">Eventbrite</a> publishes its registration service sub-processors.</li>
              </ul>
              <p className="mt-4 text-muted-foreground font-body leading-[1.7]">These links describe providers' published arrangements; the safeguards applicable to particular records depend on the service, location and agreement in use.</p>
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
              <h3 className="font-display text-lg text-foreground mb-3 mt-6">Analytics and preferences</h3>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                With your permission, we use Google Analytics and Cloudflare Web Analytics to understand site usage and performance. Neither analytics script loads or sends measurement requests until you accept. Rejecting analytics leaves both services off. Advertising consent stays denied and advertising personalisation is disabled. We do not replay visits made before acceptance.
              </p>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                {preferenceDays === null ? "We remember your choice until you change it or clear browser storage." : `Your saved choice expires after ${preferenceDays} days.`} You can change it sooner using Cookie settings. If you withdraw acceptance, the page reloads to stop analytics; finish any unfinished forms first. Choose Keep current choice or Reject and reload. Cancelling the warning keeps your choice and form values. We clear accessible Google Analytics cookies on withdrawal; this does not erase data already received by the providers.
              </p>
              <h3 className="font-display text-lg text-foreground mb-3 mt-6">Provider retention</h3>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                In Google Analytics, event-data and user-data retention are both set to 2 months, with reset on new user activity disabled. These settings apply to detailed data, not most aggregated reports.
              </p>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                According to <a className="text-primary underline" href="https://developers.cloudflare.com/web-analytics/faq/">Cloudflare's documentation</a>, unsampled beacon data is retained for 7 days, then aggregated for longer-term storage; reports cover the previous six months. These periods do not mean all data is deleted at those times. We have not established a total deletion deadline.
              </p>
              <h3 className="font-display text-lg text-foreground mb-3 mt-6">Fonts and form verification</h3>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">
                We serve Montserrat, Source Sans 3 and Satisfy directly from this website. We use Google reCAPTCHA to protect forms against automated submissions. It starts when you open a contact form or reach verification in an invitation or subscription form, not just from browsing the website. It may continue to run after the form is closed until the page is reloaded. Google may process device and connection information; see its <a className="text-primary underline" href="https://policies.google.com/privacy">privacy policy</a>. Form verification operates independently of your analytics choice. If you prefer not to use it or cannot complete the verification, contact us at <PrivacyEmailLink />.
              </p>
              <p className="text-muted-foreground font-body leading-[1.7] mb-4">Section 6 explains which services receive data from website forms.</p>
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
                You also have the right to complain to the <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Information Commissioner’s Office (ICO)</a>. Where EU GDPR applies, you can complain to the relevant EU data protection authority, including in the country where you live or work.
              </p>
            </div>

          </motion.div>
        </div>
      </section>

      <ClosingCTA heading="Contact us"
        support={<><p>For any questions or concerns about this Privacy Policy or your personal data, please contact:</p><p><strong>{controllerName}</strong><br />{controllerAddress}</p></>}
        action={<Button variant="brand" size="lg" asChild><a href={`mailto:${privacyEmail}`}>Email: {privacyEmail}</a></Button>} />
      </main>
      <Footer />
    </div>
  );
};

export default PrivacyPolicy;
