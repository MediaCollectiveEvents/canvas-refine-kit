import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { getCanonicalRoutes, ERROR_SHELL_FILE, PRIVATE_CLIENT_SHELL_FILE, SITE_ORIGIN } from "../src/lib/canonicalRoutes.mjs";
import { generateSitemap } from "./generate-sitemap.mjs";
import { generateApacheRouting } from "./generate-apache-routing.mjs";
import { privateClientShell } from "./public-shells.mjs";
import { deployTarget, routingForTarget } from "./prepare-staging-payload.mjs";

export function checkDeployPayload(root = process.cwd(), payload = "dist", target = deployTarget()) {
  target = deployTarget(target);
  const read = file => readFileSync(resolve(root, file), "utf8");
  const content = JSON.parse(read("src/content/events.json"));
  const maintenance = JSON.parse(read("src/content/settings.json")).maintenanceMode === true;
  const routes = getCanonicalRoutes(content);
  const manifest = JSON.parse(read(`${payload}/seo-pages/manifest.json`));
  assert.deepEqual(manifest, { routes, error: { file: ERROR_SHELL_FILE } }, "Generated route inventory is stale");
  assert.equal(read(`${payload}/.htaccess`), routingForTarget(generateApacheRouting(content), target), `Missing/stale ${target} root .htaccess`);
  assert.equal(read(`${payload}/sitemap.xml`), generateSitemap(content), "Sitemap is stale");
  assert.ok(read(`${payload}/robots.txt`).split(/\r?\n/).includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`), "Robots sitemap must use the canonical origin");
  const expected = [...routes.map(route => route.file.split("/").pop()), "404.html"].sort();
  assert.deepEqual(readdirSync(resolve(root, payload, "seo-pages")).filter(file => file.endsWith(".html")).sort(), expected, "Missing or obsolete generated shells");
  for (const route of routes) {
    const html = read(`${payload}/${route.file}`);
    assert.ok(html.includes(`href="${route.url}"`), `Incorrect canonical in ${route.file}`);
    assert.doesNotMatch(html, /content="noindex/);
    if (maintenance) {
      assert.match(html, /<div id="root"><\/div>/, `Maintenance must not publish public HTML: ${route.file}`);
    } else {
      assert.match(html, /<div id="root"><div data-public-prerender="true">/, `Missing public HTML: ${route.file}`);
      const body = html.slice(html.indexOf("<body"));
      assert.match(body, /<main\b[^>]*id="main-content"/, route.file);
      assert.equal((body.match(/<h1\b/g) || []).length, 1, `Expected one page heading: ${route.file}`);
      assert.doesNotMatch(body, /<script\b|<form\b|<iframe\b|name="captchaToken"|\/off-air-survey\/content\//i, `Unexpected interactive or gated content in static HTML: ${route.file}`);
      // A content-identical asset can have a different emitted file name in
      // the SSR compilation. The static markup must use the client payload.
      for (const [, attr, value] of body.matchAll(/\b(src|srcset)="([^"]*)"/gi)) {
        // src can contain a literal space in established filenames. srcset
        // descriptors, if present, must be stripped from each candidate.
        const urls = attr.toLowerCase() === "srcset" ? value.split(",").map(item => item.trim().replace(/\s+[\d.]+[wx]$/, "")) : [value];
        for (const url of urls.filter(item => item.startsWith("/assets/"))) {
          assert.ok(existsSync(resolve(root, payload, decodeURIComponent(url.slice(1)))), `Missing prerender asset ${url} in ${route.file}`);
        }
      }
    }
  }
  const template = read(`${payload}/index.html`);
  assert.match(template, /<div id="root"><\/div>/);
  assert.doesNotMatch(template, /data-public-prerender/);
  assert.equal(read(`${payload}/${PRIVATE_CLIENT_SHELL_FILE}`), privateClientShell(template), "Private client shell must remain empty and noindex");
  const error = read(`${payload}/${ERROR_SHELL_FILE}`);
  assert.match(error, /noindex, follow/);
  assert.match(error, /<div id="root"><\/div>/);
  assert.doesNotMatch(error, /rel="canonical"|property="og:url"/);
  assert.ok(read(`${payload}/admin/index.html`).length, "CMS admin missing");
  assert.ok(read(`${payload}/admin/cms.bundle.js`).length, "CMS bundle missing");
  for (const entry of ["eventhub/index.html", "eventhub/owner/index.html"]) {
    assert.equal(read(`${payload}/${entry}`), read(`${payload}/index.html`), `Stale Hub entry ${entry}`);
  }
  assert.match(read(`${payload}/eventhub/.htaccess`), /noindex/);
  assert.match(read(`${payload}/admin/index.html`), /cms\.bundle\.js\?v=[a-f0-9]+/);
  assert.match(read(`${payload}/admin/index.html`), /config\.yml\?v=[a-f0-9]+/);
  console.log(`Deploy payload validated (${target}): ${routes.length} canonical shells, error shell, root .htaccess, sitemap and CMS.`);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  checkDeployPayload();
}
