# Supabase Backend - Liza Virtual Companion

This directory contains the deployment-ready Supabase backend for Liza.
The app still runs without Supabase, but enabling it adds:
- real auth and persistence
- RAG memory
- dashboard stats, streaks, and time tracking
- resume-last-chat behavior
- server-side API key protection for Gemini and HeyGen

## Layout

```text
supabase/
├── config.toml                 # Local dev config + per-function JWT settings
├── migrations/                 # SQL schema, applied in order
│   ├── 001_initial_schema.sql  # profiles, settings, memories, sessions
│   ├── 002_mode_specific_tables.sql
│   ├── 003_rls_policies.sql
│   ├── 004_user_stats_and_activity.sql  # XP, streaks, time spent, recent activity
│   ├── 005_user_stats_rls.sql
│   └── 006_stats_consistency.sql        # backfills + safer stats RPCs
└── functions/                  # Deno Edge Functions
    ├── _shared/cors.ts
    ├── proxy-gemini-chat/      # text chat proxy
    ├── proxy-gemini-generate/  # JSON/text proxy for language + interview flows
    ├── live-token/             # Authenticated Gemini Live ephemeral token
    ├── proxy-heygen-session/   # LiveAvatar LITE session start and stop
    └── generate-embedding/     # RAG embeddings
```

## What Changed In The Upgrade

### Dashboard data

The dashboard now loads real data from Supabase:
- display name from `profiles`
- total XP, streak, and time spent from `user_stats`
- most recent activity from `recent_activity`

The client now caches the last loaded snapshot per user so the dashboard can render quickly and refresh in the background.

### Stats tracking

The stats system now supports:
- XP awarded from real feature usage
- daily streak updates on app open / activity
- time-spent accumulation from the authenticated app shell
- per-mode XP totals
- resume-to-last-chat via `recent_activity`

The relevant migrations are `004_user_stats_and_activity.sql`, `005_user_stats_rls.sql`, and `006_stats_consistency.sql`.

### Chat reliability

Text chat now uses the Supabase Edge Function proxy first, but it can fall back to the direct Gemini client when the proxy is unavailable and a local Gemini key exists.

## Environment

Frontend `.env.local` should contain:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Notes:
- Set `GEMINI_API_KEY` as a server-side Supabase secret for Live token issuance, chat, generation, and embeddings.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are required for cloud auth/persistence.
- Users enter their LiveAvatar key and avatar ID in Settings. The avatar function exchanges that key for session-scoped credentials.

## Deploy

```bash
# 1. Install or use the Supabase CLI
npm install -g supabase

# 2. Link to your project
supabase login
supabase link --project-ref <your-project-ref>

# 3. Apply the database schema
supabase db push

# 4. Set server-side secrets
supabase secrets set GEMINI_API_KEY=your-gemini-key
supabase secrets set POLLINATIONS_API_KEY=your-pollinations-key  # optional — free public endpoint works without a key

# 5. Deploy Edge Functions
supabase functions deploy proxy-gemini-chat
supabase functions deploy proxy-gemini-generate
supabase functions deploy live-token
supabase functions deploy proxy-heygen-session
supabase functions deploy generate-embedding
```

Then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the frontend `.env.local`.

### Update calls on an existing project

Use the project reference from the app's `VITE_SUPABASE_URL`. Pass it explicitly so the deployment targets the backend that the app uses.

```bash
supabase functions deploy live-token proxy-heygen-session --project-ref <app-project-ref>
supabase functions list --project-ref <app-project-ref>
```

### LiveAvatar sandbox check

To verify lip sync in the app without spending credits, enter a LiveAvatar API key in Settings, enter `sandbox` as the LiveAvatar ID, and start a video call. The test avatar session lasts about one minute.

With `GEMINI_API_KEY` and `LIVEAVATAR_API_KEY` available locally, run this from the repo root with Node.js 24.

```bash
node --env-file=.env.local scripts/check-liveavatar-sandbox.mjs
```

The script feeds one synthetic Gemini utterance into the credit-free LiveAvatar sandbox and checks speech and interruption events. It exercises the provider protocol directly. Verify visual lip sync and playback separately in the browser. Add `--gemini-only` to check the audio source with a Gemini key alone. [LiveAvatar sandbox documentation](https://docs.liveavatar.com/docs/sandbox-mode)

## Local Development

```bash
supabase start
supabase db reset
```

## Security Notes

- Row Level Security is enabled for user-owned tables.
- `live-token`, `proxy-heygen-session`, and `generate-embedding` verify the caller's JWT.
- `proxy-gemini-chat` and `proxy-gemini-generate` keep Gemini keys server-side.
- Tighten `Access-Control-Allow-Origin` in `functions/_shared/cors.ts` before production.

## User Stats

The stats pipeline is fully automated through the service layer and Edge-compatible SQL:
- `user_stats` rows are created automatically when missing
- streaks update on real activity, not just UI display
- `activity_sessions` tracks duration for each mode
- `recent_activity` drives the dashboard Resume button

If you are deploying to an existing Supabase project, run `supabase db push` so the new migrations land before testing dashboard stats or resume behavior.
