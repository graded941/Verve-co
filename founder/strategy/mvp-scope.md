<!-- /founder:mvp-scope · 2026-12-29 · input: Agency in Nakuru, Kenya for small businesses covering social media marketing (posters and video), branding, websites, and software development, built by co-founders covering all four skills with zero starting budget. -->

# MVP scope: zero-budget Nakuru agency launch system

Replaces the earlier USD paid-tool MVP with a strictly **KES 0 starting budget** setup tailored to Nakuru co-founders covering all four skills.

## 1. Service and feature triage

| Offer or internal tool | Category | Reasoning |
|------------------------|----------|-----------|
| 14-Day Digital Launch Pack (brand + site + Google Maps + 8 posters + 4 videos) | Must have | Fastest path to KES 22,000 to 35,000 cash in Week 1 without ad spend. |
| Creative & TikTok Growth Retainer (weekly posters + on-site video + site tweaks) | Must have | Builds predictable monthly KES cash flow after launch delivery. |
| Scoped SME Software Blueprint + Milestone Builds (booking/stock/M-Pesa) | Must have | Captures high-ticket software revenue without risking unbilled scope creep. |
| KES 0 Delivery Stack (Cloudflare Pages, Figma Free, CapCut/Resolve, WhatsApp Business) | Must have | Lets co-founders operate at 0 fixed monthly cash burn from Day 1. |
| M-Pesa Till / Pochi la Biashara + Paystack Payment Setup | Must have | Matches how 95%+ of Nakuru SMEs pay immediately on-site or via WhatsApp. |
| 2 Live Nakuru Showcase Demo Projects (1 clinic + 1 hardware/hotel concept) | Should have | Lets you show tangible proof on a phone during Kenyatta Avenue walk-ins. |
| Google Business Profile & Local SEO Checklist SOP | Should have | Delivers visible Map-pack wins within 14 days that owners brag about to peers. |
| Custom Client Web Portal / Dashboard for the Agency | Won't have | Nakuru owners prefer WhatsApp Business + simple Notion/Drive share links. |
| Physical Office Lease in Nakuru CBD | Won't have | Burns KES 15,000 to 40,000/month in rent before validating 5 paying retainers. |
| Paid Meta / TikTok / Google Ads for the Agency | Won't have | Zero starting budget; street walk-ins + WhatsApp audits convert cheaper locally. |
| Native Android / iOS Mobile Apps for Clients | Won't have | Mobile-responsive Next.js/PWA web apps cost 3x less and cover Kenyan SME needs. |
| Cinema Cameras, Gimbals, or Studio Lighting Purchases | Won't have | Modern smartphones + window daylight shoot crisp TikTok/Reels at KES 0. |
| Printing Services (Flyers, Banners, Signage) In-House | Won't have | Deliver print-ready PDFs and refer printing to local Nakuru print shops; avoid hardware capital. |
| Unlimited Custom Software Retainers | Won't have | Unbounded software bugs break co-founder capacity; keep custom code milestone-gated. |
| Enterprise ERP Rebuilds from Scratch | Won't have | Only build focused booking/inventory/M-Pesa portals until team revenue exceeds KES 500K/mo. |

## 2. MVP definition

A Nakuru business owner can view 2 live mobile examples on a co-founder's phone during a 10-minute shop visit, pay a 50% M-Pesa deposit, complete a 5-minute WhatsApp/Tally intake, and go live with a branded website, verified Google Maps pin, 8 posters, and 4 on-site TikTok/Reels videos within 14 days.

Core V1 pillars (5 total):
1. One-page studio mobile showcase site hosted free on Cloudflare Pages.
2. Standardized 14-Day Digital Launch Pack SOP (Day 1 shoot -> Day 5 site/brand -> Day 14 launch).
3. Monthly Creative Growth retainer cadence (monthly 45-min on-site shoot + weekly posters/videos).
4. Paid KES 10,000 Scoping Blueprint gate before any custom software coding begins.
5. KES 0 SaaS & M-Pesa operating stack.

## 3. Client onboarding flow

```
Step 1: Co-founder meets owner in Nakuru (or via TikTok/WhatsApp), sends 2-min phone audit + price card
Step 2: Owner pays 50% Launch Pack deposit via M-Pesa Till / Pochi / Paystack link
Step 3: Owner sends logo, price list, and M-Pesa details via 5-min Tally form or WhatsApp voice note
Step 4: Creative co-founder visits premises (45 mins) to shoot raw video clips; dev deploys staging site on Cloudflare Pages in 5 days
Step 5: Client approves assets via WhatsApp/Figma link, pays 50% balance, and goes live on Day 14
```

