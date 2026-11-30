import { useEffect, useState } from 'react';
import { api } from '../api.js';
import CapsuleForm from './CapsuleForm.jsx';

// SQLite CURRENT_TIMESTAMP is UTC without a zone marker.
const formatDate = (value) => new Date(`${value.replace(' ', 'T')}Z`).toLocaleString();

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [capsules, setCapsules] = useState([]);
  const [editing, setEditing] = useState(null); // null, 'new' or a capsule
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.me(), api.list()])
      .then(([me, list]) => {
        setUser(me);
        setCapsules(list);
      })
      .catch((err) => setError(err.message));
  }, []);

  async function save(form) {
    if (editing === 'new') {
      const created = await api.create(form);
      setCapsules((list) => [created, ...list]);
    } else {
      const updated = await api.update(editing.id, form);
      setCapsules((list) => list.map((c) => (c.id === updated.id ? updated : c)));
    }
    setEditing(null);
  }

  async function remove(capsule) {
    if (!window.confirm(`Delete "${capsule.prompt_title}"?`)) return;
    setError('');
    try {
      await api.remove(capsule.id);
      setCapsules((list) => list.filter((c) => c.id !== capsule.id));
      if (editing?.id === capsule.id) setEditing(null);
    } catch (err) {
      setError(err.message);
    }
  }

  async function logout() {
    try {
      await api.logout();
      window.location.assign('/');
    } catch (err) {
      setError(err.message);
    }
  }

  // Nothing protected is shown until the server has confirmed the session.
  if (!user) {
    return error ? <p className="error" role="alert">{error}</p> : <p>Loading…</p>;
  }

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>Your capsules</h1>
          <p className="muted">Signed in as {user.username} · {capsules.length} saved</p>
        </div>
        <div className="actions">
          <button className="button" onClick={() => setEditing('new')}>New capsule</button>
          <button className="button secondary" onClick={logout}>Log out</button>
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      {editing && (
        <CapsuleForm
          key={editing === 'new' ? 'new' : editing.id}
          capsule={editing === 'new' ? null : editing}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}

      {capsules.length === 0 && !editing && (
        <p className="card">No capsules yet. Choose “New capsule” to save your first prompt.</p>
      )}

      {capsules.map((c) => (
        <article className="card capsule" key={c.id}>
          <h2>{c.prompt_title}</h2>
          <p className="muted">{c.project_name} · {c.prompt_version || 'no version'} · {formatDate(c.created_at)}</p>
          <ul className="tags">
            {c.category && <li>{c.category}</li>}
            {c.usefulness && <li>{c.usefulness}</li>}
            <li>Reviewed: {c.reviewed ? 'Yes' : 'No'}</li>
            <li>Improved: {c.improved ? 'Yes' : 'No'}</li>
          </ul>
          <pre>{c.prompt_text}</pre>
          {c.response_summary && <p><strong>Response summary:</strong> {c.response_summary}</p>}
          {c.notes && <p><strong>Notes:</strong> {c.notes}</p>}
          {c.screenshot_url && (
            <p><a href={c.screenshot_url} target="_blank" rel="noreferrer">Screenshot evidence</a></p>
          )}
          <div className="actions">
            <button className="button secondary" onClick={() => { setEditing(c); window.scrollTo(0, 0); }}>Edit</button>
            <button className="button danger" onClick={() => remove(c)}>Delete</button>
          </div>
        </article>
      ))}
    </>
  );
}
