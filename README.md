
# Liza - Virtual Companion with Video Call Feature 🎥

Liza is a virtual companion with Gemini Live voice calls and optional video avatars from HeyGen LiveAvatar.

## ✨ Features

- 💬 **Natural Conversations**: Real-time voice conversations with emotion detection
- 🎥 **Video Call Mode**: Talk face-to-face with an avatar driven by Liza's voice
- 🧠 **Memory System**: Remembers important details about you
- 😊 **Emotion Intelligence**: Adapts responses based on your mood
- 🎭 **Custom Avatars**: Generate unique avatar images with AI
- 🌍 **Multi-language**: Supports English, Sinhala, and Tamil

## Voice and video calls

Open Chat and choose **Start Call**. Gemini 3.8 Live uses the selected persona and voice, plus relevant facts from your saved memories. The app uses short-lived tokens from Supabase for the browser's direct Gemini connection. Google's free tier may use submitted content to improve its products. [Gemini API pricing](https://aistudio.google.com/docs/pricing#gemini-3.8-live)

For video, enable **Video Call Mode** in Settings, enter a [LiveAvatar API key and avatar ID](https://app.liveavatar.com), then choose **Start video call** in Chat. LiveAvatar LITE receives Gemini's audio and returns the synchronized avatar stream. If video is unavailable, Liza continues the call with a portrait or logo and local voice playback.

## 🚀 Run Locally

**Prerequisites:** Node.js

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment Variables:**

   Create a `.env.local` file (see `.env` for the template):
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   POLLINATIONS_API_KEY=your_pollinations_api_key_here

   # Required — the app cannot run without a backend (see "Backend" below).
   VITE_SUPABASE_URL=your_project_url
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```

   Get your API keys:
   - Gemini API: [aistudio.google.com/apikey](https://aistudio.google.com/apikey) (FREE)
   - Supabase: [supabase.com](https://supabase.com) (FREE tier — required)
   - Pollinations.ai: [enter.pollinations.ai](https://enter.pollinations.ai) (optional — free public endpoint works without a key)

3. **Run the app:**
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   ```
   http://localhost:3000
   ```

## 🏗️ Architecture

The codebase follows a layered, service-oriented structure for clean separation of concerns:

```
src/
├── config/          # Centralized, typed env access (single source of truth for keys)
├── services/        # Framework-agnostic business logic
│   ├── ai/          #   Gemini client + chat / interview / language / avatar services
│   ├── prompts/     #   Companion prompt builders (text & voice)
│   └── supabase/    #   Supabase client + persistence/RAG services
│   ├── sync/        #   Cloud-first write queue (offline retry)
├── stores/          # Zustand state (auth, settings) — replaces React Context
├── hooks/           # React hooks that orchestrate services into UI state
├── components/      # UI (ui kit, layout, feature components, shared)
├── pages/           # Route-level page compositions
└── types/           # Shared domain types
```

**Key principles**
- **No API calls inside components.** UI calls hooks; hooks call services; services own all I/O.
- **Keys in one place.** Everything reads `src/config/env.ts`, never `process.env` directly.
- **Cloud-first, login-required.** Supabase + an authenticated session are mandatory. localStorage
  is a per-user read cache (hydrated on login, wiped on logout); every write syncs to the cloud with
  offline retry. The app refuses to start if Supabase is unconfigured (`SupabaseConfigErrorScreen`).
- **Graceful AI degradation.** AI features fall back sensibly when the AI is unavailable.
- **All features are real.** Mock interview and language learning are powered by Gemini (question
  generation, answer evaluation, live tutoring, and AI-graded summaries) — no more random scores.

## ☁️ Backend (Supabase — required)

The app requires Supabase; there is no local-only mode. Auth, settings, conversations, and memories
all live in Postgres behind Row-Level Security (`supabase/migrations/`):

- **Auth + persistence** — email/password auth; every table is owner-scoped via RLS.
- **Server-side AI proxying** so API keys never reach the browser (`supabase/functions/`).
- **RAG memory** via `pgvector` + an embedding Edge Function. Memory facts are stored with a
  `category` column and a vector embedding so they're both displayed and semantically retrieved.

Local acts as a **read cache** for fast loads, and a **write queue** (`src/services/sync/`) replays
mutations when the connection drops — so the cloud and the browser stay in sync automatically.

To provision:
```bash
npm install -g supabase          # or use npx
supabase login
supabase link --project-ref <your-project-ref>
supabase db push                 # applies migrations in supabase/migrations
supabase secrets set GEMINI_API_KEY=... POLLINATIONS_API_KEY=...
supabase functions deploy proxy-gemini-chat proxy-gemini-generate live-token proxy-heygen-session generate-embedding
```
Then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`. The services layer detects
the config and automatically routes AI calls through the Edge Functions.

## 📖 Usage Guide

### Text Mode (Default)
- Start conversation
- Speak naturally or type messages
- Liza responds with voice and adapts to your emotions

### Video Mode
- Enable in Settings with a LiveAvatar API key and avatar ID
- Start conversation
- See Liza's video avatar speaking with expressions
- Real-time lip-sync and emotional expressions

### Tips for Best Experience

1. **Microphone**: Use a good microphone for better voice recognition
2. **Internet**: Stable connection required for video streaming
3. **Browser**: Chrome or Edge recommended for best performance
4. **Memory**: Add facts about yourself in settings for personalized conversations

## 🛠️ Tech Stack

- **Frontend**: React + TypeScript + Vite
- **AI Conversation**: Google Gemini 2.5 Flash with native audio
- **Video Avatars**: HeyGen LiveAvatar LITE
- **Avatar Generation**: Pollinations.ai (FLUX)
- **WebRTC**: LiveKit (via HeyGen)

## 🔧 Configuration

All settings are accessible in the app:
- Language preferences
- Voice selection
- Flirt & emotion intensity
- Video mode toggle
- Character personality customization
- Persistent memory management

## 📝 Notes

- First conversation may take a moment to initialize
- Video requires a LiveAvatar API key and avatar ID. Voice calls also work with the portrait.
- Avatar generation is free via Pollinations.ai (no key required; optional API key for higher limits)
- All conversations are processed in real-time
- Memory is stored locally in your browser

## 🤝 Credits

- Built with [Google Gemini](https://ai.google.dev/)
- Video powered by [HeyGen](https://www.heygen.com/)
- Avatar generation by [Pollinations.ai](https://pollinations.ai/)

## 📄 License

This project is for educational and personal use.
