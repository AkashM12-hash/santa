import { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { EyeOff, Sparkles } from 'lucide-react';

const CARD_WIDTH = 200;
const CARD_GAP = 14;
const STEP = CARD_WIDTH + CARD_GAP;
const TARGET_INDEX = 44;
const TOTAL_CARDS = 54;
const SPIN_DURATION_MS = 4800;

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function HorizontalReel({ reelNames, onRequestSpin }) {
  const viewportRef = useRef(null);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'spinning' | 'revealed'
  const [winnerName, setWinnerName] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [trackOffset, setTrackOffset] = useState(0);
  const [animateTransition, setAnimateTransition] = useState(false);

  // Build base list of cards for idle view
  const cards = useMemo(() => {
    const source = reelNames && reelNames.length > 0 ? reelNames : ['Secret Santa'];
    const list = [];
    for (let i = 0; i < TOTAL_CARDS; i++) {
      const name = source[i % source.length];
      list.push({ id: i, name });
    }
    if (winnerName) {
      list[TARGET_INDEX] = { id: TARGET_INDEX, name: winnerName };
    }
    return list;
  }, [reelNames, winnerName]);

  const computeOffsetForIndex = (index) => {
    const viewportWidth = viewportRef.current ? viewportRef.current.clientWidth : 740;
    return viewportWidth / 2 - (index * STEP + CARD_WIDTH / 2);
  };

  // Position reel nicely on mount / resize when idle
  useEffect(() => {
    const updatePosition = () => {
      if (phase === 'idle') {
        setAnimateTransition(false);
        setTrackOffset(computeOffsetForIndex(3));
      } else if (phase === 'revealed') {
        setAnimateTransition(false);
        setTrackOffset(computeOffsetForIndex(TARGET_INDEX));
      }
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [phase]);

  const handleSpin = async () => {
    if (phase !== 'idle') return;
    setErrorMsg('');
    setPhase('spinning');

    try {
      const recipientName = await onRequestSpin();
      setWinnerName(recipientName);
      setAnimateTransition(false);
      setTrackOffset(computeOffsetForIndex(3));

      // Trigger smooth GPU-accelerated spin on next frame
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimateTransition(true);
          setTrackOffset(computeOffsetForIndex(TARGET_INDEX));
        });
      });

      setTimeout(() => {
        setPhase('revealed');
        confetti({
          particleCount: 80,
          spread: 72,
          origin: { y: 0.62 },
          colors: ['#c81e2b', '#166534', '#ffffff', '#eab308'],
        });
      }, SPIN_DURATION_MS + 120);
    } catch (err) {
      setPhase('idle');
      setErrorMsg(err.message || 'Unable to spin right now. Please try again.');
    }
  };

  return (
    <div>
      {phase !== 'revealed' && (
        <div className="reel-frame-outer">
          <div className="reel-wrapper" ref={viewportRef} aria-label="Secret Santa Horizontal Reel">
            <div className="reel-fade-left" />
            <div className="reel-fade-right" />
            <div className="reel-pointer-top" />
            <div className="reel-center-frame">
              <span className="frame-corner tl" />
              <span className="frame-corner tr" />
              <span className="frame-corner bl" />
              <span className="frame-corner br" />
            </div>
            <div className="reel-pointer-bottom" />

            <div
              className="reel-track"
              style={{
                transform: `translate3d(${trackOffset}px, -50%, 0)`,
                transition: animateTransition
                  ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.1, 0.86, 0.16, 1)`
                  : 'none',
              }}
            >
              {cards.map((card, idx) => {
                const isWinnerCard = phase === 'revealed' && idx === TARGET_INDEX;
                return (
                  <div
                    key={card.id}
                    className={`reel-card ${isWinnerCard ? 'is-winner' : ''}`}
                  >
                    <div className="reel-card-accent" />
                    <div className="reel-monogram">{getInitials(card.name)}</div>
                    <div className="reel-name">{card.name}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="error-banner" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}

      {phase !== 'revealed' && (
        <div className="spin-actions">
          <button
            type="button"
            className="btn-primary spin-btn"
            onClick={handleSpin}
            disabled={phase === 'spinning'}
          >
            <Sparkles size={18} />
            {phase === 'spinning' ? 'Selecting Your Match...' : 'Spin the Reel'}
          </button>
          <p className="hint-text">
            You get one spin only. Your match is locked permanently once revealed.
          </p>
        </div>
      )}

      {phase === 'revealed' && winnerName && (
        <div className="reveal-frame-outer" role="status">
          <div className="reveal-panel">
            <div className="reveal-decor-top" aria-hidden="true">
              <span>🎄</span>
              <span>⭐</span>
              <span>🎉</span>
              <span>🎁</span>
              <span>🔔</span>
              <span>✨</span>
            </div>

            <div className="reveal-kicker">🎊 Congratulations! Your Secret Santa Match 🎊</div>
            <div className="reveal-name">{winnerName}</div>
            <p className="reveal-gift-msg">
              🎁 Give a memorable present to <strong>{winnerName}</strong>!
            </p>

            <div className="reveal-warning">
              <EyeOff size={16} style={{ flexShrink: 0 }} />
              <span>
                Note this name now — it will be hidden if you refresh or log in again.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
