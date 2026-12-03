# 🎬 SceneSync
### Movies. Music. Games. Together.

**SceneSync** is a cinematic movie-night discovery app. It combines a TMDB-powered movie catalogue (when configured) with a curated fallback, a locally saved watchlist, Supabase-backed watch rooms (when configured), and local music, game, and Lumi previews.

feat/supabase-auth-foundation
The current app is a client-side React application. Supabase email authentication and the initial user-data schema are available when configured. Watch rooms persist room membership, chat, movie selection, and votes, and use Supabase Realtime for presence and activity updates. Music playback, Lumi conversations, and game progress are not backed by a server yet.

feat/supabase-auth-foundation
The current app is a client-side React application. Supabase email authentication and the initial user-data schema are available when configured. Watch rooms persist room membership, chat, movie selection, and votes, and use Supabase Realtime for presence and activity updates. Music playback, Lumi conversations, and game progress are not backed by a server yet.
=======
The current app is a client-side React application. Supabase email authentication and the initial user-data schema are available when configured. Social rooms, music playback, Lumi conversations, and game progress are not backed by a server yet.
main
main

---

## ✨ Overview

SceneSync currently brings four entertainment experiences together in one interface:

### 🎥 1. Movie Discovery & Matching
- Browse a curated catalogue; optionally load searchable, filterable movies and provider availability from TMDB.
feat/supabase-auth-foundation
- Save movies to a browser watchlist; when signed in with Supabase configured, the list syncs to the user's account.

- Save movies to a watchlist in this browser.
main
- Create or join invite-based shared rooms with member-scoped chat and movie voting when Supabase is configured; without it, the clearly labeled local room preview is not shared.

### 🤖 2. AI-Powered Recommendations
- Ask Lumi for local, catalogue-based suggestions using the selected mood.
- Lumi is a rules-based preview; it does not call an AI service or retain conversation history.

### 🎵 3. Music Lounge
- Interact with a sample soundtrack queue and playback timer.
- No audio is streamed; Spotify is not connected.

### 🎮 4. Game Zone
Play the included local movie-trivia and guessing rounds.

**Single-player games**
- Movie Trivia
- Guess the Movie
- Emoji Challenge
- Poster Challenge
- Actor Connections

**Multiplayer experiences**
- Game scores and XP are in-memory demo state; there is no multiplayer, persistence, or leaderboard backend.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | CSS |
| Movie Data | TMDB API |
| Deployment | Vercel (configured), GitLab Pages pipeline |

---

## 🏗️ Core Architecture

The current repository is a Vite single-page application. Movie data is fetched directly from TMDB when a key is configured; the sample catalogue is used otherwise. Watchlist storage uses browser `localStorage`. Other experiences are local previews and do not imply a connected backend.

feat/supabase-auth-foundation
Supabase email authentication, owner-scoped profile and watched-movie tables, per-account watchlist syncing, and shared watch rooms are available when configured. Watch rooms support persistent room creation/joining, member-scoped chat and voting, and private Supabase Realtime presence. Profile editing, playback synchronization, and server-side AI are not configured.

feat/supabase-auth-foundation
Supabase email authentication and owner-scoped profile, watchlist, and watched-movie tables are implemented as an opt-in foundation. The app still stores its watchlist locally; database syncing and profile editing have not been connected yet. Watch rooms support persistent room creation/joining, member-scoped chat and voting, and private Supabase Realtime presence when configured. Playback synchronization and server-side AI are not configured.
Supabase email authentication and owner-scoped profile, watchlist, and watched-movie tables are implemented as an opt-in foundation. The app still stores its watchlist locally; database syncing and profile editing have not been connected yet. Realtime and server-side AI are not configured.
main
main

---

## 🔐 Security & Privacy

`VITE_*` variables are available to browser code and must not contain secrets. `VITE_TMDB_API_KEY` is a public TMDB API key used for direct browser requests; never put a TMDB read token, Supabase service-role key, or AI provider key in a `VITE_*` variable. Private integrations will require server-side endpoints before they are enabled.

---

## 🚀 Project Status

**Development in progress.**

SceneSync is being developed as a full-stack portfolio project, with features implemented incrementally and tested throughout development.

| Module | Status |
|---|---|
| Project foundation | Vite build, CI, and Vercel settings configured |
| Movie discovery | TMDB integration with curated fallback; local watchlist with optional Supabase account sync |
| Authentication & schema | Supabase email auth and owner-scoped SQL migration; requires project setup |
feat/supabase-auth-foundation
| Collaborative movie rooms | Supabase-backed rooms, invite codes, chat, votes, and presence; requires setup |

feat/supabase-auth-foundation
| Collaborative movie rooms | Supabase-backed rooms, invite codes, chat, votes, and presence; requires setup |
| Collaborative movie rooms | Local interaction preview only |
main
main
| AI recommendations | Local Lumi rules preview only |
| Music Lounge | Sample queue and timer preview only |
| Game Zone | Playable local rounds; no account-backed progress |
| Testing & deployment | Production build and CI build; no automated app tests yet |

## Development

```sh
npm ci
Copy-Item .env.example .env
npm run dev
```

Set `VITE_TMDB_API_KEY` in `.env` to enable live catalogue requests. The curated catalogue works without it. The same variable can be added to the Vercel project's Production/Preview/Development environment settings; redeploy after changing it.

feat/supabase-auth-foundation
For Supabase, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the publishable anon key, never the service-role key). Apply the migrations in timestamp order under `supabase/migrations/` to your project, then configure email confirmation/redirect URLs in Supabase Auth and enable Realtime for the project. Add the same public settings to Vercel and redeploy. Without those settings, the app stays in clearly labeled local room-preview mode.

feat/supabase-auth-foundation
For Supabase, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the publishable anon key, never the service-role key). Apply the migrations in timestamp order under `supabase/migrations/` to your project, then configure email confirmation/redirect URLs in Supabase Auth and enable Realtime for the project. Add the same public settings to Vercel and redeploy. Without those settings, the app stays in clearly labeled local room-preview mode.

For Supabase authentication, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the publishable anon key, never the service-role key). Apply `supabase/migrations/20261202220000_user_data.sql` to your Supabase project and configure email confirmation/redirect URLs in Supabase Auth. Add the same public settings to Vercel and redeploy. Without those settings, the app stays in local mode and clearly reports that accounts are unavailable.
main
main

The Vercel configuration builds with `npm run build` and serves `dist`. CI uses the lockfile via `npm ci` and verifies the production build with `npm run build`.

---

## 🎯 Vision

The vision behind SceneSync is simple:

**Entertainment is better when shared.**

By combining intelligent recommendations, collaborative experiences, music discovery and interactive games, SceneSync aims to make choosing and enjoying entertainment with friends easier and more engaging.

---

## 👩‍💻 Developer

Developed as an independent full-stack software engineering portfolio project.

---

*SceneSync — One platform. Endless entertainment.*
