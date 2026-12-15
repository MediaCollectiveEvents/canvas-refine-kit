# Public website hero consistency — source audit, 15 December 2026

Reference: existing Home public PageHero composition, approved dark palette, site-gutter, site-container, site-header-clearance and global .site-page-h1 size rule (32/40/48px at 0/640/1024px). Keep existing artwork, editorial copy and CTA behavior. This audit is source-level only; no browser screenshots or responsive acceptance have been obtained.

| Route | Source finding | First batch |
|---|---|---|
| / | Identity variant, deliberate home title break, two CTAs; fixed desktop height | Preserve identity, allow height to grow |
| /events | Public hero; empty min-height description spacer | Use shared description |
| /partners | Public hero; duplicate colour override; existing CTAs | Use shared description; retain CTAs |
| /community | Public hero; custom mobile bottom padding, title line height and description size | Remove overrides |
| /insights | Legacy business presentation; different hero height, margins, parallax, text widths | Use public presentation with existing artwork |
| /faq | Legacy business presentation, forced extra desktop padding and ineffective custom H1 size | Use public presentation with existing artwork |
| /about | Active staging Team page uses a two-column intro and horizontal team photograph | Align heading with global scale; preserve editorial layout |
| /events/calendar | Text-only planner intro used larger heading at small widths | Align heading with global scale; preserve compact intro |
| /events/:id | EventPageTemplate uses existing global H1 scale and event-specific metadata/CTAs | Preserve; inspect all eight event editions visually |
| /insights/:slug | Article template uses 40/56px custom title and editorial metadata | Preserve pending long-title and mobile checks |
| /privacy-policy | Compact legal header uses global H1 scale and last-updated metadata | Preserve text-only layout |
| /communication-preferences, /insights/submit, /media-library, /eventhub/* | Utility/authenticated or staging editorial tools, not marketing heroes | Separate functional layouts; inspect separately if needed |
| /blog, /blog/:slug | Redirects to Insights | No independent hero |
| /about legacy About.tsx | Not the active /about route | No edit |

Shared component fixes: public header desktop minimum height instead of fixed height to accommodate longer copy and CTAs; one public title hierarchy (global size rule remains authoritative); shared teal description with consistent line height and width; no page-specific empty spacer. No artwork replaced. FAQ and Insights already used the default home mobile artwork because no route-specific mobile asset is defined; their new explicit route keys retain that fallback. Review whether those pages need dedicated artwork with the user; do not invent or replace images.

Visual acceptance checklist: 375/390px, 768px, 1024px, 1440px; compare first text baseline and left gutter, eyebrow/title/description gaps, actual line breaks, text/art overlap, header clearance, image crops and contrast, CTA wrapping and keyboard focus, next-section spacing. Check long CMS draft headings and descriptions, both partner CTA states, and all event detail templates. Verify that existing CTA-free heroes remain CTA-free. Do not claim visual acceptance from code or build success. Production unchanged.
