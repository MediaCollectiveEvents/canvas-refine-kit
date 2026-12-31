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
  assert.match(text, /Neither analytics script loads or sends measurement requests until you accept/);
  assert.match(text, /Rejecting analytics leaves both services off/);
  assert.match(text, /Advertising consent stays denied/);
  assert.match(text, /tmc\.analytics-consent\.v2/);
  assert.match(text, new RegExp(`expires after ${analyticsConsentPolicy.maxAgeMs / 86400000} days`));
  assert.match(text, /Keep current choice or Reject and reload/);
  assert.match(text, /Cancelling the warning keeps your choice and form values/);
});

test("rendered policy separates verified GA retention from unverified Cloudflare deletion", () => {
  const text = policyText();
  assert.doesNotMatch(text, /26 months/);
  assert.match(text, /event-data and user-data retention are both set to 2 months, with reset on new user activity disabled/);
  assert.match(text, /unsampled beacon data is retained for 7 days/);
  assert.match(text, /previous six months/);
  assert.match(text, /These periods do not mean all data is deleted/);
  assert.match(text, /We have not established a total deletion deadline/);
});

test("rendered policy describes self-hosted fonts and the distinct deferred verification flows", () => {
  const text = policyText();
  assert.match(text, /serve Montserrat, Source Sans 3 and Satisfy directly from this website/);
  assert.doesNotMatch(text, /from Google Fonts/);
  assert.match(text, /reach verification in an invitation or subscription form/);
  assert.match(text, /open a contact form/);
  assert.match(text, /continue to run after the form is closed/);
  assert.match(text, /If you prefer not to use it or cannot complete the verification/);
});


test("controller, sources, basis, event-specific sharing and rights are clearly disclosed", () => {
  const text = policyText();
  assert.match(text, /12965776/);
  assert.match(text, /does not itself give us your consent/);
  assert.doesNotMatch(text, /This policy complies with/);
  assert.match(text, /Eventbrite registrations and check-in records/);
  assert.match(text, /publicly available company or professional profiles/);
  assert.match(text, /Registration, attendance and event administration/);
  assert.match(text, /We require explicit consent to share identifiable guest details/);
  assert.match(text, /Event registration alone is not consent to marketing/);
  assert.match(text, /If a check prevents you from accessing a service, contact us so a person can review your case/);
  assert.match(text, /UK International Data Transfer Addendum/);
  assert.match(text, /relevant EU data protection authority/);
  assert.match(text, /must stop using your information for that purpose/);
  assert.equal((text.match(/event-data and user-data retention are both set to 2 months/g)||[]).length,1);
  assert.doesNotMatch(text, /staging origins|mounted|earlier GA-only preference/);
});
