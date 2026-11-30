# AI Capsule

A private prompt library. Sign in with GitHub, then create, read, update and delete your own AI prompt records.

**Stack:** React, Node.js + Express, SQLite (`node:sqlite`), GitHub OAuth, JWT.

## Deployment

| Item | Value |
| --- | --- |
| Public URL | **TODO: https://YOUR-DEFAULT-DOMAIN** |
| Cloud platform | Microsoft Azure App Service (Linux, Free F1 plan) |
| Deployment | GitHub Actions, set up through Azure Deployment Center (workflow in `.github/workflows/`) |
| Build commands | `npm install`, `npm run build` |
| Start command | `npm start` |
| Health check URL | `/api/health` |
| Node version | 22 LTS |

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
| `APP_URL` | Public base URL, used for the OAuth callback |
| `DATABASE_PATH` | SQLite file location (default `./data/capsules.db`) |
| `PORT` | Server port (set by the host; default 3000) |

Real values are kept in `.env` (git-ignored) locally and in Azure App Service environment variables when deployed, never in the repository.

## Database, ownership and persistence

- `server/schema.sql` creates the `capsules` table automatically on start-up (or with `npm run db:init`).
- Each row has a `user_id` containing the GitHub user ID **from the verified JWT**. A `user_id` sent by the browser is ignored.
- Every read, update and delete query includes `user_id = ?`. Acting on another user's record returns `404`.
- All queries are parameterised.
- **Deployed storage is ephemeral.** On Azure, `DATABASE_PATH` is `/tmp/ai-capsule/capsules.db`. Records may be lost when the app restarts or is redeployed. `/tmp` was chosen because SQLite can have file-locking problems on App Service's shared `/home` storage.

## cURL checks against the deployed app

```bash
# Test 1 - no authentication
curl -i https://YOUR-DEFAULT-DOMAIN/api/capsules

# Test 2 - fake / invalid JWT
curl -i -H "Cookie: token=fake-token-123" https://YOUR-DEFAULT-DOMAIN/api/capsules
```

Results obtained:

| Test | Required | Obtained |
| --- | --- | --- |
| 1 | 401 Unauthorized | **TODO: paste your status line and body** |
| 2 | 401 Unauthorized | **TODO: paste your status line and body** |

## Limitation

Deployed data is not persistent: saved capsules may disappear after a restart or redeployment, and the Free F1 plan has daily usage limits. A managed database such as PostgreSQL would provide persistent storage.

## AI-assisted development

- **AI tool used:** Claude (Anthropic) generated the initial project code, tests and this README draft. **TODO: add any other tools you used.**
- **Problem found and corrected in AI-generated code or configuration:** **TODO: describe a real problem you found, its cause and your fix.**
- **How OAuth, JWT and protected API behaviour were verified:** `npm test` checks that all four capsule routes return 401 for missing, fake, wrongly signed and expired tokens, that login sets a Secure HttpOnly state cookie, and that a wrong state issues no token. **TODO: confirm you ran it, then add your deployed checks (GitHub login, cookie flags in DevTools, both cURL tests).**
- **How CRUD and ownership were verified:** `npm test` runs create, read, update and delete, confirms a browser-supplied `user_id` is ignored, and confirms a second test user cannot list, update or delete the first user's record. **TODO: add your manual CRUD check on the deployed app.**
- **Implementation decision:** Express serves both the built React app and the API from one origin. This lets the `SameSite=Lax` HttpOnly cookie work without CORS, and means there is only one service to deploy and configure.