## 4. Technical and zero-budget operational stack

Checked tool policies and limits on 2026-12-29:

- **Website hosting:** [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) Free plan (**$0/mo**; **commercial use permitted**, unlimited static bandwidth, 500 builds/month, 100 custom domains, 100,000 Workers requests/day). Avoid Vercel Hobby because Vercel restricts Hobby strictly to non-commercial personal use. Client pays their own `.co.ke` domain (~KES 1,000 to 2,000/yr) directly.
- **Payments:** Safaricom **Lipa na M-Pesa Buy Goods Till** (KES 0 customer fee; merchant fee KES 0 <= KES 500, 0.55% capped at KES 200 above KES 500) or **Pochi la Biashara** initially for KES 0 setup, plus [Paystack Kenya](https://paystack.com) (`$0/mo` fixed, 1.5% M-Pesa / 2.9% local cards, T+2 settlement) once registered for online checkout links.
- **Design & video:** [Figma](https://www.figma.com/pricing/) Starter (**$0**, up to 3 team files + unlimited drafts), Canva Free (**$0**), DaVinci Resolve Free / CapCut (**$0**).
- **Code & backend databases (for custom SME software):** GitHub Free (**$0**), Cloudflare Pages + Workers Free (**$0**), Supabase or SQLite/Postgres free tiers (**$0** during MVP prototyping; client pays ~KES 1,500 to 3,000/mo VPS/cloud hosting at production launch).
- **Client ops & analytics:** WhatsApp Business (**$0**), [Tally](https://tally.so/pricing) Free (**$0**, unlimited forms/submissions), [Cal.com](https://cal.com/pricing) Individuals (**$0**, 1 user), [Notion](https://www.notion.com/pricing) Free (**$0**, 1 member workspace or external guest sharing), [PostHog](https://posthog.com/pricing) Free (**$0**, 1M events/mo).
- **Total V1 fixed studio software bill:** **KES 0/month**.

**Setup time (co-founder team working together):**
- Studio 1-page website + WhatsApp button + M-Pesa/Tally wiring: 2 days.
- 2 Nakuru concept showcase demos (1 Milimani Clinic site + 4 posters + 1 sample video; 1 Hardware/Hotel catalog demo): 4 days.
- 14-Day Sprint SOP + Software Blueprint PDF template + printed/PDF 1-page rate card: 1 day.
- **Total V1 launch build time:** 7 days.

## 5. What you are not building or offering yet, and why

1. **Physical Nakuru CBD office:** Looks prestigious to friends, drains KES 20,000+/month before revenue stabilizes. Meet clients at their own premises (where you also film video!) or cafes until monthly retainer MRR passes KES 250,000.
2. **Custom agency SaaS portal:** Over-engineered for 1 to 10 local SMEs. WhatsApp Business + clean Notion/Google Drive links work faster for Nakuru owners. Revisit at 15+ active retainers.
3. **In-house printing & outdoor signage:** Ties up cash in paper/ink/vendor credit. Deliver crisp print-ready CMYK PDFs and take zero inventory risk.
4. **Full custom ERPs for KES 30,000:** Destroys months of co-founder engineering time. Never code bespoke software below KES 120,000 without a paid KES 10,000 Scoping Blueprint first.
5. **Paid ads management retainers (handling client ad budgets):** Risky when client accounts get flagged or M-Pesa cards fail. Offer organic content + conversion websites first; layer ad setup only once organic funnels convert.

## 6. Launch criteria

**Must work on day 1:**
- Mobile-fast 1-page studio website live on Cloudflare Pages with Click-to-WhatsApp button.
- 2 complete Nakuru concept showcases loaded offline/online on co-founder smartphones.
- Clear 1-page KES rate card PDF saved on WhatsApp Business ready to forward on the spot.
- Working M-Pesa Pochi/Till or Paystack payment instructions + simple 1-page service agreement.
- Clear co-founder role split: 1 Lead Closer owning 20 street visits/week, plus Creative/Video, Brand/Web, and Software owners.

**Can stay rough on launch day:**
- Own custom `.co.ke` domain (can launch week 1 on a clean `.pages.dev` URL until first KES 22,000 pilot deposit pays KES 1,500 for your `.co.ke` domain!).
- Formal company website blog and automated email drips.

**One thing to test with the first 10 Nakuru prospects:**
Do clinic and SME owners say yes faster when you offer to shoot 1 free sample video on the spot or pitch the full KES 22,000 14-Day Launch Pack?
