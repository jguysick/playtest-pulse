import { useEffect, useState } from 'react';
import MakerPanel from './components/MakerPanel';
import PulseMark from './components/PulseMark';
import TesterPanel from './components/TesterPanel';

type Role = 'tester' | 'maker';

function roleFromHash(): Role {
  return window.location.hash === '#maker' ? 'maker' : 'tester';
}

export default function App() {
  const [role, setRole] = useState<Role>(roleFromHash);

  useEffect(() => {
    const syncRole = () => setRole(roleFromHash());
    window.addEventListener('hashchange', syncRole);
    return () => window.removeEventListener('hashchange', syncRole);
  }, []);

  function chooseRole(next: Role) {
    setRole(next);
    if (window.location.hash !== `#${next}`) window.location.hash = next;
  }

  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="topline">
          <span className="topline-studio">Accidental Competence Studios</span>
          <span className="topline-promise">Free tool · No account · Stays in this browser</span>
        </div>

        <div className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Field tool No. 01 / Playtesting</p>
            <h1 className="hero-title">
              <span className="hero-title-word">Playtest</span>
              <span className="hero-title-row">
                <span>Pulse</span>
                <PulseMark className="title-pulse" />
              </span>
            </h1>
            <p className="hero-lede">Testers say what broke. You see what to fix first.</p>
          </div>

          <aside className="hero-stamp" aria-hidden="true">
            <span className="stamp-small">Free to use</span>
            <strong>
              No server.
              <br />
              No account.
              <br />
              No noise.
            </strong>
            <span className="stamp-mark">ACS / 01</span>
          </aside>
        </div>
      </header>

      <nav className="role-switch" aria-label="Choose a side of the page">
        <button
          type="button"
          className={`role-tab${role === 'tester' ? ' is-active' : ''}`}
          aria-pressed={role === 'tester'}
          onClick={() => chooseRole('tester')}
        >
          <span className="role-number" aria-hidden="true">
            01
          </span>
          <span className="role-text">
            <strong>Tester</strong>
            <small>I played. Something went wrong.</small>
          </span>
          <span className="role-arrow" aria-hidden="true">
            →
          </span>
        </button>

        <button
          type="button"
          className={`role-tab${role === 'maker' ? ' is-active' : ''}`}
          aria-pressed={role === 'maker'}
          onClick={() => chooseRole('maker')}
        >
          <span className="role-number" aria-hidden="true">
            02
          </span>
          <span className="role-text">
            <strong>Maker</strong>
            <small>I have a pile of reports.</small>
          </span>
          <span className="role-arrow" aria-hidden="true">
            →
          </span>
        </button>
      </nav>

      <main>
        <div className="role-panel" hidden={role !== 'tester'}>
          <TesterPanel />
        </div>
        <div className="role-panel" hidden={role !== 'maker'}>
          <MakerPanel />
        </div>
      </main>

      <footer className="site-footer">
        <PulseMark className="footer-mark" />
        <div className="footer-copy">
          <p>
            <strong>Playtest Pulse</strong> is a free tool from Accidental Competence Studios.
          </p>
          <p>
            No sign-in, no upload, no tracking. Close the tab and your text is gone. Version 1.0.
          </p>
        </div>
      </footer>
    </div>
  );
}
