# ExcelJS residual dependency risk — 17 December 2026

Scope: staging-derived combined candidate from run 50030509612, exact package and lockfile hashes reverified by successful run 50031917528. Not a production release.

## Inventory and assessment

The combined candidate reports 10 affected package entries (2 high, 8 moderate), 8 of which are in npm's production-dependency view. All eight of those are attributable to the ExcelJS tree: exceljs, unzipper, uuid, glob, archiver, archiver-utils, rimraf and zip-stream. The two other entries are development-side @tailwindcss/typography and postcss-selector-parser. No critical findings in this audit snapshot.

ExcelJS 4.4.0 exposes a browser bundle as well as a Node entry point. The owner report page reads a user-selected file with Workbook.xlsx.load(ArrayBuffer), then previews parsed rows before separate publication. Workbook backup and planner export use writeBuffer, not filesystem extraction. XLSX load and zip writer in upstream 4.4.0 use JSZip. No application use of unzipper.Extract, absolute glob ignore paths or affected UUID methods has been identified in the reviewed source. This is a reachability assessment, not a claim of zero vulnerabilities.

* GHSA-2756-j7rr-9464 (CVE-2026-59972): filesystem extraction path traversal in unzipper <=0.12.4; fixed 0.12.5. Installed 0.10.14. Affected extraction operation is not used by the reviewed workbook flow.
* GHSA-w5hq-g745-h8pq (CVE-2026-41907): UUID v3/v5/v6 buffer bounds; installed 8.3.2; patched compatible-line candidate 11.1.1 requires testing across a major-version boundary.
* GHSA-c6wh-w8c3-cv3g (CVE-2026-144291): absolute glob ignore behavior with brace-containing root/cwd. Installed glob 7.2.3; patched 14.0.6 is far beyond existing callback-oriented dependency range. Do not force upgrade or downgrade ExcelJS to 1.7.0 merely to reduce audit findings.

References: https://github.com/advisories/GHSA-2756-j7rr-9464 ; https://github.com/advisories/GHSA-w5hq-g745-h8pq ; https://github.com/advisories/GHSA-c6wh-w8c3-cv3g ; https://github.com/exceljs/exceljs/tree/v4.4.0 ; https://github.com/exceljs/exceljs/blob/v4.4.0/lib/xlsx/xlsx.js ; https://github.com/exceljs/exceljs/blob/v4.4.0/lib/utils/zip-stream.js

## Disposition

Retain the tested combined candidate as fallback. Evaluate scoped overrides of unzipper and uuid in a disposable working copy, verifying installed versions, actual workbook roundtrip, regression suite and both builds. These overrides do not automatically modify dependencies embedded in the published browser bundle; do not equate an improved audit with a patched embedded bundle. Do not force glob/archiver replacement. Record residual dependency exceptions with owner approval before release. Existing 5 MiB compressed-file limit and post-parse worksheet/row/column caps are useful but not a decompression limit. Only process trusted workbooks; future hardening should bound decompression and isolate parsing, with separate approval if implementation changes are needed. No real guest records, uploads to external services, publishing, CRM writes, migration, staging or production deployment. Planner release hold unchanged.

## Validated remediation outcome
Run 50045468952 validated ExcelJS 4.4.0 with scoped overrides unzipper 0.12.5 and uuid 11.1.1, plus the combined Vite 6.4.6, React Router DOM 7.18.8, Zod 4.6.7 and resolver 5.9.2 updates. 43 unit/security checks and 30 browser checks passed; staging and production builds passed without deployment. The audit recorded 7 moderate package findings (5 in npm's production-dependency view), zero high and critical. Remaining production-chain findings are glob and its dependent packages archiver-utils, archiver, zip-stream and exceljs; development-side findings are @tailwindcss/typography and postcss-selector-parser. Avoid force-fix downgrades. Browser prebundled code may differ from installed transitive versions; the result is a dependency audit, not an independent penetration test. Retain the existing workbook safeguards and restrict uploads to trusted files. Continue to hold planner release and all unfinished Event Hub work. No authorization to deploy to production.

Evidence: https://github.com/MediaCollectiveEvents/canvas-refine-kit/actions/runs/50045468952
