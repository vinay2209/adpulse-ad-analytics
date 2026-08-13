# AdPulse — Ad Click & Lead Analytics

AdPulse is a self-hosted dashboard for tracking ad clicks and the leads they
generate, across any ad platform (Google, Meta, TikTok, LinkedIn, or a direct
link). It's built as a small, real ingestion pipeline — not just a mock
dashboard: every click is logged through a redirect endpoint, leads are
attributed back to the exact ad, and the dashboard aggregates it all in
Postgres.

Loosely inspired by [Zepto's ads-analytics engineering writeup](https://blog.zepto.com/a-billion-events-a-day-how-we-built-ads-analytics-that-actually-works-c28904bbf8de) —
same event-driven shape (impression/click/lead events → aggregated stats),
scaled down to run entirely on free-tier infrastructure.

## What it does

- **Click tracking** — every ad gets a unique link (`/r/<ad_id>`). Use it as
  the ad's destination URL in Google Ads / Meta Ads Manager / etc. AdPulse
  logs the click, then 302-redirects the visitor to your real landing page.
- **Impression tracking** — an optional 1×1 pixel endpoint
  (`/api/pixel/<ad_id>`) to embed wherever the creative is shown.
- **Lead attribution** — a public `POST /api/leads` endpoint your landing
  page calls on form submit, carrying the click id AdPulse appended to the
  redirect URL, so each lead is tied back to the ad that drove it.
- **Dashboard** — impressions, clicks, CTR, leads, conversion rate and
  revenue, per campaign and per ad, with a time series chart.
- **Multi-tenant by default** — every signup gets its own workspace (org).
  Data is isolated with Postgres Row Level Security, so this can be resold
  as a shared multi-customer product, not just redeployed per customer.
- **Demo data generator** — one click creates sample campaigns, ads, and
  three weeks of realistic click/lead activity, so the dashboard is never
  empty on a fresh install.

## Stack

Next.js 16 (App Router, TypeScript, Tailwind) + Supabase (Postgres, Auth, Row
Level Security). No separate backend service, no paid infrastructure.

## Local setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (free tier).
2. **Run the schema** — open the SQL Editor in your Supabase project and run
   the contents of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
3. **Copy env vars** — in Supabase, go to Project Settings → API and copy the
   Project URL, `anon public` key, and `service_role` key into a `.env.local`
   file (see [`.env.example`](.env.example)).
4. **Install & run**:

   ```bash
   npm install
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000), sign up, and click
   **Generate demo data** from the empty-state screen or Settings page.

## Deploying for free

1. Push this repo to GitHub (see below).
2. Import it into [Vercel](https://vercel.com) (free Hobby tier) — "New
   Project" → select the repo.
3. Add the three environment variables from `.env.local` in the Vercel
   project settings.
4. Deploy. Vercel builds and hosts the app on a free `*.vercel.app` domain.

Supabase's free tier (500MB database, 50k monthly active users) and Vercel's
free Hobby tier are both sufficient for a small-to-mid volume ad campaign
operation. No credit card required for either to get started.

## Using it with real campaigns

See the **Integration** section in the app's Settings page after logging in
— it shows your live tracking-URL, pixel, and lead-capture snippets with
your actual deployed domain filled in. Short version:

1. Create a campaign and an ad, with the ad's real destination URL.
2. Copy the ad's tracking URL and use it as the "Final URL" in your ad
   platform.
3. On your landing page, read `adpulse_ad` and `adpulse_sid` from the query
   string and send them along with your lead form submission to
   `POST /api/leads`.

## Reselling / white-labeling this product

- Each signup is isolated to its own workspace (org) via Postgres RLS — one
  deployment can serve many customers, each seeing only their own data.
- Rename the product in `src/app/layout.tsx` (page title), `src/app/page.tsx`
  (landing page), and the sidebar in `src/components/Sidebar.tsx` /
  `src/app/dashboard/layout.tsx` to your own brand.
- There's no license-gate or payment wall built in — add one (e.g. Stripe
  Checkout + a `plan` column on `orgs`) if you intend to charge for signups.

## Project structure

```
src/app/                # Pages, layouts, API routes (App Router)
  r/[adId]/route.ts      # Click tracking + redirect
  api/pixel/[adId]/      # Impression pixel
  api/leads/              # Public lead capture (CORS-enabled)
  api/seed/                # Demo data generator (authenticated)
  dashboard/                # Overview, campaigns, leads, settings
src/lib/supabase/       # Browser / server / admin Supabase clients
src/lib/demoData.ts     # Synthetic event generator
supabase/migrations/    # Database schema, RLS policies, aggregation RPCs
```
