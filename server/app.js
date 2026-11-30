import express from 'express';
import cookieParser from 'cookie-parser';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { authRoutes, readUser, requireAuth } from './auth.js';
import { capsuleRoutes } from './capsules.js';

const distDir = fileURLToPath(new URL('../dist', import.meta.url));

export function createApp(config, db) {
  const app = express();
  const auth = requireAuth(config.jwtSecret);

  app.disable('x-powered-by');
  app.use(cookieParser());

  // Public health check.
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  // API responses contain private data, so they must not be cached.
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.use('/auth', authRoutes(config));
  app.get('/api/me', auth, (req, res) => res.json(req.user));
  app.use('/api/capsules', capsuleRoutes(db, auth));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  // The dashboard page itself is protected on the server too.
  app.get('/dashboard', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!readUser(req, config.jwtSecret)) return res.redirect('/login');
    next();
  });

  // React frontend (same origin as the API, so no CORS is needed).
  app.use(express.static(distDir, { index: false }));
  app.get('*', (req, res) => res.sendFile(join(distDir, 'index.html')));

  app.use((error, req, res, next) => {
    const status = error.status || 500;
    if (status >= 500) console.error(error);
    res.status(status).json({ error: status >= 500 ? 'Server error' : 'Invalid request' });
  });

  return app;
}
