# Level Up

A gamified strength-training app. Log workouts, level up an avatar, track custom
pre-workout parameters, and climb the leaderboard — neon-brutalist, dark, iOS-first.

Built with **Expo SDK 54 (React Native) + TypeScript**, **Expo Router**, **Supabase**
(auth + Postgres), **React Query**, and **native Google Sign-in**.

---

## 1. Prerequisites

- Node 18+ and a package manager (npm / pnpm / bun)
- **A dev build is required** — native Google Sign-in does not work in Expo Go.
  Use `npx expo run:ios` / `npx expo run:android` or an EAS dev build.
- Xcode (iOS) and/or Android Studio

## 2. Install

```bash
npm install
# align native package versions with the installed Expo SDK:
npx expo install --fix
```

> The versions in `package.json` are a coherent starting set. `expo install --fix`
> is the source of truth for the SDK you end up on.

## 3. Supabase

1. Create a project at supabase.com.
2. SQL editor → run `supabase/schema.sql`, then `supabase/seed.sql`.
3. Project Settings → API → copy the **Project URL** and **anon public key**.
4. Authentication → Providers → **Google**: enable it and paste your Google
   **Web client ID** + secret (from step 4 below).

## 4. Google OAuth

In Google Cloud Console → APIs & Services → Credentials, create OAuth client IDs:

- **Web** client → use its ID as `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` **and** paste it
  into Supabase's Google provider.
- **iOS** client (bundle id `com.levelup.app`) → `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`.
- **Android** client (package `com.levelup.app` + your SHA-1) if targeting Android.

Then in `app.json`, set the Google plugin's `iosUrlScheme` to your **reversed iOS
client ID** (e.g. `com.googleusercontent.apps.1234-abcd`).

## 5. Env

```bash
cp .env.example .env
# fill in the four EXPO_PUBLIC_* values
```

## 6. Run

```bash
npx expo run:ios      # or run:android
```

---

## Architecture

```
app/                       # Expo Router routes (file = screen)
  _layout.tsx              # providers + font loading + auth-gated routing
  sign-in.tsx              # 01  Google-only auth
  onboarding/
    profile-setup.tsx      # 02  name / DOB / height / weight
  (tabs)/                  # bottom tab bar
    home.tsx               # 03  level, streak, today's session
    workouts.tsx           # 04
    data.tsx               # 11
    leaderboard.tsx        # 12  (wired to the `leaderboard` view)
    coach.tsx              # 14
  workout/
    check-in.tsx           # 05
    active.tsx             # 06
    complete.tsx           # 07
  skills.tsx               # 08
  avatar.tsx               # 09
  parameters.tsx           # 10
  trophies.tsx             # 13
src/
  theme/                   # colors, typography, spacing (from the design source)
  lib/                     # supabase client + DB types
  auth/                    # AuthProvider + useGoogleAuth
  api/                     # React Query client + typed data functions
  components/              # Screen, Button, Card, Field, StatBlock, ...
supabase/
  schema.sql               # tables, RLS, triggers, leaderboard view
  seed.sql                 # exercise/parameter/skill/achievement libraries
```

### Design tokens

Pulled straight from the design file: bg `#0A0A0A`, accent `#D6FF00`, text
`#F4F4F4`, borders `#222`; **Space Grotesk** (display/body) + **Space Mono**
(labels/numbers). All in `src/theme`.

### Build status per screen

| # | Screen | State |
|---|--------|-------|
| 01 | Sign In | ✅ built (Google auth end-to-end) |
| 02 | Profile Setup | ✅ built (writes profile, completes onboarding) |
| 03 | Home | ✅ built (live profile data, XP curve) |
| 12 | Leaderboard | ✅ built (reads the `leaderboard` view) |
| 04–11, 13, 14 | Workouts, Check-in, Active, Complete, Skill Tree, Avatar, Parameters, Data, Trophies, Coach | 🟡 on-brand scaffold — routing + structure done, each lists exactly what to wire up |

The scaffolds render real, navigable screens in the correct style with a
per-screen "TO BUILD" checklist. Drop in the actual screen PNGs and these get
built to match.

## Conventions

- `@/*` path alias → `src/*`
- Server state via React Query; auth/session via `AuthProvider` context
- All DB access is RLS-protected and scoped to `auth.uid()`
- Keep components presentational; data lives in `src/api` + hooks
