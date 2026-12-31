# Public website SEO release candidate — 31 December 2026

This is an isolated candidate based on production main. Do not merge it or deploy either environment without the usual explicit release decision. The SEO audit established that all 17 canonical public routes served unique metadata but an empty HTML body before JavaScript execution.

## Scope
- Build-time public HTML from the same React route components/content used by visitors. No user-agent-based rendering, duplicated keyword copy, new runtime server or dependency. The browser still uses the original client app and replaces the static snapshot on startup; this is not React hydration.
- Only canonical public pages are rendered. Use the real Vite asset manifest for emitted image URLs, including duplicate assets. A build fails on absent page heading or a missing public shell. When the CMS maintenance switch is enabled, no public body snapshot is generated.
- Existing route IDs, canonicals, sitemap, provider settings, CMS, registrations and access rules are retained. The separate client-only shell for questionnaire and manage routes retains the app entry but adds an initial noindex/nofollow/noarchive meta tag. Event Hub remains client-only under its existing noindex rules. Index exclusion is not an access-control mechanism.
- Refine public search titles and descriptions for Events, Partners and Insights; publish shared BlogPosting metadata for the approved OFF AIR article.
- Remove Event rich-result structured data from the currently invitation-only/otherwise unverified-public-booking pages; factual event descriptions and existing URLs remain. Restore Event markup only for an independently verified generally bookable event, with accurate required fields. The independent Green Line event has not been confirmed as generally bookable. No fabricated prices, locations or availability.
- Retain meaningful public copy, attendance facts and event image credits. No article/guest/attendee data was downloaded from private APIs or added to the HTML.

Google guidance: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics and https://developers.google.com/search/docs/appearance/structured-data/event

## Release checks
1. Build and check payload in production and staging configurations; ensure all canonical shells have substantive page content, exactly one main heading and canonical, and the private shell contains no public HTML. Check raw HTML local asset URLs. 
2. Browser regression in both JavaScript modes; after JS startup the old snapshot is replaced and the current site interactions work. Open invitation and archive without submitting. All external requests in the local browser test are blocked.
3. Confirm CI completion before release. Confirm main and staging are unchanged until explicit approval. No credentials, real form submissions or new mail.
4. After approved deployment, verify the exact live HTML content, canonical URLs, distinct titles, BlogPosting, robots metadata on OFF AIR survey/content, and private access. Then use Search Console's URL Inspection on Home, Events, Partners and Insights and submit the existing sitemap if needed. Indexing/ranking is not guaranteed.
5. Rebuild when public CMS content or event status changes (same regular deployment workflow). Preserve numeric URLs for existing links; readable slugs can be a separate approved redirect migration.

## Local validation recorded
- Production-target build and payload passed for 17 canonical public routes; initial HTML contains one public H1 on each route. A separate local HTML pass verified all image URLs resolve and the private shell is empty and noindex.
- Staging-target build and payload passed; staging noindex header and client-only private entry retained.
- TypeScript application check passed after a type-only annotation for the existing legacy keyword removal in article normalisation. 43 focused SEO, routing, consent and payload tests and 31 isolated portal/walk-in/prerender test cases passed.
- Actual interactive browser run could not run on the local computer because its Chromium executable was unavailable and the browser download was blocked. The isolated GitHub workflow installs the project's previously pinned Playwright version and must pass the browser checks before release.
