# Google Calendar on the admin dashboard

Admins connect Google Calendar under **Config** (`/admin/config`). Upcoming events show on `/admin`, invites can be approved (RSVP) from the event popup, and new Google Meet meetings (with guests) can be created from the dashboard. Tokens are stored server-side and never sent to the browser.

## 1. Google Cloud OAuth client

1. Open [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services.
2. Enable **Google Calendar API**.
3. Configure the OAuth consent screen (External is fine for a personal studio; add your Google account as a test user while unverified).
4. Create credentials → **OAuth client ID** → Application type **Web application**.
5. Authorized redirect URIs:
   - Local: `http://localhost:3000/api/google/calendar/callback`
   - Production: `https://YOUR_DOMAIN/api/google/calendar/callback`

Scopes used by the app:

- `https://www.googleapis.com/auth/calendar.events` (read/create events, RSVP, Google Meet links)
- `https://www.googleapis.com/auth/userinfo.email`

If Calendar was connected earlier with read-only access, **Disconnect** and **Connect** again in Config so Google grants the events scope.

## 2. Environment variables

Add to `.env.local` and Vercel (Production + Preview):

```
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
# Optional override; defaults to ${NEXT_PUBLIC_SITE_URL}/api/google/calendar/callback
# GOOGLE_REDIRECT_URI=http://localhost:3000/api/google/calendar/callback
```

`NEXT_PUBLIC_SITE_URL` must match the redirect origin (no trailing slash):

- Local: `http://localhost:3000`
- Production (Vercel): `https://fullstackstudiodesign.com`

`SUPABASE_SERVICE_ROLE_KEY` is required so tokens can be stored in `admin_google_calendar`.

## 3. Database

Apply the migration (already safe to re-run via CLI):

```bash
npx supabase db push --linked
```

Migration: `supabase/migrations/20261129150000_admin_google_calendar.sql`  
Table: `public.admin_google_calendar` (service role only; no browser RLS policies).

## 4. Connect

1. Restart `next dev` after setting env vars.
2. Open `/admin/config` → **Connect Google Calendar**.
3. Approve access in Google. You should land back on Config as connected; the dashboard calendar fills in next.
4. From `/admin`, use **New meeting** to schedule a Google Meet call and invite guests.

Disconnect (Config) removes the row and revokes the refresh token with Google.
