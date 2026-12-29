# Verve&Co Website Design

## Surface

- Page type: service
- Mode: Persuade
- Audience: small businesses in Nakuru, with clinics first; agrovets, hardware shops and boutique hotels also in scope.
- Primary action: plan a project.
- Approved structure: Growth Ladder — launch pack, monthly support, then scoped software.

## Visual system

The page extends the founders' black-and-warm-white cover identity. The radial mark stays on black; warm paper carries the main reading surface, and a restrained amber marks the next action and the growth stages. The visual language is a working price ledger: distinct service rows, clear rates and a visible progression rather than a row of generic agency cards.

- Ink: `#090909`
- Warm paper: `#F7F2E8`
- Paper white: `#FFFDF8`
- Amber: `#E5A83B` (`#5D3D0B` for AA text on light surfaces)
- Muted olive detail: `#5D6354` (used inside illustrative concept specimens)
- Body ink: `#3C3932`
- Display: locally hosted Fraunces
- Text: locally hosted DM Sans
- Layout: six cohesive responsive static pages (`index.html`, `services.html`, `work.html`, `process.html`, `pricing.html`, `contact.html`); flat color, aligned edges, thin rules, no gradients or decorative shadow.

The home page uses a clickable four-frame proof-print contact sheet linking to each service discipline, and `work.html` uses three original inline SVG specimens explicitly marked "Concept study · Not client work." No stock photography or invented client proof is used.

## Interaction

- Compact sticky 3-zone header with active-page state (`aria-current="page"`) and a progressive-enhancement mobile menu toggle (`aria-expanded`, Escape to close, links remain visible if JS fails).
- FAQ on `pricing.html` uses native `details` disclosures.
- `contact.html` keeps `hello@verveco.example` unmistakably marked as an inactive placeholder and includes a client-side copyable inquiry-notes helper (never sends data to a server).
- Subtle hero contact-sheet entrance and hover tilt are disabled automatically under `prefers-reduced-motion: reduce`.

## Build path

Static HTML, CSS, and lightweight vanilla JavaScript inside `website/`, served by the lightweight Express wrapper `server.js` on port 3000 with clean extensionless routes and proper 404 handling for missing files.
