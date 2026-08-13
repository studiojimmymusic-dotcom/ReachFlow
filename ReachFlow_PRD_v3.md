**Version:** 3.0

**Author:** Studio Jimmy

**Date:** July 2026

**Status:** Draft

**Platforms:** Web App + Mobile App (iOS & Android)

**Channels:** Email + WhatsApp + Instagram + X (Twitter) + Facebook + Telegram DMs — all Phase 1

**MVP Target:** 10 weeks (extended from 8 to absorb the social layer)

---

## What Changed in v3.0

- **Zernio API** replaces the old "Phase 3 — Social DMs (Future)" placeholder. Full multichannel outreach — not just email + WhatsApp — now ships in the **Phase 1 MVP**.
- **Sent.dm stays** as the WhatsApp provider. Zernio is *not* used for WhatsApp — it's used purely for the new social channels, so the WhatsApp integration you already speced doesn't change.
- **New channels added:** Instagram DMs, X (Twitter) DMs, Facebook DMs, Telegram DMs — all via one Zernio integration.
- **TikTok is dropped entirely.** Zernio supports TikTok for *posting/scheduling* only — not DMs — and outreach is the whole point of ReachFlow, so it doesn't earn a place on the roadmap anymore, even as a future phase.
- Campaign wizard, prospect discovery, message generation, review screens, unified inbox, dashboard, pricing, and risks are all updated below to reflect six channels instead of two.

---

## Table of Contents

1. Overview
2. Problem Statement
3. Target Users
4. Platforms
5. Outreach Channels
6. Email Infrastructure
7. WhatsApp via Sent.dm
8. Social DMs via Zernio
9. Core Features
10. User Flow
11. Key Screens & UX Notes
12. Tech Stack
13. Running Costs
14. Pricing Model
15. Risks & Mitigations
16. Build Roadmap
17. Success Metrics

---

## 1. Overview

**ReachFlow** is an AI-powered cold outreach platform — available on web and mobile — that helps creators, freelancers, and small business owners find prospects, generate hyper-personalized messages, and send them at scale across **six channels**: Email, WhatsApp, Instagram, X, Facebook, and Telegram.

The core loop:

> Define your target → AI finds prospects across platforms → AI writes personal messages per channel → You review & approve → ReachFlow sends → Replies land in one inbox
>

Built specifically with the African creator market in mind, ReachFlow combines WhatsApp — the dominant business channel across Nigeria, Ghana, Kenya, and South Africa — with the social platforms where creators, artists, and brands actually live and reply: Instagram and X first, Facebook and Telegram right behind. No other outreach tool covers this combination out of the box.

---

## 2. Problem Statement

Cold outreach is one of the highest-ROI growth channels for independent creators and small businesses — but it's broken in three fundamental ways:

### Pain Point 1 — Finding Prospects

There is no simple tool that lets a music producer say "find me 30 Afrobeats artists in Lagos" or a freelancer say "find me 50 fashion boutiques in Abuja" and get back real people with real contact points — email, phone, Instagram, X — ready to message.

### Pain Point 2 — Generic Messages, Wrong Channel

Most outreach tools send the same templated blast, and almost all of them are email-only. An artist who never checks email but replies to every Instagram DM within the hour is invisible to those tools.

### Pain Point 3 — Manual Execution Across Too Many Apps

Even with a great message, manually sending outreach across email, WhatsApp, Instagram, X, Facebook, and Telegram — and then checking six different inboxes for replies — is unsustainable past day two.

**ReachFlow solves all three** by combining AI-powered prospect discovery, genuinely personalized message generation per channel, and automated delivery across every channel a prospect actually uses — on both web and mobile.

---

## 3. Target Users

*(unchanged from v2.0)*

### Primary Persona — MVP Focus

**The Independent Creator / Music Producer**

- Has a skill or service to sell (beats, production, creative services)
- Knows who their customer is (artists, labels, brands)
- Struggles to reach them consistently at scale
- Lives primarily on their phone — needs a mobile-first experience
- Based in African markets where WhatsApp dominates business communication, but whose prospects (artists, influencers) often reply faster on Instagram or X than anywhere else

### Secondary Personas

