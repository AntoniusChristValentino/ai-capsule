import { createRoot } from 'react-dom/client';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';

const pages = { '/': Landing, '/login': Login, '/dashboard': Dashboard };

function App() {
  // Three pages only, so normal links and the URL path are enough for routing.
  const path = window.location.pathname.replace(/(.)\/$/, '$1');
  const Page = pages[path];

  return (
    <>
      <header className="topbar">
        <a href="/" className="brand">AI Capsule</a>
        <nav>
          <a href="/">Home</a>
          <a href="/dashboard">Dashboard</a>
          <a href="/login">Log in</a>
        </nav>
      </header>
      <main>
        {Page ? <Page /> : (
          <section><h1>Page not found</h1><a href="/">Go to the home page</a></section>
        )}
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
