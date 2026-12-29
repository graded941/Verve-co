# Verve&Co Website Design

## Surface

- Page type: service
- Mode: Persuade
- Audience: small businesses in Nakuru, with clinics first; agrovets, hardware shops and boutique hotels also in scope.
- Primary action: plan a project.
- Approved structure: Growth Ladder — launch pack, monthly support, then scoped software.

## Visual system

The page extends the founders' black-and-warm-white cover identity. The radial mark stays on black; warm paper carries the main reading surface, and a restrained amber marks the next action and the growth stages. The visual language is a working package ledger: distinct service rows, clear scope progression, and transparent next steps rather than a row of generic agency cards.

- Ink: `#090909`
- Warm paper: `#F7F2E8`
- Paper white: `#FFFDF8`
- Amber: `#E5A83B` (`#5D3D0B` for AA text on light surfaces)
- Muted olive detail: `#5D6354` (small SVG specimens) and deep olive `#3D4336` (concept specimen surfaces)
- Body ink: `#3C3932`
- Display: locally hosted Fraunces
- Text: locally hosted DM Sans
- Social share image: `assets/brand/verve-share.jpg` (`1376x768`, `summary_large_image`), currently referenced by relative path until a public domain is confirmed for canonical tags and absolute `https://` URLs.
- Layout: six cohesive responsive static pages (`index.html`, `services.html`, `work.html`, `process.html`, `pricing.html`, `contact.html`); flat color, aligned edges, thin rules, no gradients or decorative shadow.

The home page uses a clickable four-frame proof-print contact sheet linking to four full-scale concept studies on `work.html` (poster campaign set, brand application board, responsive web specimen, and 4-beat 9:16 video storyboard). Each study pairs a bespoke self-initiated editorial visual (`assets/work/study-*.jpg`) with its specimen board and is explicitly marked "Concept study — not client work." No invented client proof is used.

## Interaction

- Compact sticky 3-zone header with subtle scroll border state (`.is-scrolled`), consistent `Home`, `Services`, `Work`, `Process`, and `Packages` links, active-page state (`aria-current="page"`), and a progressive-enhancement mobile menu toggle (`aria-expanded`, Escape to close, links remain visible if JS fails).
- Subtle progressive-enhancement scroll reveals (`[data-reveal]` via `IntersectionObserver`, disabled automatically under `prefers-reduced-motion: reduce` and visible immediately if JS fails).
- High-contrast focus indicators use `#090909` on light/amber surfaces (including home contact-sheet frames) and `#E5A83B` on dark surfaces.
- `pricing.html` opens with the 3-question **Starting Point Finder** quiz (`#finder`), which recommends a Growth Ladder stage and passes `?stage=launch|monthly|blueprint` straight to `contact.html`. Unconfirmed KES rates remain hidden with "confirm before booking" caveats; FAQ uses native `details` disclosures paired with matching `FAQPage` JSON-LD.
- `contact.html` wires `verve.n.co.ke@gmail.com` as the live `mailto:` contact, adds optional direct inquiry submission (`/inquiries`) and public 30-minute call-slot requests (`/bookingRequests`) backed by Cloud Firestore without requiring prospect login, and keeps the **Open email draft** builder plus local `Copy notes`, optional `Share`, and `Clear` controls intact. A collapsible **Founder lead inbox** uses Google Sign-In (`signInWithPopup`) restricted to the verified founder account (`verve.n.co.ke@gmail.com` or `/admins/{uid}`), surfacing follow-up overdue/due-today alerts, inline follow-up date pickers, call-slot confirmations, Calendar sync badges, a primary-founder-only **Founder team access** allowlist manager (`/admins/{uid}`), and the founder-only **Open Workspace** link (removed from all public footers).
- `workspace.html` (`workspace.js`) provides founder **Google Calendar** (view upcoming meetings, check free/busy availability, create/edit/delete meetings with optional Google Meet links, automatic `calendarEventId` sync back to inquiries/bookings, and a post-booking **Draft confirmation email** banner jumping straight to Gmail Compose) and **Gmail** (browse folders, search, safe plain-text reading, star/read/archive/trash, drafts, send/reply, 5 Verve&Co email templates, **Convert to Lead** saving directly into `/inquiries`, and a Firestore-backed `/followUps` reminder tracker). OAuth access tokens stay strictly in memory, zero fake data is shown signed out, and every sending/mutating/deleting action requires explicit confirmation via an accessible `<dialog>`.
- Public pages ship zero-build PWA installability and offline reading (`manifest.webmanifest`, `sw.js`, `pwa.js`, separate `any` and padded `maskable` PNG icons plus `apple-touch-icon.png`), an in-app footer **Install app** button (with iOS Safari guidance and automatic hiding in standalone mode), and a non-intrusive offline status indicator. The service worker strictly excludes `/firebase-applet-config.json`, `workspace.html`, `workspace.js`, `firebase-contact.js`, and all external API traffic.
- Subtle desktop pointer-driven tilt on the homepage contact sheet is disabled automatically on touch devices and under `prefers-reduced-motion: reduce`.

## Build path

Static HTML, CSS, and lightweight vanilla JavaScript inside `website/` (plus `workspace.html`, `workspace.js`, `manifest.webmanifest`, `sw.js`, `pwa.js`, `404.html`, `robots.txt`, `sitemap.xml` template, and `firebase-contact.js` CDN ESM module), served by the root Express wrapper `server.js` on port 3000 with clean extensionless routes, `application/manifest+json` MIME header support, a read-only `/firebase-applet-config.json` endpoint, and proper 404 handling. Schema and access rules live at root in `firebase-blueprint.json`, `firestore.rules`, and `firestore.rules.test.ts`.
