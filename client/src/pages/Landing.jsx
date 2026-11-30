export default function Landing() {
  return (
    <>
      <section className="hero">
        <h1>Keep the prompts worth keeping</h1>
        <p>
          AI Capsule is a private library for the prompts you use with ChatGPT, Copilot,
          Gemini, Claude and other tools. Save them, review the responses and improve them.
        </p>
        <a className="button" href="/login">Get started</a>
      </section>
      <section className="features">
        <article><h2>Save</h2><p>Record each prompt with its project, version and category.</p></article>
        <article><h2>Review</h2><p>Note whether the response was checked and how useful it was.</p></article>
        <article><h2>Private</h2><p>Sign in with GitHub. Only you can see and change your records.</p></article>
      </section>
    </>
  );
}
