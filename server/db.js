// SQLite access using Node's built-in driver. Every query is parameterised,
// and every read/update/delete is filtered by the owner's user_id.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { FIELDS } from './validate.js';

export function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));

  const columns = FIELDS.join(', ');
  const placeholders = FIELDS.map(() => '?').join(', ');
  const assignments = FIELDS.map((f) => `${f} = ?`).join(', ');

  const list = db.prepare('SELECT * FROM capsules WHERE user_id = ? ORDER BY id DESC');
  const get = db.prepare('SELECT * FROM capsules WHERE id = ? AND user_id = ?');
  const insert = db.prepare(
    `INSERT INTO capsules (user_id, ${columns}) VALUES (?, ${placeholders})`
  );
  const update = db.prepare(
    `UPDATE capsules SET ${assignments} WHERE id = ? AND user_id = ?`
  );
  const remove = db.prepare('DELETE FROM capsules WHERE id = ? AND user_id = ?');

  const values = (capsule) => FIELDS.map((f) => capsule[f]);

  return {
    list: (userId) => list.all(userId),
    create(userId, capsule) {
      const result = insert.run(userId, ...values(capsule));
      return get.get(result.lastInsertRowid, userId);
    },
    // Returns null if the record does not exist OR belongs to someone else.
    update(id, userId, capsule) {
      const result = update.run(...values(capsule), id, userId);
      return result.changes ? get.get(id, userId) : null;
    },
    remove: (id, userId) => remove.run(id, userId).changes > 0,
    close: () => db.close(),
  };
}
