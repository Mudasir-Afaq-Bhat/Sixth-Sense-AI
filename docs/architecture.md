# Sixth Sense AI — Architecture Notes

## Runtime shape

The product is a React 18 + TypeScript single-page application built with Vite. React Router maps the public landing and authentication flow, the authenticated feed, profiles, post detail, messaging, brand dashboard, administration area and legal/support pages. TanStack Query provides the query client; Supabase JS is the integration for authentication, database access and realtime channels.

## Main application areas

- Landing, authentication and first-run onboarding
- Zoomable discovery feed with post detail, swipe navigation and sharing
- Profiles for customers and brands, follows, blocking, muting and reporting
- Messaging, support chat and notifications
- Voice AI store assistants on brand profiles
- Brand dashboard: analytics and product catalogue
- Administration: analytics, users, posts, tags, support inbox, batch tagging and content moderation
- Terms, privacy, FAQ and feedback pages

Access to the brand and administration areas is checked in the UI (see `src/hooks/useAdmin.tsx`), but these checks only shape navigation. The real boundary is Row Level Security and the `has_role` database function.

## Feed interaction model

The feed renders posts on a canvas whose density follows the zoom level (`src/hooks/usePostGrid.ts`): a single post at the highest zoom, then progressively larger grids (for example 2×4, 3×4 and 4×5) as the user zooms out. Each post carries canvas coordinates. The `assign_cluster_positions` database function and an insert trigger place posts into regional clusters by category (for example streetwear, beauty, accessories and casual), so similar content sits together as the user pans.

## AI-assisted content flow

```mermaid
sequenceDiagram
    actor Creator
    participant UI as React application
    participant DB as Supabase Postgres
    participant Mod as moderate-content
    participant Tag as ai-tag-post
    participant AI as OpenAI-compatible API
    actor Admin

    Creator->>UI: Publish a post with an image
    UI->>DB: Insert post
    UI->>Mod: Request moderation check
    Mod->>AI: Classify image
    AI-->>Mod: safe, reason, confidence, flagForReview
    Mod-->>UI: Verdict
    UI->>Tag: Request tags for post
    Tag->>AI: Caption, category and product details
    AI-->>Tag: Typed tags with confidence
    Tag->>DB: Store post tags
    Admin->>DB: Review flagged items in the moderation queue
```

The model and provider are configured through environment variables, so they can be swapped without code changes.

## Edge Functions

The checked-in Supabase configuration declares these functions:

- `ai-tag-post` — generates typed tags (`style`, `color`, `brand`, `emotion`, `activity`, `season`) with confidence scores for one post.
- `batch-ai-tag-posts` — finds posts without tags and tags them in batches; used from the admin area.
- `moderate-content` — classifies an image (by URL or base64) and returns a safe/unsafe verdict with a confidence score and a flag for human review.
- `personalized-feed` — returns a "for you" or "following" feed, excluding blocked and muted accounts and unapproved content.
- `elevenlabs-signed-url` — requests a short-lived signed URL for the voice assistant so the provider API key stays server-side.

Function JWT settings are defined in `supabase/config.toml`. Review those settings together with each function's own authorisation logic before deployment.

## Data model

Migrations in `supabase/migrations` define the following main tables: `profiles`, `posts`, `post_tags`, `follows`, `likes`, `comments`, `conversations`, `messages`, `notifications`, `blocked_users`, `muted_users`, `reports`, `brand_products`, `user_preferences`, `user_roles`, `profanity_filter`, `rate_limits` and `security_audit_log`, plus a `safe_public_profiles` view. Enumerated types cover roles (`admin`, `user`), account types (`customer`, `brand`) and tag types.

## Configuration boundaries

Frontend configuration reads:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- Optional voice-assistant agent IDs: `VITE_ELEVENLABS_AGENT_DEFAULT`, `VITE_ELEVENLABS_AGENT_STARBUCKS`, `VITE_ELEVENLABS_AGENT_ZARA`

Edge Function secrets:

- `AI_API_KEY` and `AI_MODEL` (required for tagging and moderation); `AI_API_URL` is optional and defaults to `https://api.openai.com/v1/chat/completions`. Moderation sends images, so use a vision-capable model.
- `ELEVENLABS_API_KEY` and `ELEVENLABS_AGENT_ID` for the voice assistant.
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, supplied by Supabase to deployed functions.

Keep service-role credentials and provider tokens server-side. Never commit production values or user data.

## Security review reminders

- Enforce role isolation in Row Level Security policies; treat browser route guards as navigation only.
- Keep provider keys and service-role keys out of the browser bundle.
- Several functions are configured with `verify_jwt = false`; confirm each one authenticates callers or is safe to expose before going to production.
- Review CORS origins (currently permissive) for each production endpoint.
- Avoid logging tokens or user media.
- Test access boundaries with separate customer, brand and administrator accounts before release.

## Portfolio screenshots

The README gallery uses images stored in `docs/screenshots/`. They are presentation assets only, not application fixtures. Confirm that screenshots contain no personal information or credentials before publishing.
