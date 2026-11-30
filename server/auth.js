// GitHub OAuth -> application JWT -> Secure, HttpOnly cookie named "token".
import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import jwt from 'jsonwebtoken';

const ISSUER = 'ai-capsule';
const SESSION_SECONDS = 2 * 60 * 60;
const COOKIE = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' };

export function signToken(user, secret) {
  return jwt.sign({ username: user.username }, secret, {
    algorithm: 'HS256',
    expiresIn: SESSION_SECONDS,
    issuer: ISSUER,
    subject: String(user.id),
  });
}

// Returns the verified user, or null for a missing, forged or expired token.
export function readUser(req, secret) {
  const token = req.cookies?.token;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'], issuer: ISSUER });
    if (!payload.sub) return null;
    return { id: payload.sub, username: payload.username };
  } catch {
    return null;
  }
}

export function requireAuth(secret) {
  return (req, res, next) => {
    const user = readUser(req, secret);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    req.user = user;
    next();
  };
}

async function fetchGitHubUser(code, config) {
  const redirectUri = `${config.appUrl}/auth/github/callback`;

  const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: config.githubClientId,
      client_secret: config.githubClientSecret,
      code,
      redirect_uri: redirectUri,
    }),
    signal: AbortSignal.timeout(10000),
  });
  const tokenData = await tokenResponse.json();
  if (!tokenData.access_token) {
    throw new Error(`GitHub token exchange failed: ${tokenData.error || tokenResponse.status}`);
  }

  const userResponse = await fetch('https://api.github.com/user', {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${tokenData.access_token}`,
      'User-Agent': 'ai-capsule',
    },
    signal: AbortSignal.timeout(10000),
  });
  const profile = await userResponse.json();
  if (!userResponse.ok || !profile.id) {
    throw new Error(`GitHub user lookup failed: ${userResponse.status}`);
  }
  // The GitHub access token is used once here and never stored.
  return { id: profile.id, username: profile.login };
}

export function authRoutes(config) {
  const router = Router();

  // Step 1: send the user to GitHub with a random "state" to block login CSRF.
  router.get('/github', (req, res) => {
    const state = randomBytes(24).toString('hex');
    res.cookie('oauth_state', state, { ...COOKIE, maxAge: 10 * 60 * 1000 });
    const params = new URLSearchParams({
      client_id: config.githubClientId,
      redirect_uri: `${config.appUrl}/auth/github/callback`,
      state,
    });
    res.redirect(`https://github.com/login/oauth/authorize?${params}`);
  });

  // Step 2: GitHub redirects back; we issue our own JWT.
  router.get('/github/callback', async (req, res) => {
    const { code, state } = req.query;
    const expected = req.cookies?.oauth_state;
    res.clearCookie('oauth_state', COOKIE);

    if (typeof code !== 'string' || !expected || state !== expected) {
      return res.redirect('/login?error=state');
    }
    try {
      const user = await fetchGitHubUser(code, config);
      res.cookie('token', signToken(user, config.jwtSecret), {
        ...COOKIE,
        maxAge: SESSION_SECONDS * 1000,
      });
      res.redirect('/dashboard');
    } catch (error) {
      console.error(error.message);
      res.redirect('/login?error=oauth');
    }
  });

  router.post('/logout', (req, res) => {
    res.clearCookie('token', COOKIE);
    res.status(204).end();
  });

  return router;
}
