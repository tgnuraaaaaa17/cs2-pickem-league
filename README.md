# Pick’em Club — CS2 Community League

A responsive React SPA for free-to-play Counter-Strike 2 match predictions. It uses Firebase Authentication and Cloud Firestore for accounts and private picks, and a server-side PandaScore proxy for match data. This project does not involve cash or betting.

## Run locally

```sh
npm install
cp .env.example .env.local
npm run dev
```

Fill `.env.local` with the Firebase Web app values and PandaScore token. Restart Vite after editing environment variables. `VITE_*` values are public Firebase client configuration; `PANDASCORE_TOKEN` is server-only and must never use the `VITE_` prefix.

## Firebase setup

1. In Firebase Console, enable **Authentication → Email/Password**.
2. Create a **Cloud Firestore** database.
3. Publish this repository’s `firestore.rules` in Firestore → Rules.
4. The Firebase Web app config belongs in `.env.local` as `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID`.

Firestore stores private predictions and favorite teams under each account. Its rules restrict users to their own records; prediction writes are accepted only through authenticated server endpoints, which verify match status and start time against PandaScore. Public leaderboard documents can be read by everyone, and a new account starts at zero points.

## Server-side score settlement

The authenticated prediction API validates create/update/delete actions against PandaScore and stores records through Firebase Admin. The scoring endpoint checks finished results, validates the caller’s Firebase ID token for dashboard-triggered updates, and awards 3 points for a correct winner plus 2 for an exact score. Vercel also runs a daily catch-up job. On the free Vercel Hobby plan, cron is limited to once per day; opening the dashboard recalculates that signed-in user’s pending picks. Pro supports more frequent schedules.

To enable scoring, create a Firebase service account from Firebase Console → Project settings → Service accounts → Generate new private key. Keep the downloaded JSON private. Add the complete JSON as `FIREBASE_SERVICE_ACCOUNT_JSON` in Vercel → Project → Settings → Environment Variables. Add `PANDASCORE_TOKEN` there too, plus a random `CRON_SECRET` (generate with `openssl rand -hex 32`). The service account private key must never be placed in `VITE_*` variables or shared in chat. For local score recalculation, add the same three server-only values to `.env.local` and restart Vite.

## PandaScore token

Create/sign into a PandaScore account at [app.pandascore.co](https://app.pandascore.co/), open the dashboard, and copy the API token from your account/API settings. Put it in `.env.local`:

```env
PANDASCORE_TOKEN=paste_your_token_here
```

The API request is proxied from the server so the private token is not sent to the browser. CS2 endpoints use PandaScore’s `/csgo/` path. The available schedule/results depend on your PandaScore plan and rate limit. If the token is missing, invalid, or not permitted, the match list displays an explanation instead of fabricated records.

## Current features

- Home, About, Login, Signup, Matches, Match details, Dashboard, My Picks, Profile, Leaderboard, 404, and offline routes.
- Email/password authentication, display name, account profile, private team favorites.
- PandaScore match list and separately fetched match detail; server proxy, status, date, team, tournament, region and best-of filters, search, sorting, page size and URL-synced pagination.
- Pick creation, pending pick edit/delete, match-start lock, and account-specific persistence.
- Dashboard metrics and tournament/result breakdowns from the signed-in account’s own picks.
- Responsive layout, installable web manifest and service worker with app-shell and match-response caching for offline viewing.

## API and data model

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/matches` | GET | Lists PandaScore CS2 matches. Query parameters: `search`, `status` (`upcoming`, `live`, `finished`, `all`), `tournament`, `team`, `bestOf`, `from`, `to`, `region`, `sort` (`begin_at`, `-begin_at`, `tournament`), `page`, and `pageSize` (`10`, `20`, `50`). The server reads up to five provider pages (500 matches) and applies the requested filters and pagination. |
| `/api/matches/:id` | GET | Fetches one match by ID for the separate details route. |
| `/api/predictions` | POST | Verifies the Firebase ID token and provider match, then creates or updates the user's pending pick. JSON: `{ "matchId": "…", "scoreA": 2, "scoreB": 1 }`. |
| `/api/predictions` | PATCH | Edits a pending pick before the match starts. JSON uses `matchId`, `predictedScoreA`, and `predictedScoreB`. |
| `/api/predictions` | DELETE | Deletes an unlocked pending pick. JSON: `{ "matchId": "…" }`. |
| `/api/cron/score` | POST | Authenticated user's dashboard recalculates that user's finished picks. |
| `/api/cron/score` | GET | Protected scheduled catch-up pass using the Vercel `CRON_SECRET`. |

All PandaScore requests use the server-only token and the provider's `/csgo/` endpoints. Firestore records are scoped to Firebase user IDs. A match record includes teams, tournament/league/series, region, stage, best-of, status, scheduled time, score, games, and stream links. A prediction stores the match ID, predicted winner and score, status, awarded points, and start-time lock. Leaderboard rows store public display names, settled prediction counts, correct picks, and points.

## Deployment

Create/push a GitHub repository, then import it into Vercel (or another host supporting the `api/` serverless functions and SPA fallback). Add all four Firebase client environment variables plus `PANDASCORE_TOKEN`, `FIREBASE_SERVICE_ACCOUNT_JSON`, and `CRON_SECRET` in the hosting project environment. Publish the Firestore rules to the same Firebase project and add the deployed domain to Firebase Authentication’s authorized domains. Use HTTPS. Never commit `.env.local`, Firebase private keys, or the PandaScore token. The final submission needs both the public deployment URL and GitHub repository URL.

## Environment-specific setup

The deployed application uses private environment variables configured in the hosting and Firebase consoles. Local development requires the values in `.env.local`; production secrets are intentionally not committed to this repository. Confirm that Firestore rules are published to the same Firebase project, the Vercel domain is an authorized Firebase Authentication domain, and `FIREBASE_SERVICE_ACCOUNT_JSON`, `PANDASCORE_TOKEN`, and `CRON_SECRET` are present in Vercel’s Production environment after changing deployment settings. Vercel Hobby runs the scheduled catch-up once per day; signed-in users can also refresh their own finished picks from the dashboard.

## End-term coverage

- **Routing and pages:** shared React Router layout, lazy-loaded pages, protected account routes, dynamic match details, and a custom not-found/offline page.
- **Live data:** PandaScore CS2 match list and match detail are server-proxied; search, status/tournament/team/format/date/region filters, sorting, and pagination are driven by URL query parameters.
- **Related data and operations:** authenticated users create, read, update, and delete pending predictions; team favorites and profile data are account-scoped; finished results settle predictions and update points and the public leaderboard.
- **React state and PWA:** reusable hooks manage debounced search, predictions, favorites, and connectivity. The installable PWA caches the app shell and previously fetched data, with an offline route and reconnect status.
- **Dashboard and accessibility:** four calculated account metrics, two linked breakdowns, loading/error states, keyboard-operable forms and controls, and responsive layouts.
