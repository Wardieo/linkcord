# linkcord

A web-only, permission-based location sharing MVP. A requester creates a 30-minute link directly in the browser; a friend opens it in any modern browser without an account and must explicitly click **Share My Location** before the browser geolocation prompt appears.

## Setup

1. Create a project at [Supabase](https://supabase.com/).
2. In the Supabase SQL Editor, run [`supabase/migrations/001_location_sharing.sql`](supabase/migrations/001_location_sharing.sql) first, then [`supabase/migrations/002_anonymous_requesters.sql`](supabase/migrations/002_anonymous_requesters.sql). The second migration depends on the tables created by the first.
3. Copy `.env.example` to `.env` and add the project URL and anon key. Never add a service-role key to this app.
4. For phone testing, add `VITE_PUBLIC_APP_URL` to `.env` using the HTTPS URL where the app is deployed. Mobile browsers block geolocation on ordinary LAN HTTP URLs. For local browser-only testing, `npm run dev -- --host` makes Vite reachable on your network, but the phone still needs HTTPS to grant location permission.
5. Install and run:

```sh
npm install
npm run dev
```

## Deploy

Build the site with `npm run build` and publish the generated `dist` directory on any static host. Configure these variables in the host's build settings before deploying:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
VITE_PUBLIC_APP_URL=https://your-app.example.com
```

`VITE_PUBLIC_APP_URL` should be the HTTPS address users will open. If omitted, links use the current browser origin. The Supabase migrations are run once in the Supabase project; they are not run by Vite.

The repository includes `public/_redirects` for Netlify-style hosts and `vercel.json` for Vercel so direct links such as `/location/abc...` load the React app instead of returning a 404. Other static hosts need an equivalent fallback rewrite from all routes to `index.html`.

Use HTTPS in production. Mobile browsers will not grant geolocation permission to a normal HTTP LAN address. Google Maps links open externally and do not require a Maps API key.

## Test the flow

Open `/dashboard` and generate a link. Open that HTTPS link in any second browser or private window. The friend sees the consent page; only clicking **Share My Location** calls `navigator.geolocation.getCurrentPosition`. Allow the browser prompt and return to the requester dashboard, which polls for updates without a refresh.

The link is single-use, expires after 30 minutes, and can be cancelled by the requester. The browser stores a separate random owner secret in local storage so the requester can see only requests created in that browser. Clearing site storage loses access to those requests. The friend flow uses security-definer RPC functions that accept only the opaque token. RLS prevents anonymous table reads.

Shared coordinates include an **Open in Google Maps** button. It opens a Google Maps search URL containing the latitude and longitude; no Maps SDK or API key is used.

## Privacy and security

- No location API is called on page load.
- Coordinates are submitted only after the explicit button click and browser permission.
- The app requests a fresh high-accuracy browser reading and briefly waits for a better GPS fix when the first result is coarse, then stops immediately after the one-time share. The browser/device still controls the provider and reports an accuracy radius; exact GPS coordinates cannot be guaranteed by a website.
- Tokens use `crypto.getRandomValues`, are unique, and are checked server-side for pending status and expiry.
- Anonymous visitors can invoke only token-scoped functions; they cannot read either table.
- The service-role key is never used in frontend code.
# linkcord
