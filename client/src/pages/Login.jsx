const messages = {
  state: 'The login attempt expired or was invalid. Please try again.',
  oauth: 'GitHub login failed. Please try again.',
  session: 'You need to log in to continue.',
};

export default function Login() {
  const error = new URLSearchParams(window.location.search).get('error');

  return (
    <section className="card login">
      <h1>Log in</h1>
      <p>Use your GitHub account to open your private prompt library.</p>
      {messages[error] && <p className="error" role="alert">{messages[error]}</p>}
      {/* A full page navigation: Express starts the OAuth flow. */}
      <a className="button" href="/auth/github">Continue with GitHub</a>
    </section>
  );
}
