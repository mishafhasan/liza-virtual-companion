
# Liza - Virtual Companion with Video Call Feature 🎥

Your AI-powered virtual girlfriend with realistic video avatars powered by HeyGen!

## ✨ Features

- 💬 **Natural Conversations**: Real-time voice conversations with emotion detection
- 🎥 **Video Call Mode**: Talk to Liza face-to-face with realistic video avatars (NEW!)
- 🧠 **Memory System**: Remembers important details about you
- 😊 **Emotion Intelligence**: Adapts responses based on your mood
- 🎭 **Custom Avatars**: Generate unique avatar images with AI
- 🌍 **Multi-language**: Supports English, Sinhala, and Tamil

## 🎥 Video Call Feature (HeyGen Integration)

Liza now supports **video call mode** where you can see and talk to her with realistic facial expressions and lip-sync!

### Is it Free?

**YES!** HeyGen offers a generous free tier:
- ✅ **10 API credits per month FREE**
- ✅ **0.2 credits per minute** of video conversation
- ✅ **= 50 minutes of free video calls monthly!**

### How to Enable Video Mode

1. **Get Your Free HeyGen API Key:**
   - Visit [app.heygen.com](https://app.heygen.com)
   - Sign up for a free account
   - Go to Settings → API Keys
   - Copy your API key

2. **Configure in Liza:**
   - Open Liza app
   - Click the Settings icon (⚙️)
   - Scroll to "🎥 Video Call Mode"
   - Toggle it ON
   - Paste your HeyGen API key
   - (Optional) Choose an avatar ID (default works great!)

3. **Start Video Conversation:**
   - Click "Save & Start New Chat"
   - You'll see Liza's video feed appear
   - She'll speak with realistic expressions and lip-sync!

### Cost Breakdown

| Plan | Credits/Month | Cost | Video Minutes |
|------|---------------|------|---------------|
| Free | 10 | $0 | 50 minutes |
| Pro | 100 | $99/mo | 500 minutes |
| Scale | 660 | $330/mo | 3,300 minutes |

**Note:** Video mode uses HeyGen for video + Google Gemini for conversation. Both have free tiers!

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
supabase functions deploy proxy-gemini-chat proxy-gemini-generate proxy-heygen-session generate-embedding
```
Then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`. The services layer detects
the config and automatically routes AI calls through the Edge Functions.

## 📖 Usage Guide

### Text Mode (Default)
- Start conversation
- Speak naturally or type messages
- Liza responds with voice and adapts to your emotions

### Video Mode
- Enable in settings with HeyGen API key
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
- **Video Avatars**: HeyGen Streaming Avatar SDK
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
- Video mode requires HeyGen API key (free tier available)
- Avatar generation is free via Pollinations.ai (no key required; optional API key for higher limits)
- All conversations are processed in real-time
- Memory is stored locally in your browser

## 🤝 Credits

- Built with [Google Gemini](https://ai.google.dev/)
- Video powered by [HeyGen](https://www.heygen.com/)
- Avatar generation by [Pollinations.ai](https://pollinations.ai/)

## 📄 License

This project is for educational and personal use.