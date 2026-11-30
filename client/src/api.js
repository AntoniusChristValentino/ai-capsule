// All communication with Express goes through here. The browser sends the
// HttpOnly "token" cookie automatically; JavaScript never reads the JWT.
async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401) {
    window.location.assign('/login?error=session');
    throw new Error('Please log in again');
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`);
  return data;
}

export const api = {
  me: () => request('/api/me'),
  list: () => request('/api/capsules'),
  create: (capsule) => request('/api/capsules', { method: 'POST', body: capsule }),
  update: (id, capsule) => request(`/api/capsules/${id}`, { method: 'PUT', body: capsule }),
  remove: (id) => request(`/api/capsules/${id}`, { method: 'DELETE' }),
  logout: () => request('/auth/logout', { method: 'POST' }),
};
