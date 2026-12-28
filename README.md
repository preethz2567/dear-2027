# Dear 2027

**One note now. Little reminders all year.**

Dear 2027 is a "letters to my future self" web app with a sticker-diary feel. You sign in with Google, pick an avatar stamp, and write one rough note about how you want 2027 to feel and who you are becoming. **Pompom** (the bunny mascot) sends you thoughtful letters from past you through 2027.

---

## Features

- **Google Identity Services + Supabase Auth**: Sign in with Google (`signInWithIdToken` + nonce) and verified session handling via `@supabase/ssr`.
- **Avatar & Note Flow (`/write`)**: Pick a stamp avatar, write a note (up to 1,000 characters), and choose **Monthly** or **Surprise me** (12 random dates in 2027).
- **AI Letter Generation (`@google/genai`)**:
  - Generates a welcome preview letter immediately on signup and schedules the rest in the background (with daily cron backfill if any are still empty).
  - Structured 4-part letters (`opening`, `advice`, `quote`, `reassurance`) written in the note's language (English, Tamil, Tanglish, Hindi, Hinglish, or other languages) with a safety/distress check first.
  - Retries transient errors, defers failed send-time generation for up to 2 days before using a warm backup letter, and guards against invented memories.
- **Email Delivery (`Resend` + Vercel Cron)**:
  - Welcome email (`"Past you and future you just met"`) right after signup with a one-time spam/Promotions check popup.
  - Scheduled emails (`"Pompom has a letter for you"`) delivered daily at 8:00 AM IST (`30 2 * * *` UTC) with `"Letter X of N"` stamps and a Pompom goodbye on the final letter.
  - Email-safe HTML layout with gingham tape, avatar stamp, `Open in Dear 2027` button, `List-Unsubscribe` header, and reply-to support.
- **Letter Reader & Reactions (`/write/result/[id]`, `/letter/[id]`)**:
  - Envelope reveal with a heart burst animation (respecting `prefers-reduced-motion`).
  - Interactive Pompom companion showing `"Pompom returns in X days"` and hopping on tap.
  - Four changeable reactions (`Loved it`, `Made me smile`, `Needed this`, `Not quite me`) verified on the server for ownership and unlock date.
- **Privacy, Data Deletion & Admin**:
  - Tokenized `/unsubscribe` page (GET renders confirmation, POST unsubscribes or permanently deletes all writer data without login).
  - Public `/privacy` and `/terms` pages.
  - Server-gated `/admin` overview (visible only to `ADMIN_EMAIL`, returns `404` to others; shows counts and reactions without ever exposing notes or letter text).

---

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Auth & Database**: Supabase (`@supabase/ssr`, `@supabase/supabase-js`) with Row Level Security
- **AI**: Google Gemini API (`@google/genai`)
- **Email & Scheduling**: Resend + Vercel Cron (`vercel.json`)
- **Testing**: Vitest (`vitest`)

---

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` and fill in your values (never commit `.env.local`):

   ```bash
   cp .env.example .env.local
   ```

   | Variable | Scope | Purpose |
   | --- | --- | --- |
   | `NEXT_PUBLIC_APP_URL` | Public | App base URL for local dev (e.g. `http://localhost:3000`) |
   | `SITE_URL` | Server | Canonical site URL used for links and hosted images in emails |
   | `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Supabase publishable/anon key |
   | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Public | Google OAuth Client ID for Google Identity Services |
   | `SUPABASE_URL` | Server | Supabase project URL for admin client |
   | `SUPABASE_SECRET_KEY` | Server | Supabase service/secret key (server-only) |
   | `GEMINI_API_KEY` | Server | Google Gemini API key (server-only) |
   | `RESEND_API_KEY` | Server | Resend API key for sending emails (server-only) |
   | `CRON_SECRET` | Server | Bearer token protecting `/api/cron/send-letters` |
   | `UNSUBSCRIBE_SECRET` | Server | Optional HMAC secret for unsubscribe links (falls back to `CRON_SECRET`) |
   | `ADMIN_EMAIL` | Server | Verified Google email allowed to view `/admin` |

3. **Run Supabase SQL migrations**

   Run the files in `supabase/migrations/` in order in your Supabase SQL Editor:
   1. `001_initial_schema.sql`
   2. `002_link_writers_to_auth_user.sql`
   3. `003_email_sending.sql`
   4. `004_generation_attempts.sql`
   5. `005_letter_reactions.sql`

4. **Start the dev server**

   ```bash
   npm run dev
   ```

---

## Scripts

- `npm run dev`: Start the Next.js development server
- `npm run build`: Create a production build
- `npm run start`: Run the production server
- `npm run lint`: Run ESLint
- `npm test`: Run the Vitest unit and API test suite
- `npm run test:email`: Send a local test letter email via `scripts/send-test-email.mjs`

---

## Deployment (Vercel)

- Set all environment variables from `.env.example` in your Vercel project settings.
- In Google Cloud Console, add your production domain to **Authorized JavaScript origins** for `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
- Vercel Cron is configured in `vercel.json` to trigger `/api/cron/send-letters` daily at `30 2 * * *` (8:00 AM IST).
