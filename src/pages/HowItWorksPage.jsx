import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, Coins, Flag, RotateCcw, Star } from 'lucide-react';
import { getCancellationRefund } from '../lib/rules.js';

const RULE_TILES = [
  {
    target: 10,
    suffix: '',
    title: 'Free credits to start',
    desc: 'Every new member gets 10 credits, enough for a few sessions.',
    bg: 'var(--primary-soft)',
  },
  {
    target: 3,
    suffix: '',
    title: 'Active bookings',
    desc: 'Hold up to 3 booked sessions at once. No two can overlap.',
    bg: 'var(--accent)',
  },
  {
    target: 2,
    suffix: 'h',
    title: 'Cancellation window',
    desc: 'Cancel at least 2 hours before the start for a full refund.',
    bg: 'var(--surface)',
  },
  {
    target: 50,
    suffix: '%',
    title: 'Late cancel refund',
    desc: 'Under 2 hours, you get half back, rounded down.',
    bg: '#FFE4E1',
  },
];

const WHEN_OPTIONS = [
  { label: '5 hours before', ms: 5 * 60 * 60 * 1000 },
  { label: '2 hours before', ms: 2 * 60 * 60 * 1000 },
  { label: '1 hour before', ms: 1 * 60 * 60 * 1000 },
];

const FAQS = [
  {
    q: 'What if I run out of credits?',
    a: 'Publish a skill offer in Mentor Desk and teach a session. Once you mark it completed after its start time, the credits are added to your wallet.',
  },
  {
    q: 'Can I book my own offer?',
    a: 'No, SkillSwap blocks self-booking so credits only move between peers. You can still see your own offers in Explore with a "Your offer" badge.',
  },
  {
    q: 'What happens if the mentor never completes the session?',
    a: 'Credits stay out of the mentor’s wallet until they click "Mark Completed" after the start time. If the session hasn’t been completed, you can still cancel it.',
  },
  {
    q: 'Can I rate twice?',
    a: 'No, each completed session can be rated 1 to 5 stars only once. Your rating immediately updates the offer’s average.',
  },
  {
    q: 'Do my credits reset?',
    a: 'No, your balance and ledger stay saved in your browser across refreshes. They only reset if you click "Reset demo" in the footer.',
  },
];

function useRevealOnce(ref) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref]);
  return visible;
}

