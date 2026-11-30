// All configuration comes from environment variables. No secrets live in the code.
export function loadConfig(env = process.env) {
  const required = ['JWT_SECRET', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET'];
  const missing = required.filter((name) => !env[name]);
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }
  if (env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }
  // RENDER_EXTERNAL_URL is set automatically by Render.
  const appUrl = (env.APP_URL || env.RENDER_EXTERNAL_URL || 'http://localhost:3000')
    .replace(/\/+$/, '');

  return {
    port: Number(env.PORT) || 3000,
    appUrl,
    jwtSecret: env.JWT_SECRET,
    githubClientId: env.GITHUB_CLIENT_ID,
    githubClientSecret: env.GITHUB_CLIENT_SECRET,
    databasePath: env.DATABASE_PATH || './data/capsules.db',
  };
}
