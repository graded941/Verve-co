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

The home page uses a clickable four-frame proof-print contact sheet linking to four full-scale concept studies on `work.html` (poster campaign set, brand application board, responsive web specimen, and 4-beat 9:16 video storyboard), each explicitly marked "Concept study — not client work." No stock photography or invented client proof is used.

## Interaction

- Compact sticky 3-zone header with subtle scroll border state (`.is-scrolled`), consistent `Home`, `Services`, `Work`, `Process`, and `Packages` links, active-page state (`aria-current="page"`), and a progressive-enhancement mobile menu toggle (`aria-expanded`, Escape to close, links remain visible if JS fails).
- Subtle progressive-enhancement scroll reveals (`[data-reveal]` via `IntersectionObserver`, disabled automatically under `prefers-reduced-motion: reduce` and visible immediately if JS fails).
- High-contrast focus indicators use `#090909` on light/amber surfaces (including home contact-sheet frames) and `#E5A83B` on dark surfaces.
- `pricing.html` opens with the 3-question **Starting Point Finder** quiz (`#finder`), which recommends a Growth Ladder stage and passes `?stage=launch|monthly|blueprint` straight to `contact.html`. Unconfirmed KES rates remain hidden with "confirm before booking" caveats; FAQ uses native `details` disclosures.
- `contact.html` wires `verve.n.co.ke@gmail.com` as the live `mailto:` contact with an interactive **Open email draft** builder plus local `Copy notes`, optional `Share`, and `Clear` controls (nothing is stored or submitted by the site). Remaining owner items (public domain / canonical absolute share URLs and final published rates) stay in a collapsible pre-launch checklist.
- Subtle desktop pointer-driven tilt on the homepage contact sheet is disabled automatically on touch devices and under `prefers-reduced-motion: reduce`.

## Build path

Static HTML, CSS, and lightweight vanilla JavaScript inside `website/` (plus `404.html` and `robots.txt`), served by the root Express wrapper `server.js` on port 3000 with clean extensionless routes and proper 404 handling.
