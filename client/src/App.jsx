import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Lock,
  LogOut,
  Mail,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
} from 'lucide-react';
import HorizontalReel from './components/HorizontalReel';
import ChristmasTree from './components/ChristmasTree';
import { christmasLofi } from './utils/christmasLofi';

const SESSION_KEY = 'secret_santa_email';

const LIGHT_COLORS = ['red', 'green', 'gold', 'red', 'green', 'gold'];

const BG_FESTIVE_ITEMS = [
  '❄', '🎄', '❄', '🎁', '❄', '🎅',
  '⭐', '❄', '🔔', '❄', '⛄', '❄',
  '🎄', '❄', '🎁', '❄', '⭐', '❄',
  '🦌', '❄', '🔔', '❄', '🎅', '❄',
];

export default function App() {
  const [emailInput, setEmailInput] = useState('');
  const [sessionEmail, setSessionEmail] = useState('');
  const [employee, setEmployee] = useState(null);
  const [alreadyAllotted, setAlreadyAllotted] = useState(false);
  const [reelNames, setReelNames] = useState([]);
  const [stats, setStats] = useState({ totalParticipants: 24, allottedCount: 0 });
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [error, setError] = useState('');
  const [musicOn, setMusicOn] = useState(false);
  const [userStopped, setUserStopped] = useState(false);

  const authenticate = async (emailToCheck, { silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToCheck }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (!silent) {
          setError(data.error || 'Access denied.');
        } else {
          sessionStorage.removeItem(SESSION_KEY);
        }
        return false;
      }

      sessionStorage.setItem(SESSION_KEY, emailToCheck.trim());
      setSessionEmail(emailToCheck.trim());
      setEmployee(data.employee);
      setAlreadyAllotted(Boolean(data.alreadyAllotted));
      setReelNames(data.reelNames || []);
      setStats({
        totalParticipants: data.totalParticipants ?? 24,
        allottedCount: data.allottedCount ?? 0,
      });
      return true;
    } catch {
      if (!silent) {
        setError('Unable to reach the Secret Santa server. Please try again.');
      }
      return false;
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetch('/api/stats')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.allottedCount === 'number') {
          setStats({
            totalParticipants: data.totalParticipants ?? 24,
            allottedCount: data.allottedCount,
          });
        }
      })
      .catch(() => {});

    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      authenticate(saved, { silent: true }).finally(() => setRestoring(false));
    } else {
      setRestoring(false);
    }
  }, []);

  // Play Jingle Bells automatically on first user gesture (iOS Safari requires a real tap/click)
  useEffect(() => {
    const events = ['pointerdown', 'click', 'keydown', 'touchstart'];

    const cleanup = () => {
      events.forEach((ev) => window.removeEventListener(ev, tryStart));
    };

    const tryStart = () => {
      if (userStopped) {
        cleanup();
        return;
      }
      const started = christmasLofi.start();
      if (started) {
        setMusicOn(true);
        cleanup();
      }
    };

    events.forEach((ev) => window.addEventListener(ev, tryStart));
    return cleanup;
  }, [userStopped]);

  const handleToggleMusic = () => {
    if (musicOn) {
      christmasLofi.stop();
      setMusicOn(false);
      setUserStopped(true);
    } else {
      setUserStopped(false);
      const started = christmasLofi.start();
      setMusicOn(started);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const trimmed = emailInput.trim();
    if (!trimmed) {
      setError('Please enter your registered work email ID.');
      return;
    }
    await authenticate(trimmed);
  };

  const handleRequestSpin = async () => {
    const res = await fetch('/api/spin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: sessionEmail }),
    });
    const data = await res.json();

    if (res.status === 409 || data.alreadyAllotted) {
      setAlreadyAllotted(true);
      throw new Error(data.message || 'Your Secret Santa match has already been allotted.');
    }

    if (!res.ok) {
      throw new Error(data.error || 'Could not complete the draw.');
    }

    setStats((prev) => ({
      ...prev,
      allottedCount: prev.allottedCount + 1,
    }));

    return data.recipientName;
  };

  const handleSignOut = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setSessionEmail('');
    setEmployee(null);
    setAlreadyAllotted(false);
    setReelNames([]);
    setEmailInput('');
    setError('');
  };

  return (
    <div className="app-shell">
      <div className="festive-bg" />
      <ChristmasTree className="corner-tree corner-tree-left" />
      <ChristmasTree className="corner-tree corner-tree-right" />
      <div className="snowflakes" aria-hidden="true">
        {BG_FESTIVE_ITEMS.map((symbol, i) => (
          <span
            key={i}
            className={`snowflake snowflake-${(i % 6) + 1} ${symbol === '❄' ? 'is-snow' : 'is-festive-icon'}`}
            style={{
              left: `${(i * 4.2 + 2) % 96}%`,
              animationDelay: `${(i * 0.85) % 10}s`,
            }}
          >
            {symbol}
          </span>
        ))}
      </div>

      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <img
              src="/images/claaps-logo.png"
              alt="Claaps Logo"
              className="brand-logo-img"
            />
          </div>
          <div>
            <div className="brand-title">Claaps Secret Santa</div>
            <div className="brand-sub">Christmas Gift Exchange • 2026</div>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className={`music-pill ${musicOn ? 'is-playing' : ''}`}
            onClick={handleToggleMusic}
            aria-label={musicOn ? 'Stop Jingle Bells music' : 'Play Jingle Bells music'}
          >
            {musicOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <span>{musicOn ? 'Stop Music' : 'Play Music'}</span>
          </button>

          <div className="status-pill">
            <span className="status-dot" />
            <span>
              {stats.allottedCount} / {stats.totalParticipants} Matched
            </span>
          </div>
        </div>
      </header>

      <main className="main-stage">
        {restoring ? (
          <div className="glass-card" style={{ maxWidth: 480, margin: '0 auto', textAlign: 'center' }}>
            <p className="hero-copy" style={{ marginBottom: 0 }}>
              Unwrapping your Christmas session...
            </p>
          </div>
        ) : !employee ? (
          <section className="glass-card login-split-card">
            <div className="fairy-lights" aria-hidden="true">
              {Array.from({ length: 14 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`bulb bulb-${LIGHT_COLORS[idx % LIGHT_COLORS.length]}`}
                />
              ))}
            </div>

            <div className="login-split-grid">
              <div className="santa-showcase">
                <img
                  src="/images/santa-hero.jpg"
                  alt="Festive Santa Claus holding a Christmas gift"
                  className="santa-photo"
                />
                <div className="santa-overlay-badge">
                  <Trees size={15} />
                  <span>Ho Ho Ho • Claaps 2026</span>
                </div>
              </div>

              <div className="login-form-pane">
                <div className="eyebrow">
                  <Sparkles size={13} />
                  <span>Secret Santa Draw</span>
                </div>
                <h1 className="hero-heading">Unwrap Your Secret Santa Match</h1>
                <p className="hero-copy">
                  Sign in with your registered Claaps email address to spin the holiday
                  reel. Every colleague gets one confidential draw!
                </p>
                <div className="rule-callout">
                  <strong>Rule:</strong> You can log in and spin <strong>only once</strong>.
                  After your match is revealed, you cannot draw again.
                </div>

                <form onSubmit={handleLoginSubmit} noValidate>
                  <label htmlFor="email-input" className="field-label">
                    Work Email Address
                    Claaps / Company Email
                  </label>
                  <p className="field-hint">
                    Sign in with your Claaps mail or company mail to continue.
                  </p>
                  <div className="input-wrap">
                    <Mail size={18} className="input-icon" />
                    <input
                      id="email-input"
                      type="email"
                      className="text-input"
                      placeholder="name@claaps.com"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        if (error) setError('');
                      }}
                      autoComplete="email"
                      autoFocus
                    />
                  </div>

                  {error && (
                    <div className="error-banner" role="alert">
                      <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>{error}</span>
                    </div>
                  )}

                  <button type="submit" className="btn-primary" disabled={loading}>
                    <span>{loading ? 'Checking Holiday List...' : 'Continue to Draw'}</span>
                    <ArrowRight size={18} />
                  </button>
                </form>
              </div>
            </div>
          </section>
        ) : (
          <section className="glass-card">
            <div className="fairy-lights" aria-hidden="true">
              {Array.from({ length: 14 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`bulb bulb-${LIGHT_COLORS[idx % LIGHT_COLORS.length]}`}
                />
              ))}
            </div>

            <div className="stage-header-festive">
              <img
                src="/images/santa-hero.jpg"
                alt="Santa Claus"
                className="santa-avatar"
              />
              <div>
                <h2 className="welcome-name">Merry Christmas, {employee.name}!</h2>
                <p className="welcome-sub">
                  {alreadyAllotted
                    ? 'Your Secret Santa match has already been locked.'
                    : 'Spin the Christmas reel below to reveal who you will be gifting.'}
                </p>
              </div>
            </div>

            {alreadyAllotted ? (
              <div className="locked-panel" role="status">
                <div className="locked-icon-ring">
                  <Lock size={28} />
                </div>
                <h3 className="locked-title">Match Already Allotted</h3>
                <p className="locked-copy">
                  We have already allotted a Secret Santa match to you. To keep your
                  recipient confidential, the name is hidden after your initial reveal and
                  you cannot spin again.
                </p>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={handleSignOut}
                  style={{ margin: '0 auto' }}
                >
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <HorizontalReel
                reelNames={reelNames}
                onRequestSpin={handleRequestSpin}
              />
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        🎄 Confidential 1-to-1 Christmas Exchange •  No self-matching
      </footer>
    </div>
  );
}
