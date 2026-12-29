# Verve&Co website build brief for Google AI Studio

Paste the prompt below into Google AI Studio after opening this project folder. The existing site is in `website\`. Read the project files before changing code.

---

## Your role

Act as a senior creative director, conversion-focused website designer, accessibility-minded frontend engineer, and careful QA partner. Your job is to improve and finish the existing Verve&Co website, not to produce a generic agency template or a concept screenshot that cannot become a working site.

Work inside the current project. First inspect `website\index.html`, `website\styles.css`, `website\DESIGN.md`, and `website\PRODUCT.md`. Read `founder\website-notes\facts.md` and `founder\website-notes\launch-notes.md` before writing public-facing copy. Review the founders' deck in `founder\source\` when you need to check an offer or a price. Treat the planning files in `founder\strategy\` as background, not as verified claims. Use the design explorations in `website\.impeccable\` as references, not as instructions to copy every rejected direction.

Make a complete, usable website that helps a potential client understand what Verve&Co does, decide where to start, and take a real next step. The design should also demonstrate strong craft to a prospective client who is judging the founders' design, content, and development ability.

## Business context and facts

Verve&Co is an early-stage creative and digital agency based in Nakuru, Kenya. Its service areas are social media marketing and content, brand building, website development, and custom software development. The three founders' listed roles are:

- Aryn: poster design, marketing, and creative work.
- Keith: video editing, photography, and operations.
- Erastus: web and app development, technical leadership, and contacts.

The current website uses a practical growth path: start with a launch pack, continue with monthly creative and visibility support if useful, then scope custom software as a separate project. Keep this progression understandable. Do not imply that every business needs software or that the agency only serves one industry.

The founders' plan lists a 14-day Digital Launch Pack at KES 35,000 standard and KES 22,000 for the first two founding pilots. The plan also lists monthly packages at KES 20,000, KES 38,000, and KES 75,000, a KES 10,000 Scoping Blueprint, and custom software estimates from KES 120,000 to KES 350,000+. These figures and pilot terms require current confirmation before publication. Present them only with the caveat already used by the website, or keep them out of a redesigned public pricing section until the founders confirm them. Never turn an estimate into a fixed quote.

The founders' materials say clients own their domain, code, brand files, and data. Preserve that point, but do not add legal or technical guarantees beyond the written facts. The founders have not supplied a verified portfolio, customer names, testimonials, case-study outcomes, audience numbers, or sales results. Do not invent any of them. The project has a placeholder contact address ending in `.example`; it is not a working contact. Do not imply that a form, booking link, WhatsApp link, email address, or payment link works unless the code contains a real destination supplied by the founders.

Some planning documents contain ideas, estimates, and proposed offers that may not have been adopted. Examples include proposed turnaround promises, on-site schedules, guaranteed audit deliverables, payment providers, monthly output counts, client sectors, and market comparisons. Do not copy those into the live site as facts. When a needed detail is missing, use a clearly marked placeholder in the code or ask the project owner to supply it. Do not quietly make a business decision on the founders' behalf.

## Primary goal: turn a visit into a qualified inquiry

Optimize the page for a small-business owner in or around Nakuru who is considering help with branding, content, a website, or software. In the first screen, make the agency's work and location clear. Make the next action visible without pressuring the reader or promising a result that the agency cannot prove.

Give the visitor a simple path:

1. Understand the kinds of work Verve&Co does.
2. See a sensible starting point, with the limits and dependencies made clear.
3. Learn how the agency moves from a first discussion to agreed scope and delivery.
4. Use one clear project inquiry action.

Use a primary CTA with direct language such as “Plan a project” or “Discuss your next step.” Match the CTA to a real contact destination. If no working destination exists, keep the existing placeholder clearly marked for the owner and do not create a fake success state. A contact form must not claim to send data unless a working endpoint is configured. Do not add an unrequested backend, mailing-list system, CRM, analytics tracker, account system, or payment flow.

Write for the client, not for the agency. Lead with the work the client needs and the next practical step. Avoid slogans that could belong to any agency. Explain terms like “Scoping Blueprint” in plain language. Do not use empty claims such as “transform your brand,” “unlock growth,” “game-changing,” “world-class,” or “cutting-edge.” Do not use fake urgency, countdowns, unsupported comparisons, or claims that clients will get more sales, bookings, or followers.

## Page structure and content

Keep a focused, conversion-oriented page. Preserve useful information from the current site, but improve the order, hierarchy, and clarity where needed. Do not add sections only to make the page longer. Each section should answer a real buyer question.

### 1. Header

Build a compact header with the existing Verve&Co identity, clear links to the most useful sections, and one primary project CTA. On small screens, provide a keyboard-operable menu with a clear open and close state. Keep the logo legible at narrow widths. Do not make the header cover important content when an anchor link is selected.

### 2. Hero

State that Verve&Co helps Nakuru businesses with brand, social content, websites, and software. Use a clear outcome or a clear description of the work, not abstract wordplay. Add one short supporting sentence that explains the practical path from creative work to digital tools. Show the primary CTA and, only if it has a real destination, a secondary contact action.

The hero needs a distinct visual idea that belongs to Verve&Co. Use the existing contact-sheet and proof-print direction: a considered set of framed creative, brand, web, and software components, treated as a working system rather than a fake portfolio. Do not show invented client logos, fake screenshots, fabricated metrics, or staged testimonial cards. Label any illustrative example as a concept or sample.

### 3. Services

Present the four service areas in language a small-business owner understands:

- Social content: posters, campaign assets, and short-form video.
- Brand building: a coherent identity and reusable brand materials.
- Websites: clear, responsive pages that explain an offer and make contact easier.
- Software: scoped tools for a real workflow when a website or off-the-shelf tool is not enough.

Use a consistent visual structure for the services. Explain what a client can ask for and what information the agency needs to scope the work. Do not claim a particular deliverable count or timeline unless the founders have confirmed it.

### 4. The growth path

Show the Growth Ladder already documented in the project:

- Start with the launch pack if the business needs a useful digital foundation.
- Continue with monthly creative or visibility support if an ongoing cadence is appropriate.
- Scope custom software as a separate project when a real workflow problem justifies it.

Make clear that the client can choose the step that fits. Do not force a software upsell or suggest that a package automatically includes software. Keep the copy honest about what is listed as a founder plan versus what is currently confirmed.

### 5. Work and proof

The project does not include verified client work or results. Do not label design explorations as client projects. Do not invent customer names, endorsements, reviews, logos, or numbers. If you need a visual portfolio area to demonstrate the craft, create a clearly labeled “Concept studies” or “Sample directions” section that uses original sample assets and states that they are not client work. Prefer a small, carefully art-directed set of examples over a long gallery.

Make it easy for the founders to replace concept work with real work later, but do not build a complex CMS. If there is no trustworthy work sample worth showing, use the space to explain the process and the standard of care instead.

### 6. Process

Describe a short and credible sequence: discuss the need, agree on scope and price, make the work, review it, and hand it over. Use language that makes approvals and client ownership clear. Do not guarantee a turnaround time or include a payment schedule unless the founders confirm it. Make it explicit that a custom software project begins with a scope, not a vague promise to build anything.

### 7. Pricing

If you retain the prices, make the currency clear as Kenyan shillings (KES), identify them as founder-planned rates that need confirmation, and distinguish a starting estimate from a quote. Keep any founding-pilot offer out of the page unless the founders confirm that the offer is still available. Avoid a dense comparison table on mobile. Make the next step “confirm the current scope and price,” not “buy now,” unless a real checkout exists.

### 8. About the founders

Introduce the founders and their actual listed roles. Use names and role descriptions from the project files. Do not invent biographies, credentials, years of experience, client history, or personal photos. If no suitable portrait is supplied, use a deliberate typographic treatment or original graphic rather than stock headshots.

### 9. FAQ

Answer the questions that block a serious inquiry: what services are available, how the client chooses a starting point, what happens before software work, whether the prices are current, and who owns the delivered files and data. Keep each answer specific and short. Do not promise security certifications, legal outcomes, guaranteed sales, or support terms that are not in the source material.

### 10. Final CTA and footer

Close with a clear invitation to discuss a project. Repeat the same real contact action used above. Include only confirmed business details and working links. Keep social links out unless the founders provide the exact accounts. Make the `.example` placeholder impossible to mistake for a live contact.

## Visual direction

Use the existing design as the starting point, not a blank template. The current direction is editorial, warm, and tactile: an off-white paper ground, near-black type, a restrained rust accent, and muted green or olive details. The project uses Fraunces for display typography and DM Sans for body copy. Keep the logo and local font files in `website\assets\` if they still fit the design.

Build one coherent visual system. Define a small set of colors, type sizes, spacing values, border styles, image treatments, and interaction states. Use those choices consistently across every section. Keep text readable and give components room to breathe. Use a strong grid and align content edges. Make the page feel deliberately composed, not assembled from unrelated cards.

Make the contact-sheet idea useful rather than decorative. Frames can show a brand mark, poster layout, video still, website crop, and software workflow diagram as distinct stages of one project. Use original abstract examples or actual supplied assets. Use captions to clarify what each image represents. Never imply that a design is client work if it is not.

Avoid generic agency tropes: no purple-to-blue gradient wash, floating glass cards, random blobs, neon glows, oversized cursor effects, meaningless stats, endless pill buttons, fake dashboards, or stock-photo hero of people pointing at a laptop. Avoid visual effects that compete with the offer. A restrained, memorable composition with strong typography is better than a pile of effects.

## Motion and optional 3D

Use motion only when it helps visitors understand the connection between the services or makes a key interaction feel responsive. A small animated contact-sheet assembly, subtle depth shift, or a clear state change can work. Do not animate every card, add scroll-jacking, or make the page wait for an entrance animation before it can be read.

Three-dimensional motion is optional. Include it only if it supports the contact-sheet concept and does not slow the site or obscure the message. Prefer a small CSS 3D treatment or an existing lightweight asset over adding a large 3D library. Do not create a heavy WebGL scene for decoration. If a 3D effect is used, make it nonessential: the same content and navigation must work without it.

Respect `prefers-reduced-motion`. Provide a static version of each animated element, avoid continuous motion by default, and keep movement subtle. Motion must not flash, interfere with reading, or cause layout shifts. Avoid pointer-only effects so the page remains usable on touch screens and with keyboard input.

## Technical boundaries

The current website is a static HTML and CSS project. Keep it static unless a genuine requirement proves that a framework or backend is needed. Do not migrate the page to React, add a build tool, or add dependencies just to make the design look more modern. Do not add package files unless the implementation truly needs them.

Keep `website\index.html`, `website\styles.css`, and `website\assets\` in their current relationship so the relative paths continue to work. Use semantic HTML, well-named classes, and small amounts of JavaScript only for interactions that need it. If JavaScript is added, make the page content and navigation usable if the script fails. Do not inline large base64 images or load remote assets without a clear reason.

Use real local assets from the project when they fit. Do not overwrite or delete existing founder material. Do not move unrelated files. Keep any new images optimized and provide appropriate alternative text. Use decorative images with empty alt text. Avoid embedding text in images when the text can be real HTML.

Make links and buttons behave correctly. Use anchors for navigation and buttons for actions. Give controls visible focus styles. Ensure hover effects have a keyboard equivalent. Keep the document title, description, favicon or brand mark, and social preview metadata accurate. Do not add analytics or tracking by default.

## Responsive behavior

Design and check the page at a narrow phone width, a larger phone width, a tablet width, and a wide desktop width. Do not assume the desktop layout will shrink correctly on its own. Reflow multi-column sections into a clear mobile sequence. Keep headings from breaking into awkward one-word lines. Make buttons easy to tap, maintain readable line lengths, and prevent horizontal scrolling.

At phone widths, prioritize the offer, proof status, and CTA. Do not hide all service details behind a carousel. Do not rely on hover to reveal content. If the navigation collapses, make the menu state understandable to screen readers and keyboard users. Keep the order of content logical when the layout changes.

## Accessibility, performance, and search

Use semantic landmarks and a logical heading order. Add a skip link. Ensure text and controls meet WCAG 2.2 AA contrast expectations. Make every control reachable and operable with a keyboard. Use clear labels, descriptive link text, and visible focus indicators. Do not communicate status through color alone. Use reduced-motion support.

Keep the page fast on mobile connections. Compress images, use modern image formats when supported with a sensible fallback, specify image dimensions, and load below-the-fold media lazily. Do not lazy-load the main hero image if one is used. Keep font loading local and restrained. Avoid unnecessary third-party scripts and large libraries. Prefer stable layouts that do not jump as assets load.

Use a page title and meta description that describe Verve&Co's actual services and Nakuru location. Add useful Open Graph metadata with real project imagery if available. Use local business structured data only when every required detail is confirmed. Do not invent an address, phone number, opening hours, or service area. Do not stuff the page with repeated keywords.

## QA requirements

Before finishing, inspect the edited files and check the site as a visitor would. Confirm that:

- The site loads from `website\index.html` with all local styles, fonts, and images.
- The navigation, section links, and every CTA go to a valid destination.
- No `.example` contact is presented as a real contact.
- The core offer and location are clear on the first screen.
- Service details, process, ownership, and pricing caveats are understandable.
- No invented reviews, clients, results, figures, or guarantees appear.
- The layout works at phone, tablet, and desktop widths without horizontal overflow.
- Keyboard focus is visible and all controls work without a mouse.
- Reduced-motion settings remove or reduce nonessential animation.
- The browser console has no errors, and the page does not depend on a broken external asset.

Run the lightest checks available in the project. Do not claim that you ran a browser test if you did not. If a check cannot run in AI Studio, say which check remains. Fix any defect caused by your changes before calling the work complete.

## What to deliver

Make the working changes in the existing project files. Do not stop after producing a plan, mood board, isolated HTML snippet, or screenshot. Keep the implementation small enough for the founders to maintain.

When you finish, report:

1. What you changed and where.
2. Which contact details, prices, offers, or founder decisions still need confirmation.
3. Which checks you ran and any checks you could not run.
4. Any new assets or dependencies, with a short reason for each.

The finished site should feel like Verve&Co: clear, locally grounded, visually distinctive, careful about facts, and easy for a potential client to act on. It should show strong design and engineering through the quality of the work, not through exaggerated claims or decorative complexity.
