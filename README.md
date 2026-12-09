# Sixth Sense AI

<p align="center"><img src="docs/brand/sixth-sense-ai-wordmark.svg" alt="Sixth Sense AI" width="380"></p>

**AI-powered social commerce — discover products through an infinite visual feed, with AI store assistants.**

[![Portfolio CI](https://github.com/Mudasir-Afaq-Bhat/Sixth-Sense-AI/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Mudasir-Afaq-Bhat/Sixth-Sense-AI/actions/workflows/ci.yml)

Sixth Sense AI is a social retail platform that blends a social feed with product discovery. Shoppers explore posts and products on a zoomable, infinitely navigable canvas; brands publish products and talk to customers through voice-enabled AI store assistants; and AI services tag content, personalise the feed and moderate images before they reach the community.

> This repository contains the application code. Production credentials, user data and provider account details are intentionally excluded.

> **Proprietary project — all rights reserved.** This repository is provided for viewing and evaluation only. No licence or permission is granted to reuse, copy, modify, distribute, publish, or create derivative works from the project or its original materials without prior written permission from the rights holder. See [LICENSE](LICENSE). Third-party components remain subject to their own licences.

## Product overview

Social platforms are good at engagement and poor at shopping; retail sites are good at catalogues and poor at discovery. Sixth Sense AI explores the space between them:

1. Customers and brands sign up with role-aware profiles.
2. Posts and products appear on a zoomable grid — pinch or scroll to move between a single post and a wide overview.
3. AI generates structured style, colour, brand, emotion, activity and season tags for each post.
4. Customers follow, like, comment, message and share posts.
5. Brands manage a product catalogue, review analytics and offer a voice-based AI store assistant.
6. Uploaded images are screened by an AI moderation function; borderline cases are escalated to human review in the admin area.

## Screenshots

The images below are captured from the running application. Authenticated screens depend on a configured Supabase project and are not pictured.

| Landing page | Sign in |
| --- | --- |
| ![Sixth Sense AI landing page](docs/screenshots/landing.jpg) | ![Sixth Sense AI sign-in](docs/screenshots/sign-in.jpg) |

## At a glance

| Discovery | AI services | Community & operations |
| --- | --- | --- |
| Zoomable, infinite post grid | AI post tagging (single and batch) | Profiles, follows, likes, comments |
| Personalised "for you" feed | Image content moderation | Direct messaging and support chat |
| Brand product catalogue | Voice-based AI store assistants | Admin and brand dashboards |

## Core capabilities

- **Zoomable discovery feed** — a canvas-style grid that changes density with zoom level, from a single focused post to a multi-column overview, with post detail views and swipe navigation.
- **Personalised feeds** — an Edge Function builds a "for you" feed and a chronological "following" feed, excluding blocked and muted accounts.
- **AI tagging** — an Edge Function sends each post's text to an AI model and stores typed tags (`style`, `color`, `brand`, `emotion`, `activity`, `season`) with confidence scores. A batch function backfills untagged posts from the admin area.
- **AI content moderation** — images are classified as safe or unsafe with a reason and confidence score; uncertain results are flagged for manual review.
- **Voice AI store assistants** — brand profiles can open a conversational voice assistant, connected through short-lived signed URLs generated server-side.
- **Social features** — follows, likes, comments, notifications, post sharing, blocking, muting and reporting.
- **Messaging** — one-to-one conversations plus a customer-support chat channel.
- **Brand tools** — analytics and a product catalogue for brand accounts.
- **Administration** — analytics, user management, post and tag management, support inbox, batch tagging and a moderation queue (AI-flagged, pending, reviewed).
- **Onboarding and compliance** — guided first-run onboarding, cookie consent, terms, privacy, FAQ and feedback pages.

## Technical architecture

The application is a React single-page app. Supabase provides authentication, Postgres, realtime channels and Edge Functions. AI features run server-side in Edge Functions that call a configurable OpenAI-compatible model endpoint, so provider credentials never reach the browser.

```mermaid
flowchart TB
    subgraph USERS["Product experiences"]
        direction LR
        CUSTOMER["Customers"]
        BRAND["Brands"]
        ADMIN["Administrators"]
    end

    subgraph APP["Sixth Sense AI · React + TypeScript"]
        direction TB
        FEED["Zoomable discovery feed"]
        SOCIAL["Profiles · Messaging · Notifications"]
        DASH["Brand & admin dashboards"]
    end

    subgraph SUPABASE["Supabase platform"]
        direction LR
        AUTH["Authentication"]
        DB[("Postgres + RLS")]
        RT["Realtime"]
        EDGE["Edge Functions"]
    end

    subgraph AI["External AI services"]
        direction LR
        LLM["OpenAI-compatible model API"]
        VOICE["Voice assistant provider"]
    end

    CUSTOMER --> FEED
    BRAND --> DASH
    ADMIN --> DASH
    FEED --> SOCIAL
    APP --> AUTH
    APP <--> DB
    APP <--> RT
    APP --> EDGE
    EDGE <--> DB
    EDGE --> LLM
    EDGE --> VOICE
```

### Stack visible in this repository

| Area | Technologies |
| --- | --- |
| Frontend | React 18, TypeScript, Vite |
| Routing and data fetching | React Router, TanStack Query |
| UI and motion | Tailwind CSS, Radix UI, shadcn-style components, Framer Motion, Lucide |
| Forms and validation | React Hook Form, Zod |
| Backend services | Supabase Auth, Postgres, Realtime and Edge Functions (Deno) |
| AI | OpenAI-compatible chat-completions API (tagging, moderation), ElevenLabs conversational AI (voice assistants) |
| Charts | Recharts |

## Repository quality checks

GitHub Actions runs on pushes and pull requests targeting `main`. The workflow installs dependencies, creates the production bundle with `npm run build`, and runs ESLint with `npm run lint`. It is a build-and-lint check only: it does not connect to a live Supabase project, run automated tests or perform end-to-end checks. Lint currently reports warnings (mostly `any` types and hook dependency arrays) but no errors; these are deliberately kept visible rather than silenced.

## Engineering notes

### AI tagging and moderation

`ai-tag-post` loads a post, builds a prompt from its caption, category and product details, and asks the model for 5–15 lowercase tags with confidence scores between 0.5 and 1.0. `batch-ai-tag-posts` repeats this for posts that have no tags yet. `moderate-content` sends an image with a strict classification prompt and expects a JSON verdict (`safe`, `reason`, `confidence`, `flagForReview`). All three call the same configurable endpoint, so the model or provider can be changed with environment variables and no code change.

### Data model and access control

The schema (see `supabase/migrations`) covers profiles, posts, post tags, follows, likes, comments, conversations, messages, notifications, blocked and muted users, reports, brand products, user preferences, rate limits and a security audit log. Roles are stored in a dedicated `user_roles` table and checked with a `has_role` database function rather than a column on the profile. Row Level Security policies and "safe profile" views limit what each role can read. Frontend route checks are only a user-experience layer; authorisation is enforced in the database.

### Server-side functions

The `supabase/functions` directory contains `ai-tag-post`, `batch-ai-tag-posts`, `moderate-content`, `personalized-feed` and `elevenlabs-signed-url`. Function-level JWT settings are declared in `supabase/config.toml`; review them together with each function's own authorisation logic before deploying to production.

## Local development

### Requirements

- Node.js (current LTS recommended)
- npm
- A Supabase project with the migrations from this repository applied

### Setup

```bash
git clone https://github.com/Mudasir-Afaq-Bhat/Sixth-Sense-AI.git
cd Sixth-Sense-AI
npm install
cp .env.example .env
```

Populate `.env` with the public values for your own Supabase project:

```bash
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Optionally add voice-assistant agent IDs for the demo stores (`VITE_ELEVENLABS_AGENT_DEFAULT`, `VITE_ELEVENLABS_AGENT_STARBUCKS`, `VITE_ELEVENLABS_AGENT_ZARA`).

Start the development server:

```bash
npm run dev
```

Build for production and run lint checks:

```bash
npm run build
npm run lint
```

## Configuration and deployment

1. Create a Supabase project and apply the migrations in `supabase/migrations`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the frontend deployment environment.
3. Set Edge Function secrets using the Supabase secret manager:
   - `AI_API_KEY` and `AI_MODEL` — required for tagging and moderation. Image moderation sends images, so choose a vision-capable model supported by your provider.
   - `AI_API_URL` — optional; defaults to the OpenAI chat-completions endpoint.
   - `ELEVENLABS_API_KEY` and `ELEVENLABS_AGENT_ID` — required for the voice assistant.
4. Deploy the frontend and the Edge Functions.

Never commit real user data, environment files, service-role keys or provider credentials. Do not put server-side secrets in frontend variables.

## Scope and attribution

Sixth Sense AI was designed and built by **Mudasir Afaq**. This repository documents the application implementation and the integrations represented in the codebase. Third-party services (Supabase, AI model providers and the voice-assistant provider) remain separate components governed by their own terms.

---

*Product and implementation details evolve. This README describes the code and configuration currently represented in this repository; it is not a substitute for a production security review or deployment runbook.*