export default function HowItWorksPage() {
  const [calcCost, setCalcCost] = useState(3);
  const [calcWhenIdx, setCalcWhenIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const [coinBounce, setCoinBounce] = useState(false);

  const tilesRef = useRef(null);
  const timelineRef = useRef(null);
  const flowRef = useRef(null);
  const ctaRef = useRef(null);

  const tilesVisible = useRevealOnce(tilesRef);
  const timelineVisible = useRevealOnce(timelineRef);
  const flowVisible = useRevealOnce(flowRef);
  const ctaVisible = useRevealOnce(ctaRef);

  const [tileCounts, setTileCounts] = useState(RULE_TILES.map((t) => t.target));

  useEffect(() => {
    if (!tilesVisible) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setTileCounts(RULE_TILES.map((t) => t.target));
      return;
    }
    const duration = 900;
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setTileCounts(RULE_TILES.map((item) => Math.round(item.target * eased)));
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setTileCounts(RULE_TILES.map((item) => item.target));
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [tilesVisible]);

  const now = Date.now();
  const selectedWhen = WHEN_OPTIONS[calcWhenIdx];
  const refundResult = getCancellationRefund({ cost: calcCost }, now + selectedWhen.ms, now);
  const isFullRefund = refundResult === calcCost;

  const [displayRefund, setDisplayRefund] = useState(refundResult);
  useEffect(() => {
    setCoinBounce(true);
    const timer = setTimeout(() => setCoinBounce(false), 450);
    const startVal = displayRefund;
    const diff = refundResult - startVal;
    if (diff === 0) return () => clearTimeout(timer);
    const duration = 300;
    const start = performance.now();
    let frame;
    const tick = (tNow) => {
      const t = Math.min(1, (tNow - start) / duration);
      setDisplayRefund(Math.round(startVal + diff * t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else setDisplayRefund(refundResult);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [refundResult]);

  return (
    <div className="hiw-page">
      {/* 1. HEADER BAND */}
      <section className="band-soft" style={{ padding: '56px 0' }}>
        <div className="container">
          <span className="badge badge-yellow hiw-pill-in" style={{ marginBottom: 16 }}>
            Every change shows up in your ledger
          </span>
          <h1 className="hiw-title-words">
            <span className="hiw-word" style={{ '--d': '0ms' }}>How</span>{' '}
            <span className="hiw-word hiw-mark-wrap" style={{ '--d': '80ms' }}>
              <span className="hiw-mark-bg" aria-hidden="true" />
              <span style={{ position: 'relative', zIndex: 1 }}>time credits</span>
            </span>{' '}
            <span className="hiw-word" style={{ '--d': '160ms' }}>work</span>
          </h1>
          <p className="hiw-sub-in" style={{ color: 'var(--ink-muted)', fontSize: '18px', maxWidth: 640, margin: 0 }}>
            Teach to earn credits. Spend them to learn. Every credit is tracked, nothing is lost.
          </p>
        </div>
      </section>

      {/* 2. RULE TILES */}
      <section className="page-section" ref={tilesRef}>
        <div className="container">
          <h2 style={{ marginBottom: 28 }}>The four core rules</h2>
          <div className={`hiw-tiles-grid ${tilesVisible ? 'is-revealed' : ''}`}>
            {RULE_TILES.map((tile, idx) => (
              <div
                key={tile.title}
                className="card hiw-tile"
                tabIndex={0}
                style={{
                  backgroundColor: tile.bg,
                  color: '#101B3D',
                  '--stagger': `${idx * 100}ms`,
                }}
              >
                <div className="hiw-tile-num">
                  {tileCounts[idx]}
                  {tile.suffix}
                </div>
                <h3 style={{ marginBottom: 6, color: '#101B3D' }}>{tile.title}</h3>
                <p style={{ margin: 0, fontSize: '15px', color: '#101B3D' }}>{tile.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. CANCELLATION TIMELINE */}
      <section className="page-section band-soft" ref={timelineRef} style={{ borderTop: '2px solid var(--ink)' }}>
        <div className="container">
          <h2 style={{ marginBottom: 24 }}>Cancellation timeline</h2>

          <div className={`hiw-timeline ${timelineVisible ? 'is-revealed' : ''}`}>
            <div
              className="hiw-timeline-zone hiw-zone-green"
              data-tip="Full refund"
              tabIndex={0}
              style={{ backgroundColor: 'var(--success-soft)' }}
            >
              <strong>2+ hours before: full refund, slot reopens</strong>
            </div>
            <div className="hiw-timeline-marker">
              <span className="badge badge-yellow hiw-marker-pill">2 hours before start</span>
            </div>
            <div
              className="hiw-timeline-zone hiw-zone-yellow"
              data-tip="50% back"
              tabIndex={0}
              style={{ backgroundColor: 'var(--warning-soft)' }}
            >
              <strong>Under 2 hours: 50% back, rounded down</strong>
            </div>
            <div className="hiw-timeline-flag">
              <Flag size={16} strokeWidth={2} />
              <span>Session starts</span>
            </div>
          </div>

          <p className={`hiw-timeline-example ${timelineVisible ? 'is-revealed' : ''}`} style={{ marginTop: 16, marginBottom: 0, fontWeight: 600 }}>
            Example — Cost 3 credits: cancel early = 3 back, cancel late = 1 back.
          </p>
        </div>
      </section>

      {/* 4. TRY IT CALCULATOR (left-aligned inside shared 1200px container) */}
      <section className="page-section">
        <div className="container">
          <h2 style={{ marginBottom: 20 }}>Try it: refund calculator</h2>
          <div className="card" style={{ maxWidth: 720, display: 'grid', gap: 20 }}>
            <div className="field">
              <span style={{ fontSize: '14px', fontWeight: 700 }}>Session cost</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                {[1, 2, 3, 4, 5].map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`badge hiw-calc-pill ${calcCost === c ? 'badge-yellow is-selected' : 'badge-outline'}`}
                    onClick={() => setCalcCost(c)}
                  >
                    {c} cr
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span style={{ fontSize: '14px', fontWeight: 700 }}>Cancel when?</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                {WHEN_OPTIONS.map((opt, idx) => (
                  <button
                    key={opt.label}
                    type="button"
                    className={`badge hiw-calc-pill ${calcWhenIdx === idx ? 'badge-yellow is-selected' : 'badge-outline'}`}
                    onClick={() => setCalcWhenIdx(idx)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="hiw-calc-result"
              style={{
                backgroundColor: isFullRefund ? 'var(--success-soft)' : 'var(--warning-soft)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Coins
                  size={24}
                  strokeWidth={2}
                  className={coinBounce ? 'hiw-coin-bounce' : ''}
                />
                <div
                  key={`${calcCost}-${calcWhenIdx}`}
                  className="hiw-result-num"
                  style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800 }}
                >
                  You get back {displayRefund} credit{displayRefund === 1 ? '' : 's'}
                </div>
              </div>
              <p style={{ margin: '6px 0 0', fontSize: '14px', color: 'var(--ink-muted)' }}>
                {isFullRefund
                  ? 'Full refund because you cancelled at least 2 hours before the start.'
                  : '50% refund rounded down because you cancelled under 2 hours before the start.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FOLLOW A CREDIT */}
      <section className="page-section band-soft" ref={flowRef} style={{ borderTop: '2px solid var(--ink)' }}>
        <div className="container">
          <h2 style={{ marginBottom: 28 }}>Follow a credit</h2>
          <div className={`hiw-flow ${flowVisible ? 'is-revealed' : ''}`}>
            {[
              { num: '1', icon: Coins, title: 'Book', desc: 'Credits leave your wallet' },
              { num: '2', icon: BookOpen, title: 'Session happens', desc: 'Live 1-on-1 peer learning' },
              { num: '3', icon: CheckCircle2, title: 'Completed', desc: 'Mentor earns the credits' },
              { num: '4', icon: Star, title: 'Rate', desc: 'One rating per session' },
            ].map((step, i) => {
              const Icon = step.icon;
              return (
                <React.Fragment key={step.num}>
                  <div className="card hiw-flow-step" tabIndex={0} style={{ flex: 1, minWidth: 180, '--stagger': `${i * 150}ms` }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                      <span className="badge badge-yellow">{step.num}</span>
                      <Icon size={20} strokeWidth={2} className="hiw-step-icon" />
                    </div>
                    <h3 style={{ marginBottom: 4 }}>{step.title}</h3>
                    <p style={{ margin: 0, fontSize: '14px', color: 'var(--ink-muted)' }}>{step.desc}</p>
                    {i === 0 && (
                      <div className="hiw-cancel-branch">
                        <RotateCcw size={14} strokeWidth={2} />
                        Cancelled → Refund to your wallet
                      </div>
                    )}
                  </div>
                  {i < 3 && (
                    <div className="hiw-flow-arrow" aria-hidden="true">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                        <path
                          className="hiw-arrow-path"
                          d="M5 12h14M13 6l6 6-6 6"
                          stroke="var(--ink)"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. FAQ */}
      <section className="page-section">
        <div className="container" style={{ maxWidth: 820 }}>
          <h2 style={{ marginBottom: 24 }}>Common questions</h2>
          <div style={{ display: 'grid', gap: 12 }}>
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    className="hiw-faq-btn"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      strokeWidth={2}
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 220ms ease-out',
                        flexShrink: 0,
                      }}
                    />
                  </button>
                  <div className={`hiw-faq-panel ${isOpen ? 'is-open' : ''}`}>
                    <div className="hiw-faq-inner">
                      <p style={{ margin: 0, padding: '0 20px 16px', color: 'var(--ink-muted)', fontSize: '15px' }}>
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. CTA BAND */}
      <section
        ref={ctaRef}
        style={{
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: '#101B3D',
          color: '#FFF8EC',
          padding: '64px 0',
          borderTop: '2px solid var(--ink)',
        }}
      >
        <svg className="hiw-cta-deco" width="32" height="32" viewBox="0 0 32 32" style={{ top: 20, left: '8%' }} aria-hidden="true">
          <path d="M16 2l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#FFC93C" />
        </svg>
        <svg className="hiw-cta-deco" width="24" height="24" viewBox="0 0 24 24" style={{ bottom: 22, right: '10%', animationDelay: '1.5s' }} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#4DB8FF" />
        </svg>

        <div className={`container hiw-cta-inner ${ctaVisible ? 'is-revealed' : ''}`} style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <h2 style={{ color: '#FFF8EC', marginBottom: 20 }}>Ready to swap a skill?</h2>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 16 }}>
            <Link to="/explore" className="btn btn-primary hiw-cta-primary">
              Explore skills
              <ArrowRight size={16} strokeWidth={2} className="hiw-cta-arrow" />
            </Link>
            <Link to="/wallet" className="btn btn-secondary hiw-cta-secondary">
              View your wallet
            </Link>
          </div>
        </div>
      </section>

      <style>{`
        .hiw-tiles-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 24px;
        }
        @media (min-width: 640px) {
          .hiw-tiles-grid { grid-template-columns: repeat(2, 1fr); }
        }
        @media (min-width: 1024px) {
          .hiw-tiles-grid { grid-template-columns: repeat(4, 1fr); }
        }
        .hiw-tile-num {
          font-family: var(--font-display);
          font-size: 64px;
          font-weight: 800;
          line-height: 1;
          margin-bottom: 12px;
          transition: transform 180ms ease-out;
          transform-origin: left center;
        }
        .hiw-timeline {
          display: flex;
          flex-direction: column;
          border: 2px solid var(--ink);
          border-radius: var(--radius-card);
          overflow: visible;
          background: var(--surface);
        }
        .hiw-timeline-zone {
          position: relative;
          padding: 18px 20px;
          flex: 1;
          transition: filter 180ms ease-out;
        }
        .hiw-timeline-marker {
          padding: 10px 16px;
          background: var(--surface);
          border-top: 2px solid var(--ink);
          border-bottom: 2px solid var(--ink);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .hiw-timeline-flag {
          padding: 14px 18px;
          background: #101B3D;
          color: #FFF8EC;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        @media (min-width: 768px) {
          .hiw-timeline { flex-direction: row; align-items: stretch; }
          .hiw-timeline-marker {
            border-top: none;
            border-bottom: none;
            border-left: 2px solid var(--ink);
            border-right: 2px solid var(--ink);
          }
        }
        .hiw-calc-pill {
          cursor: pointer;
          min-height: 44px;
          padding: 6px 16px;
          font-size: 14px;
          transition: transform 160ms ease-out, background-color 200ms ease-out;
        }
        .hiw-calc-result {
          padding: 18px;
          border-radius: var(--radius-input);
          border: 2px solid var(--ink);
          transition: background-color 250ms ease-out;
        }
        .hiw-flow {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .hiw-flow-arrow {
          display: flex;
          justify-content: center;
          transform: rotate(90deg);
        }
        @media (min-width: 900px) {
          .hiw-flow { flex-direction: row; align-items: stretch; }
          .hiw-flow-arrow { align-items: center; transform: none; }
        }
        .hiw-cancel-branch {
          margin-top: 12px;
          padding-top: 10px;
          border-top: 2px dashed var(--ink);
          font-size: 13px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .hiw-faq-btn {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 16px 20px;
          background: transparent;
          border: none;
          text-align: left;
          font-weight: 700;
          cursor: pointer;
          min-height: 52px;
          transition: background-color 160ms ease-out;
        }
        .hiw-faq-panel {
          display: grid;
          grid-template-rows: 0fr;
          transition: grid-template-rows 250ms ease-out;
        }
        .hiw-faq-panel.is-open {
          grid-template-rows: 1fr;
        }
        .hiw-faq-inner { overflow: hidden; }
        .hiw-cta-deco {
          display: none;
          position: absolute;
        }
        @media (min-width: 768px) {
          .hiw-cta-deco { display: block; }
        }
        .hiw-mark-wrap {
          position: relative;
          display: inline-block;
          padding: 0 8px;
        }
        .hiw-mark-bg {
          position: absolute;
          inset: 0;
          background-color: var(--accent);
          border-radius: 6px;
          z-index: 0;
        }

        /* Hover effects only on hover-capable devices + matching focus-visible */
        @media (hover: hover) {
          .hiw-tile:hover {
            transform: translate(-4px, -4px);
            box-shadow: 8px 8px 0 var(--ink);
          }
          .hiw-tile:hover .hiw-tile-num { transform: scale(1.06); }
          .hiw-calc-pill:hover { transform: translateY(-2px); }
          .hiw-flow-step:hover {
            transform: translate(-4px, -4px);
            box-shadow: 8px 8px 0 var(--ink);
          }
          .hiw-flow-step:hover .hiw-step-icon { animation: iconWiggle 400ms ease-out; }
          .hiw-faq-btn:hover { background-color: var(--primary-soft); }
          .hiw-cta-primary:hover .hiw-cta-arrow { transform: translateX(4px); }
          .hiw-cta-secondary:hover { background-color: var(--primary-soft); }
          .hiw-timeline-zone:hover { filter: brightness(0.97); }
          .hiw-timeline-zone:hover::after {
            content: attr(data-tip);
            position: absolute;
            top: -34px;
            left: 16px;
            background: #101B3D;
            color: #FFF8EC;
            font-size: 12px;
            font-weight: 700;
            padding: 4px 10px;
            border-radius: 999px;
            white-space: nowrap;
          }
        }
        .hiw-tile:focus-visible,
        .hiw-flow-step:focus-visible {
          transform: translate(-4px, -4px);
          box-shadow: 8px 8px 0 var(--ink);
        }
        .hiw-tile:active {
          transform: translate(2px, 2px);
          box-shadow: 2px 2px 0 var(--ink);
        }
        .hiw-calc-pill:active { transform: scale(0.96); }
        .hiw-cta-arrow { transition: transform 180ms ease-out; }

        /* Animations strictly inside prefers-reduced-motion: no-preference */
        @media (prefers-reduced-motion: no-preference) {
          .hiw-pill-in {
            animation: pillFadeDown 500ms cubic-bezier(0.22, 1, 0.36, 1) both;
          }
          .hiw-word {
            display: inline-block;
            animation: wordRise 550ms cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms) both;
          }
          .hiw-mark-bg {
            transform-origin: left center;
            animation: markDraw 500ms cubic-bezier(0.22, 1, 0.36, 1) 280ms both;
          }
          .hiw-sub-in {
            animation: fadeUp 550ms cubic-bezier(0.22, 1, 0.36, 1) 360ms both;
          }
          .hiw-tiles-grid.is-revealed .hiw-tile {
            animation: fadeUp 550ms cubic-bezier(0.22, 1, 0.36, 1) var(--stagger, 0ms) both;
          }
          .hiw-timeline.is-revealed .hiw-zone-green {
            transform-origin: left center;
            animation: sweepX 500ms cubic-bezier(0.22, 1, 0.36, 1) both;
          }
          .hiw-timeline.is-revealed .hiw-zone-yellow {
            transform-origin: left center;
            animation: sweepX 500ms cubic-bezier(0.22, 1, 0.36, 1) 150ms both;
          }
          .hiw-timeline.is-revealed .hiw-timeline-flag {
            animation: slideInRight 500ms cubic-bezier(0.22, 1, 0.36, 1) 300ms both;
          }
          .hiw-timeline.is-revealed .hiw-marker-pill {
            animation: markerPulse 3s ease-in-out 600ms infinite;
          }
          .hiw-timeline-example.is-revealed {
            animation: fadeUp 500ms cubic-bezier(0.22, 1, 0.36, 1) 450ms both;
          }
          .hiw-calc-pill.is-selected {
            animation: pillSpring 260ms ease-out;
          }
          .hiw-result-num {
            animation: resultSlide 200ms ease-out;
          }
          .hiw-coin-bounce {
            animation: coinBounce 400ms ease-out;
          }
          .hiw-flow.is-revealed .hiw-flow-step {
            animation: fadeUp 550ms cubic-bezier(0.22, 1, 0.36, 1) var(--stagger, 0ms) both;
          }
          .hiw-flow.is-revealed .hiw-arrow-path {
            stroke-dasharray: 40;
            stroke-dashoffset: 40;
            animation: drawArrow 450ms ease-out 300ms forwards;
          }
          .hiw-cta-inner.is-revealed {
            animation: fadeUp 550ms cubic-bezier(0.22, 1, 0.36, 1) both;
          }
          .hiw-cta-deco {
            animation: floatSlow 6s ease-in-out infinite;
          }
        }

        @keyframes pillFadeDown {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes wordRise {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes markDraw {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes sweepX {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes markerPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.06); }
        }
        @keyframes pillSpring {
          0% { transform: scale(0.94); }
          60% { transform: scale(1.05); }
          100% { transform: scale(1); }
        }
        @keyframes resultSlide {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes coinBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        @keyframes drawArrow {
          to { stroke-dashoffset: 0; }
        }
        @keyframes iconWiggle {
          0%, 100% { transform: rotate(0deg); }
          30% { transform: rotate(-6deg); }
          65% { transform: rotate(6deg); }
        }
        @keyframes floatSlow {
          0%, 100% { transform: translateY(-8px); }
          50% { transform: translateY(8px); }
        }
      `}</style>
    </div>
  );
}
