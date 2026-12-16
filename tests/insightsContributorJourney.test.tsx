import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { PreviewProviders } from "../src/cms/previews/PreviewLayout";
import Blog from "../src/pages/Blog";

test("Insights gives readers and prospective contributors clear separate paths", () => {
 const html = renderToStaticMarkup(<PreviewProviders route="/insights"><Blog /></PreviewProviders>);
 assert.match(html, /href="#browse-insights"[^>]*>Explore insights/);
 assert.match(html, /href="#contribute-to-insights"[^>]*>Share your expertise/);
 assert.ok(html.includes("Propose an article"));
 assert.ok(html.includes("Articles are reviewed before publication."));
 assert.ok(html.indexOf('id="browse-insights"') < html.indexOf('id="contribute-to-insights"'));
 assert.doesNotMatch(html, /href="\/insights\/submit/);
});

test("Insights provides both reading options only for longer articles with suitable summaries", () => {
 const html = renderToStaticMarkup(<PreviewProviders route="/insights"><Blog /></PreviewProviders>);
 assert.match(html, /href="\/insights\/off-air-2026-beyond-broadcast\?view=summary"[^>]*>2-minute summary/);
 assert.doesNotMatch(html, /authentic-relationships\?view=summary/);
 assert.doesNotMatch(html, /including the featured insight/);
});
