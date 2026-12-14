# Tender.AI

Private tender marketplace that connects institutions (hospitals, colleges, corporates) with verified vendors. Institutions post RFQs, vendors submit blind bids, and every step stays audit-ready.

**Live site:** https://usetenderai.com

## Tech stack

- Vite + React + TypeScript
- Tailwind CSS and shadcn/ui
- Supabase backend (Edge Functions in `supabase/functions`: `contact`, `rfq`, `vendor-apply`, `plans`, `payments`)
- Hosted on Vercel (free Hobby plan)

## Pages

`/` home · `/institutions` · `/vendors` · `/how-it-works` · `/verification` · `/pricing` · `/contact`

## Run locally

```sh
npm install
cp .env.example .env   # then fill in the Supabase values
npm run dev            # http://localhost:8080
```

## Build

```sh
npm run build          # output in dist/
```

## Environment variables

Set these in Vercel (Project → Settings → Environment Variables) and in a local `.env` file. The `.env` file is not committed.

| Name | What it is |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PROJECT_ID` | Supabase project id |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase public (anon) key |

## Deployment

Vercel builds with `npm run build` and serves `dist/`. `vercel.json` sends every route to `index.html`, so links like `/pricing` work on refresh.
