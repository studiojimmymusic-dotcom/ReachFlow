# ReachFlow MVP Implementation Plan

## Decisions locked

| Topic | Choice |
| --- | --- |
| Email identity | Shared platform Resend account; From via env (default `James <james@usefelar.com>`). Prefer sending subdomain e.g. `outreach.usefelar.com` for reputation. |
| Discovery | EasyApi email scrapers **and** profile-first Apify actors. |
| Replies | Resend Receiving (`email.received`) + Receiving API; thread into conversations. |

## Stack

- Next.js App Router, TypeScript, Tailwind, shadcn-style UI
- Supabase Auth + Postgres + RLS
- Inngest for durable workflows
- OpenAI (`OPENAI_MODEL`, default `gpt-4o`)
- Apify discovery providers
- Resend send + webhooks + inbound
- Vercel hosting

## Domain chain

`Workspace → Campaign → DiscoveryRun → Prospect + ProspectContact → CampaignProspect → Message → OutboundJob → MessageEvent / Conversation`

## Milestones

- **M0** Foundation (auth, schema, Inngest, env)
- **M1** Campaigns
- **M2** Discovery
- **M3** AI qualify + prospect review
- **M4** Message generate/review/approve
- **M5** Outbox + Resend + inbound replies
- **M6** Analytics + E2E polish

## Success test

Sign up → create campaign → discover YouTube+TikTok → qualify → select → generate emails → approve → launch → Resend sends → statuses + replies → dashboard.

## Non-goals

Mobile, WhatsApp, social DMs, billing, teams, Serper, AI learning, CRM.
