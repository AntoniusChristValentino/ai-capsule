# AI Capsule

A private prompt library. Sign in with GitHub, then create, read, update and delete your own AI prompt records.

**Stack:** React, Node.js + Express, SQLite (`node:sqlite`), GitHub OAuth, JWT.

## Deployment

| Item | Value |
| --- | --- |
| Public URL | **TODO: https://YOUR-APP.onrender.com** |
| Cloud platform | Render (free web service) |
| Build command | `npm install && npm run build` |
| Start command | `npm start` |
| Health check path | `/api/health` |
| Node version | 22 (`NODE_VERSION=22`) |

React and the API are served by one Express application on one URL, so no CORS or cross-origin cookie configuration is needed.

## Install and run locally

Requires Node.js 22.13 or later.

```bash
npm install
cp .env.example .env      # then fill in the values
npm run db:init           # optional: the server also creates the table on start
npm run build             # builds the React frontend into dist/
npm start                 # serves frontend and API at http://localhost:3000
```

`npm run dev` builds and starts in one step (run it again after editing code). `npm test` runs the API tests with an in-memory database.

For local login, the GitHub OAuth app needs the callback URL `http://localhost:3000/auth/github/callback`. The session cookie is always `Secure`; use Chrome or Firefox locally, as they allow Secure cookies on `http://localhost`.

## Project structure

```
client/            React frontend (pages: Landing, Login, Dashboard; api.js)
server/index.js    start-up
server/app.js      Express app, health check, static frontend
server/auth.js     GitHub OAuth, JWT issue and verification, middleware
server/capsules.js protected CRUD routes
server/validate.js input validation and field whitelist
server/db.js       SQLite queries
server/schema.sql  database setup
test/api.test.js   authentication, CRUD and ownership tests
build.js           frontend build (esbuild)
```

## Pages and API routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Explains AI Capsule |
| `/login` | Public | Starts OAuth login |
| `/dashboard` | Protected | Shows your records (redirects to `/login` without a valid JWT) |
| `GET /api/health` | Public | Returns `{ "status": "ok" }` |
| `GET /api/capsules` | Protected | Read own records |
| `POST /api/capsules` | Protected | Create own record |
| `PUT /api/capsules/:id` | Protected | Update own record |
| `DELETE /api/capsules/:id` | Protected | Delete own record |

Supporting routes: `GET /auth/github`, `GET /auth/github/callback`, `POST /auth/logout`, and `GET /api/me` (protected, returns the signed-in user).

### How React talks to Express

`client/src/api.js` calls the API with `fetch` using relative URLs and `credentials: 'same-origin'`. Request and response bodies are JSON. The browser attaches the cookie automatically. A `401` response sends the user to `/login`.

## OAuth and JWT

Provider: **GitHub OAuth** (web application flow).

1. `/auth/github` creates a random `state`, stores it in a short-lived HttpOnly cookie and redirects to GitHub.
2. GitHub redirects to `/auth/github/callback`. Express checks `state`, exchanges the code for a GitHub access token and reads the user's GitHub ID and username. The GitHub token is not stored.
3. **Issue:** Express signs its own JWT (HS256, `JWT_SECRET`, issuer `ai-capsule`, subject = GitHub user ID, expires in 2 hours).
4. **Store:** the JWT is set in a cookie named `token` with `HttpOnly`, `Secure` and `SameSite=Lax`. Browser JavaScript cannot read it.
5. **Verify:** `requireAuth` in `server/auth.js` checks the signature, algorithm, issuer and expiry on every protected request. Missing or invalid tokens get `401 Unauthorized`.

## Environment variables

| Name | Purpose |
| --- | --- |
| `GITHUB_CLIENT_ID` | OAuth app client ID |
| `GITHUB_CLIENT_SECRET` | OAuth app client secret |
| `JWT_SECRET` | Signs the application JWT (at least 32 characters) |
| `APP_URL` | Public base URL, used for the OAuth callback. Falls back to Render's `RENDER_EXTERNAL_URL` |
| `DATABASE_PATH` | SQLite file location (default `./data/capsules.db`) |
| `PORT` | Server port (set by the host; default 3000) |
| `NODE_VERSION` | Used by Render to select Node |

Real values are kept in `.env` (git-ignored) or the Render dashboard, never in the repository.

## Database, ownership and persistence

- `server/schema.sql` creates the `capsules` table automatically on start-up (or with `npm run db:init`).
- Each row has a `user_id` containing the GitHub user ID **from the verified JWT**. A `user_id` sent by the browser is ignored.
- Every read, update and delete query includes `user_id = ?`. Acting on another user's record returns `404`.
- All queries are parameterised.
- **Storage is ephemeral on Render's free tier.** The SQLite file is lost when the service restarts, redeploys or spins down after being idle (about 15 minutes without traffic).

## cURL checks against the deployed app

```bash
# Test 1 - no authentication
curl -i https://YOUR-APP.onrender.com/api/capsules

# Test 2 - fake / invalid JWT
curl -i -H "Cookie: token=fake-token-123" https://YOUR-APP.onrender.com/api/capsules
```

Results obtained:

| Test | Required | Obtained |
| --- | --- | --- |
| 1 | 401 Unauthorized | **TODO: paste your status line and body** |
| 2 | 401 Unauthorized | **TODO: paste your status line and body** |

## Limitation

Data is not persistent on the free hosting tier: saved capsules disappear after a restart, redeploy or idle spin-down. A managed database such as PostgreSQL would fix this.

## AI-assisted development

- **AI tool used:** Claude (Anthropic) generated the initial project code, tests and this README draft. **TODO: add any other tools you used.**
- **Problem found and corrected in AI-generated code or configuration:** **TODO: describe a real problem you found, its cause and your fix.**
- **How OAuth, JWT and protected API behaviour were verified:** `npm test` checks that all four capsule routes return 401 for missing, fake, wrongly signed and expired tokens, that login sets a Secure HttpOnly state cookie, and that a wrong state issues no token. **TODO: confirm you ran it, then add your deployed checks (GitHub login, cookie flags in DevTools, both cURL tests).**
- **How CRUD and ownership were verified:** `npm test` runs create, read, update and delete, confirms a browser-supplied `user_id` is ignored, and confirms a second test user cannot list, update or delete the first user's record. **TODO: add your manual CRUD check on the deployed app.**
- **Implementation decision:** Express serves both the built React app and the API from one origin. This lets the `SameSite=Lax` HttpOnly cookie work without CORS, and means there is only one service to deploy and configure.
