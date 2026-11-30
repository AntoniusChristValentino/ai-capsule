// CRUD routes for /api/capsules. Every route uses the JWT middleware, and the
// owner is always req.user.id taken from the verified token.
import express, { Router } from 'express';
import { validateCapsule } from './validate.js';

const parseId = (value) => (/^[1-9]\d{0,14}$/.test(value) ? Number(value) : null);

export function capsuleRoutes(db, auth) {
  const router = Router();
  // The body is parsed only after authentication has succeeded.
  const json = express.json({ limit: '100kb' });

  router.get('/', auth, (req, res) => {
    res.json(db.list(req.user.id));
  });

  router.post('/', auth, json, (req, res) => {
    const { capsule, error } = validateCapsule(req.body);
    if (error) return res.status(400).json({ error });
    res.status(201).json(db.create(req.user.id, capsule));
  });

  router.put('/:id', auth, json, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ error: 'Capsule not found' });
    const { capsule, error } = validateCapsule(req.body);
    if (error) return res.status(400).json({ error });
    const updated = db.update(id, req.user.id, capsule);
    if (!updated) return res.status(404).json({ error: 'Capsule not found' });
    res.json(updated);
  });

  router.delete('/:id', auth, (req, res) => {
    const id = parseId(req.params.id);
    if (!id || !db.remove(id, req.user.id)) {
      return res.status(404).json({ error: 'Capsule not found' });
    }
    res.status(204).end();
  });

  return router;
}
