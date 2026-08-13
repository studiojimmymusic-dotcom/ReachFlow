# ReachFlow

AI-powered prospect discovery and multichannel outreach. MVP focuses on the email workflow with architecture ready for WhatsApp (Sent.dm) and social DMs (Zernio).

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- Supabase Auth + Postgres + RLS
- Inngest (discovery, AI, outbound queue, inbound)
- Apify discovery providers
- OpenAI
- Resend (send + webhooks + inbound replies)

## Setup

1. Copy `.env.example` to `.env.local` and fill required keys.
2. Create a Supabase project and run `supabase/migrations/20260813000000_init.sql` (SQL editor or CLI).
3. Verify your sending domain in Resend; set `RESEND_FROM_EMAIL` / `RESEND_FROM_NAME`.
4. Configure Resend Receiving (managed `*.resend.app` or custom MX) into `RESEND_INBOUND_DOMAIN`.
5. Point Resend webhooks to `https://YOUR_DOMAIN/api/webhooks/resend`.
6. Install and run:

```bash
npm install
npm run dev
```

In another terminal (for local jobs):

```bash
npx inngest-cli@latest dev
```

## Scripts

- `npm run dev` — Next.js
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript
- `npm test` — Vitest unit tests

## Core workflow

Sign up → create campaign → find prospects (YouTube + TikTok) → review/select → generate emails → approve → launch → Resend sends → delivery + reply tracking.

See [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).
