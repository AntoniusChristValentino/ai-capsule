// Whitelist of fields the browser may set. user_id, id and created_at are
// deliberately absent, so values sent for them are ignored.
const TEXT_LIMITS = {
  project_name: 200,
  prompt_title: 200,
  prompt_version: 50,
  prompt_text: 20000,
  response_summary: 5000,
  category: 50,
  usefulness: 50,
  screenshot_url: 2000,
  notes: 5000,
};
const REQUIRED = ['project_name', 'prompt_title', 'prompt_text'];
const BOOLEANS = ['reviewed', 'improved'];

export const FIELDS = [...Object.keys(TEXT_LIMITS), ...BOOLEANS];

export function validateCapsule(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object' };
  }
  const capsule = {};

  for (const [field, limit] of Object.entries(TEXT_LIMITS)) {
    const raw = body[field] ?? '';
    if (typeof raw !== 'string') return { error: `${field} must be text` };
    const value = raw.trim();
    if (REQUIRED.includes(field) && !value) return { error: `${field} is required` };
    if (value.length > limit) {
      return { error: `${field} must be ${limit} characters or fewer` };
    }
    capsule[field] = value;
  }

  // Only web links, so a stored "javascript:" URL can never become clickable.
  if (capsule.screenshot_url && !/^https?:\/\//i.test(capsule.screenshot_url)) {
    return { error: 'screenshot_url must start with http:// or https://' };
  }

  for (const field of BOOLEANS) {
    const raw = body[field] ?? false;
    if (![true, false, 0, 1].includes(raw)) {
      return { error: `${field} must be true or false` };
    }
    capsule[field] = raw ? 1 : 0;
  }

  return { capsule };
}