| Persona | Use Case |
| --- | --- |
| Music Producers | Pitch beats and production services to artists, labels, sync libraries |
| Freelancers & Creatives | Designers, videographers, photographers pitching to brands |
| Small Business Owners | Local service providers (accountants, caterers, consultants) finding B2B clients |
| Sales & BD Professionals | Individuals prospecting without needing enterprise CRM pricing |

---

## 4. Platforms

Unchanged architecture — web (Next.js 15) + mobile (React Native/Expo), shared Supabase backend, Supabase Realtime for cross-platform reply sync. See v2.0 for full breakdown; nothing here changes with the new channels.

---

## 5. Outreach Channels

ReachFlow MVP now launches with **six channels**, all available on web and mobile, selectable per campaign or combined.

| Channel | Provider | Status |
| --- | --- | --- |
| Email | Resend + Cloudflare Email Routing | Phase 1 (unchanged) |
| WhatsApp | Sent.dm (official Meta API) | Phase 1 (unchanged) |
| Instagram DM | Zernio | **New — Phase 1** |
| X (Twitter) DM | Zernio | **New — Phase 1** |
| Facebook DM | Zernio | **New — Phase 1** |
| Telegram DM | Zernio | **New — Phase 1** |
| ~~TikTok~~ | — | **Dropped.** Zernio only supports TikTok for posting, not DMs. Not worth a partial integration for an outreach product. |

> **The Multichannel Moat:** Most outreach tools do email. A few do WhatsApp. None combine WhatsApp with a genuinely unified Instagram + X + Facebook + Telegram DM layer, on mobile, out of the box. That combination — for the African creative and SME market specifically — is what makes ReachFlow hard to copy.

---

## 6. Email Infrastructure

Unchanged from v2.0 — Resend for sending, Cloudflare Email Routing + Supabase Edge Functions for inbound replies, `username@reachflowai.com` provisioned on upgrade. See prior PRD for the full flow diagram and cost breakdown; nothing here changes.

---

## 7. WhatsApp via Sent.dm

Unchanged from v2.0. Sent.dm remains the WhatsApp provider — official Meta Business API, zero ban risk, automatic SMS fallback, template-based first contact, 24-hour freeform window after reply, shared multi-tenant sender for MVP with optional dedicated numbers on Agency tier.

---

## 8. Social DMs via Zernio

### What is Zernio?

Zernio is a unified social media and messaging API covering DMs, comments, publishing, and analytics across 15 platforms through one bearer-token integration. For ReachFlow's purposes, the relevant piece is its **DMs API**, which sends and receives direct messages across seven platforms: Instagram, Facebook, X (Twitter), Telegram, WhatsApp, Bluesky, and Reddit. ReachFlow uses it for four of those — **Instagram, X, Facebook, and Telegram** — since WhatsApp stays on Sent.dm and Bluesky/Reddit aren't priority channels for this market yet.

Zernio also ships an official MCP server with 280+ tools, which is a nice-to-have for your own build workflow — Cursor or Codex can drive test sends and account connections directly during development without you hand-writing every API call.

### Why Zernio over building four separate integrations

Each platform (Meta/Instagram, Meta/Facebook, X, Telegram) normally requires its own developer app registration, its own OAuth flow, its own scopes review, and its own rate-limit handling. Meta's app review process alone can take weeks and bounce back with follow-up questions. Zernio absorbs all of that behind one API key and one OAuth flow per user, which is exactly the "couldn't deal with the API thingy" problem you ran into before — solved.

### Connection Model — Per-User OAuth

Unlike WhatsApp (where ReachFlow uses a shared Sent.dm sender), Instagram, X, Facebook, and Telegram DMs are inherently tied to the sender's own identity — a prospect needs to see a real account behind the DM, and platforms flag anonymous/pooled sending as spam far more aggressively than WhatsApp Business templates allow for. So the model is:

1. User connects their own Instagram / X / Facebook / Telegram account via Zernio's one-click OAuth (no developer app needed on the user's end).
2. Zernio stores the connection; ReachFlow references it by account ID for every send.
3. Each connected account is billed to ReachFlow's Zernio account under the platform's graduated pay-per-account pricing (see Running Costs).

