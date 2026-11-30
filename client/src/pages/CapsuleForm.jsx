import { useState } from 'react';

const empty = {
  project_name: '', prompt_title: '', prompt_version: 'v1', prompt_text: '',
  response_summary: '', category: 'Coding', usefulness: 'Good',
  reviewed: false, improved: false, screenshot_url: '', notes: '',
};

function toForm(capsule) {
  if (!capsule) return empty;
  const form = {};
  for (const key of Object.keys(empty)) form[key] = capsule[key] ?? empty[key];
  form.reviewed = Boolean(capsule.reviewed);
  form.improved = Boolean(capsule.improved);
  return form;
}

export default function CapsuleForm({ capsule, onSave, onCancel }) {
  const [form, setForm] = useState(() => toForm(capsule));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const bind = (name) => ({
    name,
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });
  const check = (name) => ({
    name,
    type: 'checkbox',
    checked: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.checked }),
  });

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(form);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>{capsule ? 'Edit capsule' : 'New capsule'}</h2>
      <div className="grid">
        <label>Project name *<input {...bind('project_name')} required maxLength="200" /></label>
        <label>Prompt title *<input {...bind('prompt_title')} required maxLength="200" /></label>
        <label>Prompt version<input {...bind('prompt_version')} maxLength="50" /></label>
        <label>Category
          <select {...bind('category')}>
            {['Coding', 'Writing', 'Research', 'Debugging', 'Study', 'Other'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>Usefulness
          <select {...bind('usefulness')}>
            <option>Good</option>
            <option>Needs Improvement</option>
          </select>
        </label>
        <label>Screenshot URL<input {...bind('screenshot_url')} type="url" placeholder="https://..." maxLength="2000" /></label>
      </div>
      <label>Prompt text *<textarea {...bind('prompt_text')} rows="5" required maxLength="20000" /></label>
      <label>Response summary<textarea {...bind('response_summary')} rows="3" maxLength="5000" /></label>
      <label>Notes<textarea {...bind('notes')} rows="2" maxLength="5000" /></label>
      <div className="checks">
        <label><input {...check('reviewed')} /> Response reviewed</label>
        <label><input {...check('improved')} /> Output improved</label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className="button" disabled={saving}>
          {saving ? 'Saving…' : capsule ? 'Save changes' : 'Create capsule'}
        </button>
        <button type="button" className="button secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
