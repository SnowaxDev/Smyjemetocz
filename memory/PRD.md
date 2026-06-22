# smyjemeto.cz — PRD

## Original problem statement
> vytvor web smyjemeto.cz drze se vsech mvp blueprints promtu od idei, design , vizi , praoaavidel a zasad . udelej ready sync web ktery bude konverzovat!

User uploaded three Czech blueprint markdown files (MVP master prompt, UI/motion stack, web blueprint) + a Stitch zip with synchronized HTML mockups for six pages. Brand DNA = VODA / KULATOST / POHYB. Conversion goal = bezplatný posudek lead.

## Stack
- Frontend: React 19 (CRA + craco), Tailwind 3, Framer Motion, lucide-react, shadcn/ui, sonner
- Backend: FastAPI + Motor (MongoDB) + Resend (email)
- DB: MongoDB via MONGO_URL/DB_NAME

## User personas
1. Homeowner in Dvůr Králové area researching cleaning service (mobile-first).
2. Returning visitor sending photo via WhatsApp.
3. Business owner / facility manager.

## User choices (Dec 2025)
- Placeholders for contact info (phone, email, IČO).
- Resend integration enabled (key supplied).
- Placeholder Unsplash images.
- Current Emergent stack (React + FastAPI + Mongo) — per blueprint adaptation.
- WhatsApp FAB visible on all pages.

## Core requirements
- 6 pages: `/`, `/sluzby`, `/pred-a-po`, `/poptavka`, `/o-nas`, `/kontakt`
- Conversion form `/poptavka` -> POST `/api/lead` -> store + Resend notification + confirmation
- Anti-spam: honeypot (`website` field) + `started_at` timing trap
- SVG wave dividers, Framer Motion blur-fade, custom Before/After slider, bubbles in hero
- Czech copy, full diakritika

## Implemented (P0 — Dec 2025)
- Backend `/api/health`, `/api/lead` (POST), `/api/leads` (GET admin), `/api/` root
- Lead model: name?, phone*, email?, service (enum), city?, message?, consent*, honeypot, started_at
- Resend HTML email to business + confirmation to customer
- Frontend full multi-page site with custom BeforeAfter slider, WhatsApp FAB, sticky nav with mobile sheet, footer with IČO placeholder, FAQ accordion, services grid, portfolio with filters + lightbox, GDPR consent checkbox, success screen with bubbles
- Brand tokens, Montserrat + Inter fonts

## Implemented (P1 — Dec 2025)
- JWT-based admin auth (single admin, seeded from env). bcrypt hashed.
- Admin dashboard: /admin/login, /admin (stats), /admin/leads (table + filter + drawer for status/notes/photos), /admin/portfolio (upload before/after)
- Photo upload on /poptavka (up to 5 photos, JPEG compressed client-side to ~1200px wide, stored as base64 in MongoDB)
- Admin uploaded portfolio merged with static defaults on /pred-a-po
- /gdpr static page (7 sections)
- Cookie banner with localStorage persistence
- SEO landing pages per city: /cisteni/:citySlug (8 cities pre-defined). Each emits LocalBusiness JSON-LD.
- Footer link to /gdpr

## Testing (iteration 1)
- Backend: 15/15 pytest passed (lead create, validation, honeypot, enums, sort)
- Frontend: 6/6 pages render, form e2e works, WhatsApp FAB present, mobile menu works
- 1 minor UI bug fixed: lightbox close z-index conflict on /pred-a-po

## P0 backlog
- Replace placeholder contact info (phone, email, IČO, opening hours) — user-supplied.
- Verify Resend sender domain (production domain instead of `onboarding@resend.dev`).
- Real before/after photos from past jobs.

## P1 backlog
- City-targeted SEO landing pages `/cisteni/[surface]-[city]`.
- Admin dashboard for leads (currently `/api/leads` is open GET).
- Cookie consent banner + Google Consent Mode v2.
- GA4 + Search Console.
- File upload for photos in poptavka form (currently message-only).
- `/gdpr` page text + cron for data retention.

## P2 backlog
- Headless CMS for services/portfolio.
- LocalBusiness JSON-LD structured data.
- Reviews/testimonials marquee.
- Rate-limiting on `/api/lead` (currently relies on honeypot + timing).

## Next tasks (immediate)
- Collect real contact info, IČO, hours from owner.
- Upload first batch of real before/after photos.
- Configure Resend verified sending domain.