> **Assumption flagged:** This PRD assumes users message prospects from their *own* social accounts (their brand's real Instagram/X presence), not from a shared ReachFlow-owned account pool. This is safer for deliverability and matches how a producer or SME would actually want to show up — but it does mean onboarding includes a "connect your accounts" step per channel, similar to the existing Gmail OAuth step for email.

### Platform-Specific Constraints

| Platform | First-Contact Rule | Notes |
| --- | --- | --- |
| Instagram | Business messaging window rules apply, similar in spirit to WhatsApp templates | Meta enforces messaging policies; cold first-contact DMs must stay within platform guidelines |
| X (Twitter) | No template requirement, but sends are metered | X passes through its own per-request API costs via Zernio at cost — reads, writes, and DM sends are billed separately from the account fee |
| Facebook | Same Business messaging rules as Instagram (both Meta) | Shared policy surface with Instagram since both run through Meta's Business Messaging APIs |
| Telegram | No formal template requirement | Most permissive of the four for first-contact messaging |

### Prospect Handle Discovery

Largely easier than WhatsApp number discovery, since social handles are usually public:

- **AI Discovery (Primary):** AI searches public bios, Linktree pages, and cross-linked profiles to resolve a prospect's Instagram, X, Facebook, and Telegram handles.
- **Manual Input (Fallback):** User can add or correct a handle in the prospect review screen, same as the WhatsApp manual-number fallback.

### Message Generation Per Channel

- **Instagram / Facebook:** AI-written freeform DM, personalized per prospect, subject to Meta's business messaging policies for first contact.
- **X:** AI-written freeform DM, respecting X's DM character constraints.
- **Telegram:** AI-written freeform DM, most flexible of the four.

Dual/multi-channel campaigns show a tab per selected channel on each prospect card, same pattern as the existing Email/WhatsApp tabs.

---

## 9. Core Features

### MVP — Phase 1 (Web + Mobile)

### A. Campaign Setup

User defines:

- **Target niche** (e.g. "R&B artists", "fashion boutiques", "real estate agents")
- **Location** (city, country, or global)
- **Channel(s)** — Email / WhatsApp / Instagram / X / Facebook / Telegram, any combination
- **Daily send volume** (e.g. 30 per day, per channel)
- **Pitch brief** — used by AI to frame each message, adapted per channel's tone conventions

Full wizard on web (channel picker now shows six toggles instead of two). Simplified 2-step quick-launch on mobile defaults to the user's most-connected channels.

### B. AI Prospect Discovery

AI searches for matching prospects and surfaces, per prospect:

- Name
- Email address (where publicly available)
- Phone number + WhatsApp status (via Sent.dm channel detection)
- Instagram / X / Facebook / Telegram handles (via Zernio-connected discovery)
- AI confidence score per contact point

Nothing sends until the user approves. Available on web (table view, now with per-channel columns) and mobile (card view).

### C. AI Message Generation

- **Email:** Fully freeform, AI-written personalized email per prospect.
- **WhatsApp:** AI fills personalized variable slots into Sent.dm-approved templates.
- **Instagram / Facebook / X / Telegram:** AI-written freeform DM per prospect, tone and length adapted to each platform's conventions (e.g. shorter and punchier for X, warmer and longer-form fine for Telegram).

### D. Review & Edit

- **Web:** Card-by-card layout, one tab per selected channel. Edit inline, regenerate, or skip.
- **Mobile:** Swipe-based approve/skip, tap to edit any message before approving.

Nothing sends until the user hits the final "Launch Campaign" confirmation.

### E. Automated Delivery

- **Email:** Sent via Resend, staggered over hours.
- **WhatsApp:** Sent via Sent.dm with built-in rate limiting.
- **Instagram / X / Facebook / Telegram:** Sent via Zernio, respecting each platform's own rate limits and Meta's business messaging windows where applicable.

### F. Unified Replies Inbox

All replies — from all six channels — land in one inbox, accessible on web and mobile. Each thread shows the channel badge, campaign origin, original message, and full reply history. Mobile push notifications fire on every new reply, regardless of channel.

### G. Campaign Dashboard

Live stats per campaign, broken down by channel:

- **Email:** Sent, delivered, opened, clicked, replied, bounced
- **WhatsApp:** Sent, delivered, read, replied
- **Instagram / X / Facebook / Telegram:** Sent, delivered (where the platform exposes it), replied

Users can mark prospect status: Replied / Interested / Converted / Not Interested, across any channel.

---

### Phase 2 — Growth (unchanged intent, updated scope)

- Follow-up sequences across all six channels
- Dedicated WhatsApp numbers (Agency tier)
- Advanced analytics with CSV export, per-channel breakdowns
- User-created template library (now spanning all channels, not just WhatsApp)
- AI reply response suggestions
- Outlook email support
- Referral program
- Team/agency seats and shared inbox

### Phase 3 — Scale

- Reply Intelligence — AI classifies sentiment and suggests smart responses, across all six channels
- CRM integrations (HubSpot, Notion, Airtable)
- ReachFlow API for developers/white-label partners
- White-label offering (Agency plan)
- Mobile widget for quick-reply from lock screen

*(TikTok has been removed from this roadmap entirely — see "What Changed in v3.0" above.)*

---

## 10. User Flow

### Step 1 — Sign Up & Onboarding

Unchanged. Short onboarding primes AI personalization.

**Free trial:** 50 email sends (via own Gmail), 10 WhatsApp messages, 10 social DMs across any connected channel, 14 days.

### Step 2 — Connect Channels

- **Email — Free tier:** Connect Gmail via OAuth. **Paid tier:** `username@reachflowai.com` auto-provisioned.
- **WhatsApp:** Available to all paid users via ReachFlow's shared Sent.dm profile — no setup required.
- **Instagram / X / Facebook / Telegram:** One-click OAuth per platform via Zernio — no developer app needed, user connects their own account(s) for as many of the four as they want to use.

### Step 3 — Create a Campaign

Set niche, location, channel(s), daily volume, and pitch brief. Full wizard on web; simplified quick-launch on mobile.

### Step 4 — AI Discovers Prospects

AI surfaces 30–100 prospects with contact points across every selected channel. User reviews on web (table) or mobile (swipe cards), adds missing handles/numbers manually, approves the batch.

### Step 5 — Review AI Messages

Card-by-card review, one tab per selected channel per prospect. Edit, regenerate, or skip. Approve all when satisfied.

### Step 6 — Schedule & Launch

Choose send time. Emails stagger over hours; WhatsApp and social DMs space out within each platform's own rate limits. Mobile users get a push notification when sending begins.

### Step 7 — Track & Respond

Dashboard shows live stats by channel. Replies inbox aggregates all six channels. Push notification fires on every new reply.

---

## 11. Key Screens & UX Notes

Same layouts as v2.0 (Dashboard, Campaign Wizard, Prospect Review, Message Review, Unified Inbox, Analytics — web; Home, Replies Inbox, Campaign Live View, Swipe Review — mobile), with these updates:

- **Campaign Wizard — Target step:** channel toggle now shows six options instead of two, with a small "connected / not connected" indicator per social platform so users know which need OAuth first.
- **Prospect Review Screen (web):** table now has a column per selected channel (✓ found / — not found / ✏ manual) instead of just Email + Phone + WhatsApp.
- **Message Review Screen:** one tab per selected channel per prospect card, not just Email/WhatsApp.
- **Unified Replies Inbox:** channel badges expand to ✉ Email / 💬 WhatsApp / 📷 Instagram / ✕ X / 👍 Facebook / ✈ Telegram.

---

## 12. Tech Stack

### Web Frontend, Mobile App, Backend & Data

Unchanged from v2.0 — Next.js 15 + Tailwind (web), React Native + Expo + NativeWind (mobile), Supabase (Postgres, Auth, Realtime, Edge Functions), Vercel Cron for background jobs.

### AI & Messaging (updated)

| Layer | Technology | Notes |
| --- | --- | --- |
| AI / LLM | Claude API (claude-sonnet-4-6) | Prospect profile reading + personalized message generation per channel |
| Prospect Discovery | Serper API + custom scraping | Google search results + bio-link scraping for contact info, phone numbers, and social handles |
| Email Sending | Resend (`reachflowai.com` domain) | Unchanged |
| Email Receiving | Cloudflare Email Routing + webhook | Unchanged |
| WhatsApp + SMS | Sent.dm API (`@sentdm/sentdm` SDK) | Unchanged |
| **Social DMs** | **Zernio API** | **New.** Instagram, X, Facebook, Telegram — unified DM send/receive, OAuth account connection, webhook-based inbound message delivery into the same reply pipeline as email/WhatsApp |

### Payments & Deployment

Unchanged — Stripe (global) + Flutterwave (Africa), Vercel (web hosting).

---

## 13. Running Costs

Platform infrastructure costs at early scale (MVP → Month 3, under 100 paid users). Email, Supabase, Vercel, Claude API, Serper, and domain costs are unchanged from v2.0 — see that section for those line items. New/changed line items only:

| Service | Purpose | Cost |
| --- | --- | --- |
| Sent.dm — WhatsApp/SMS | Unchanged | ~$0.005–0.015/message |
| **Zernio — connected social accounts** | **Instagram/X/Facebook/Telegram account connections** | **First 2 accounts free, then $6/mo (accounts 3–10), $3/mo (11–100), $1/mo (101–2,000), graduated** |
| **X pass-through** | **X API reads/writes/DM sends, billed at X's exact rate through Zernio, no markup** | **~$0.005 read / $0.010 write / $0.015 per DM send** |

**Worked example at Month 3 target (50 paying users):** assuming an average of 2 connected social accounts per active user (e.g. Instagram + X), that's ~100 connected accounts platform-wide: first 2 free, next 8 at $6 = $48, next 90 at $3 = $270. **Zernio account cost ≈ $318/month**, plus X per-send fees layered on top of actual DM volume (budget ~$0.015 × expected X DM sends/month).

**Worked example at Month 6 target (250 paying users, same 2-account average):** ~500 connected accounts: first 2 free, next 8 at $6 = $48, next 90 at $3 = $270, next 400 at $1 = $400. **Zernio account cost ≈ $718/month.**

Revised total infra at Month 3: roughly **$160 (v2.0 baseline) + $318 (Zernio, worst case all users on 2 channels) ≈ $480/month**, though realistically not every user connects social channels immediately, so actual early cost will land lower. This should be tracked monthly against MRR just like Sent.dm cost already is.

---

## 14. Pricing Model

Usage-based subscription tiers, updated to reflect the added channels. Social DM volume is metered similarly to WhatsApp, since Zernio's per-account cost and X's per-send cost are real marginal costs that scale with usage.

| Feature | Starter — $19/mo | Pro — $59/mo ⭐ | Agency — $169/mo |
| --- | --- | --- | --- |
| Email outreaches/mo | 300 | 1,000 | 5,000 |
| WhatsApp messages/mo | 100 | 500 | 2,000 |
| Social DMs/mo (IG+X+FB+Telegram combined) | 100 | 500 | 2,000 |
| Connected social accounts | Up to 2 | Up to 4 | Unlimited |
| `@reachflowai.com` address | ✓ | ✓ | ✓ |
| Dedicated WhatsApp number | — | — | ✓ |
| Web + Mobile app | ✓ | ✓ | ✓ |
| Active campaigns | 1 | 5 | Unlimited |
| Follow-up sequences | — | ✓ | ✓ |
| Analytics & export | Basic | Full | Full |
| Team seats | — | — | 3 |
| API access | — | — | ✓ |

Pro and Agency prices increased slightly from v2.0 ($49 → $59, $149 → $169) to absorb the Zernio per-account cost and X pass-through fees, while keeping Starter flat since it caps social accounts at 2 (which stays inside Zernio's free tier).

### Free Trial

Unchanged — 14 days, 50 email sends via own Gmail, 10 WhatsApp messages, plus 10 social DMs across any connected channel.

---

## 15. Risks & Mitigations

All v2.0 risks (email deliverability, legal compliance, WhatsApp template delays, WhatsApp number discovery rate, mobile App Store approval, Sent.dm cost at scale, Cloudflare reliability) carry over unchanged. New risks introduced by the social layer:

### 🔴 High — Platform Automation Policies (Instagram / Facebook / X)

**Risk:** Meta and X both actively police automated cold-DM behavior more aggressively than email or WhatsApp Business templates. Accounts can be rate-limited or restricted if outreach looks like spam.

**Mitigation:** Cap daily per-account send volume conservatively below platform thresholds, stagger sends, avoid identical message patterns across prospects, and clearly disclose in ToS that connected accounts are the user's own and subject to that platform's terms.

### 🟠 Medium — X Pass-Through Cost Unpredictability

**Risk:** X's per-request pricing is metered separately from the Zernio account fee, so heavy X usage can spike costs in a way that's harder to forecast than the flat per-account model.

**Mitigation:** Cap X DM sends explicitly per plan tier, monitor per-user X spend monthly, and consider pricing X sends slightly higher than other social channels if real usage data shows it's a margin drag.

### 🟠 Medium — Per-User OAuth Onboarding Friction

**Risk:** Requiring users to connect four separate social accounts (on top of email/WhatsApp) adds onboarding steps that could reduce trial-to-paid conversion.

**Mitigation:** Make social account connection optional and incremental — a user can launch a WhatsApp-only or email-only campaign on day one and add Instagram/X later. Don't gate the first campaign behind connecting all six channels.

---

## 16. Build Roadmap

### Phase 1 — MVP (Weeks 1–10, extended from 8)

*Goal: First paying user running a true multichannel campaign via web or mobile*

- [ ]  Auth + onboarding (web + mobile)
- [ ]  React Native + Expo app scaffold and navigation
- [ ]  Campaign creation wizard — six-channel selector (web full, mobile quick-launch)
- [ ]  AI prospect discovery (Serper + scraping, now resolving social handles too)
- [ ]  AI message generation (Claude API), per-channel tone adaptation
- [ ]  `@reachflowai.com` email addresses provisioned on upgrade
- [ ]  Cloudflare Email Routing + inbound webhook → Supabase
- [ ]  Sent.dm WhatsApp integration
- [ ]  Pre-approved WhatsApp template library (10–15 templates)
- [ ]  **Zernio integration — Instagram, X, Facebook, Telegram DM send/receive**
- [ ]  **Zernio OAuth account-connection flow (web + mobile)**
- [ ]  **Zernio inbound webhook → unified reply pipeline**
- [ ]  Unified replies inbox (web + mobile), six-channel badges
- [ ]  Push notifications (mobile — new replies, any channel)
- [ ]  Campaign dashboard with live per-channel stats (web + mobile)
- [ ]  Stripe + Flutterwave payments
- [ ]  App Store + Play Store submission and launch

### Phase 2 — Growth (Weeks 11–20)

Same as v2.0, scoped to all six channels: follow-up sequences, dedicated WhatsApp numbers, advanced analytics/export, cross-channel template library, AI reply suggestions, Outlook support, referral program, team/agency seats.

### Phase 3 — Scale (Weeks 21+)

Reply Intelligence across all channels, CRM integrations, ReachFlow API, white-label offering, mobile lock-screen widget. *(No TikTok — removed from scope entirely.)*

---

## 17. Success Metrics

Business and platform metrics (paying users, MRR, churn, mobile DAU/MAU) are unchanged from v2.0. Performance metrics expand to cover the new channels:

| Metric | Month 3 Target | Month 6 Target |
| --- | --- | --- |
| Email Open Rate (avg) | > 30% | > 35% |
| WhatsApp Read Rate (avg) | > 70% | > 75% |
| Instagram/Facebook DM Reply Rate | > 15% | > 20% |
| X DM Reply Rate | > 10% | > 15% |
| Telegram DM Reply Rate | > 15% | > 20% |
| Overall Reply Rate (all channels blended) | > 10% | > 15% |
| Email Bounce Rate | < 5% | < 3% |

### North Star Metrics

**→ Replies generated per campaign** (unchanged — still the core value signal, now measured across six channels instead of two)

**→ % of campaigns using 3+ channels** — a new metric worth tracking from launch, since multichannel usage is the actual differentiator over every email-only or WhatsApp-only competitor. If most users only ever turn on one channel, the Zernio investment isn't paying for itself and the roadmap should be revisited.

**→ 40%+ of active users open the mobile app daily** (unchanged)

---

*ReachFlow PRD v3.0 — Studio Jimmy, July 2026*

*Platforms: Web (Next.js 15) + Mobile (React Native / Expo)*

*Channels: Email (Resend + Cloudflare) + WhatsApp (Sent.dm) + Instagram/X/Facebook/Telegram (Zernio)*

*Built with Claude*
