import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PrivacyPolicy from "../src/pages/PrivacyPolicy";
import { PreviewProviders } from "../src/cms/previews/PreviewLayout";
import { analyticsConsentPolicy } from "../src/lib/analyticsConsentPolicy";

function policyText() {
  return renderToStaticMarkup(createElement(PreviewProviders, {
    route: "/privacy-policy", children: createElement(PrivacyPolicy),
  })).replace(/<[^>]*>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ");
}

test("rendered policy discloses the shared analytics choice and configured expiry", () => {
  const text = policyText();
  assert.match(text, /Google Analytics and Cloudflare Web Analytics/);
  assert.match(text, /Both services stay off until you accept analytics/);
  assert.match(text, /Advertising consent stays off/);
  assert.match(text, /tmc\.analytics-consent\.v2/);
  assert.match(text, new RegExp(`honours your choice for ${analyticsConsentPolicy.maxAgeMs / 86400000} days`));
  assert.match(text, /select Reject and reload/);
  assert.match(text, /reloading clears unsent entries/);
});

test("rendered policy separates verified GA retention from unverified Cloudflare deletion", () => {
  const text = policyText();
  assert.doesNotMatch(text, /26 months/);
  assert.match(text, /keep detailed user and event data for two months/);
  assert.match(text, /New activity does not restart that period/);
  assert.match(text, /keeps detailed Web Analytics data for seven days/);
  assert.match(text, /previous six months/);
  assert.match(text, /does not publish a final deletion date for the summaries/);
});

test("rendered policy describes self-hosted fonts and when verification loads", () => {
  const text = policyText();
  assert.match(text, /serve the site’s fonts directly from this website/);
  assert.match(text, /loads when you open the contact form or reach the verification step on an event form/);
  assert.match(text, /Form verification operates separately from your analytics choice/);
  assert.doesNotMatch(text, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
});

test("rendered policy maps purposes to their basis and gives a route to transfer details", () => {
  const text = policyText();
  assert.match(text, /Respond to general enquiries Legitimate interests/);
  assert.match(text, /Review an invitation request or a partnership enquiry Consent you give on the form/);
  assert.match(text, /Manage a confirmed registration or provide an agreed service Contract/);
  assert.match(text, /Send event-update emails Consent/);
  assert.match(text, /Measure website use and performance Consent/);
  assert.match(text, /Protect website forms against spam and abuse Legitimate interests/);
  assert.match(text, /request a copy of the relevant safeguards/);
});
