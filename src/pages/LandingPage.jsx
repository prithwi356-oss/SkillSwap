import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, Clock, Coins, Search, Star, X } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { getOfferRating, getOpenSlotsCount } from '../lib/rules.js';
import { Avatar } from '../components/Avatar.jsx';
import { CategoryBadge } from '../components/CategoryBadge.jsx';
import { Illustration } from '../components/Illustration.jsx';

const POPULAR_CATEGORIES = ['Programming', 'Design', 'Music', 'Maths'];

const FAQ_PREVIEW = [
  {
    q: 'How do I earn more time credits?',
    a: 'Publish a skill offer in Mentor Desk. Once a student books your slot and the session start time passes, mark it completed to receive the credits.',
  },
  {
    q: 'Can I book my own skill offer?',
    a: 'No. SkillSwap blocks booking your own offers so credits only move between peers.',
  },
  {
    q: 'What happens if I cancel a session?',
    a: 'Cancel at least 2 hours before the start time for a full refund. Within 2 hours, you receive 50% rounded down.',
  },
  {
    q: 'Why can I only hold 3 active bookings?',
    a: 'Capping active bookings at 3 prevents anyone from hoarding open slots and keeps the marketplace fair.',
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

export default function LandingPage() {
  const { state } = useStore();
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  const statsRef = useRef(null);
  const featuredRef = useRef(null);
  const stepsRef = useRef(null);
  const rulesRef = useRef(null);
  const whyRef = useRef(null);
  const mentorsRef = useRef(null);
  const faqRef = useRef(null);
  const ctaRef = useRef(null);

  const statsVisible = useRevealOnce(statsRef);
  const featuredVisible = useRevealOnce(featuredRef);
  const stepsVisible = useRevealOnce(stepsRef);
  const rulesVisible = useRevealOnce(rulesRef);
  const whyVisible = useRevealOnce(whyRef);
  const mentorsVisible = useRevealOnce(mentorsRef);
  const faqVisible = useRevealOnce(faqRef);
  const ctaVisible = useRevealOnce(ctaRef);

  const memberMap = useMemo(() => {
    const map = {};
    for (const m of state.members) map[m.id] = m;
    return map;
  }, [state.members]);

  const stats = useMemo(() => {
    const completed = state.bookings.filter((b) => b.status === 'Completed').length;
    const creditsExchanged = state.ledger
      .filter((e) => e.type === 'booking')
      .reduce((acc, e) => acc + Math.abs(e.amount), 0);
    return {
      offers: state.offers.length,
      completed,
      creditsExchanged,
      members: state.members.length,
    };
  }, [state.offers.length, state.bookings, state.ledger, state.members.length]);

  const statTargets = useMemo(
    () => [stats.offers, stats.completed, stats.creditsExchanged, stats.members],
    [stats]
  );
  const [statCounts, setStatCounts] = useState(statTargets);

  useEffect(() => {
    if (!statsVisible) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setStatCounts(statTargets);
      return;
    }
    const duration = 900;
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setStatCounts(statTargets.map((val) => Math.round(val * eased)));
      if (t < 1) frame = requestAnimationFrame(tick);
      else setStatCounts(statTargets);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [statsVisible, statTargets]);

  // Fix (d): fill up to at least 3 mentors ranked by completed sessions, then by number of offers
  const topMentors = useMemo(() => {
    if (state.members.length === 0) return [];
    const completedCounts = {};
    for (const b of state.bookings) {
      if (b.status !== 'Completed') continue;
      const offer = state.offers.find((o) => o.id === b.offerId);
      if (offer) completedCounts[offer.mentorId] = (completedCounts[offer.mentorId] || 0) + 1;
    }

    const offerCounts = {};
    for (const o of state.offers) {
      offerCounts[o.mentorId] = (offerCounts[o.mentorId] || 0) + 1;
    }

    return state.members
      .map((mentor) => {
        const taught = completedCounts[mentor.id] || 0;
        const offersCount = offerCounts[mentor.id] || 0;
        const mentorOffers = state.offers.filter((o) => o.mentorId === mentor.id);
        let sum = 0;
        let cnt = 0;
        for (const o of mentorOffers) {
          const r = getOfferRating(o, state.bookings);
          if (r.count > 0) {
            sum += r.average * r.count;
            cnt += r.count;
          }
        }
        return {
          mentor,
          taught,
          offersCount,
          avgRating: cnt > 0 ? (sum / cnt).toFixed(1) : 'New',
        };
      })
      .sort((a, b) => b.taught - a.taught || b.offersCount - a.offersCount)
      .slice(0, 4);
  }, [state.bookings, state.offers, state.members]);

  const heroOffers = state.offers.slice(0, 2);
  const featuredOffers = state.offers.slice(0, 6);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  return (
    <div>
      {/* 1. HERO (cream) */}
      <section className="page-section" style={{ position: 'relative', overflow: 'hidden' }}>
        <div className="container hero-grid">
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              <span className="badge badge-yellow lp-pill-in" style={{ '--d': '0ms' }}>
                Peer learning, paid in time
              </span>
              <span className="badge badge-outline lp-pill-in" style={{ '--d': '100ms' }}>
                NAME-PRITHWI ROY ROLL NUMBER-2601040007
              </span>
            </div>

            <h1>
              <span className="lp-word" style={{ '--d': '0ms' }}>Teach</span>{' '}
              <span className="lp-word" style={{ '--d': '80ms' }}>an</span>{' '}
              <span className="lp-word" style={{ '--d': '160ms' }}>hour.</span>{' '}
              <span className="lp-word lp-mark-wrap" style={{ '--d': '240ms' }}>
                <span className="lp-mark-bg" aria-hidden="true" />
                <span style={{ position: 'relative', zIndex: 1 }}>Learn</span>
              </span>{' '}
              <span className="lp-word" style={{ '--d': '320ms' }}>an</span>{' '}
              <span className="lp-word" style={{ '--d': '400ms' }}>hour.</span>
            </h1>
            <p className="lp-seq-in" style={{ '--d': '240ms', color: 'var(--ink-muted)', fontSize: '18px', marginBottom: 24 }}>
              Exchange 1-on-1 skills with fellow students using time credits instead of cash.
            </p>

            <form onSubmit={handleSearch} className="hero-search-form lp-seq-in" style={{ '--d': '360ms' }}>
              <div className="lp-search-wrap" style={{ position: 'relative', flex: 1 }}>
                <Search
                  size={16}
                  strokeWidth={2}
                  className="lp-search-icon"
                  style={{
                    position: 'absolute',
                    left: 14,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--ink)',
                    transition: 'color 180ms ease-out, transform 180ms ease-out',
                  }}
                />
                <input
                  type="search"
                  className="input"
                  aria-label="Search a skill or mentor"
                  placeholder="Search a skill or mentor..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  style={{ paddingLeft: 40, paddingRight: searchText ? 36 : 14 }}
                />
                {searchText && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchText('')}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 4,
                      display: 'flex',
                    }}
                  >
                    <X size={15} strokeWidth={2} />
                  </button>
                )}
              </div>
              <button type="submit" className="btn btn-primary lp-search-btn">
                Search
                <ArrowRight size={15} strokeWidth={2} className="lp-btn-arrow" />
              </button>
            </form>

            <div className="lp-seq-in" style={{ '--d': '480ms', marginTop: 12, marginBottom: 20 }}>
              <Link to="/how-it-works" style={{ fontSize: '14px', fontWeight: 700, textDecoration: 'underline' }}>
                How credits work →
              </Link>
            </div>

            <div className="lp-seq-in" style={{ '--d': '600ms', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: '14px', fontWeight: 700 }}>Popular:</span>
              {POPULAR_CATEGORIES.map((cat) => (
                <Link
                  key={cat}
                  to={`/explore?category=${encodeURIComponent(cat)}`}
                  className="badge badge-accent lp-pop-chip"
                >
                  {cat}
                </Link>
              ))}
            </div>
          </div>

          <div className="hero-visual-wrap">
            <svg className="hero-deco" width="44" height="44" viewBox="0 0 44 44" style={{ top: -12, left: -12 }} aria-hidden="true">
              <path d="M22 2l5 14 15 5-15 5-5 14-5-14-15-5 15-5z" fill="#FFC93C" stroke="#101B3D" strokeWidth="2" />
            </svg>
            <svg className="hero-deco" width="32" height="32" viewBox="0 0 32 32" style={{ bottom: 18, right: -8, animationDelay: '1.8s' }} aria-hidden="true">
              <circle cx="16" cy="16" r="13" fill="#FF6B5E" stroke="#101B3D" strokeWidth="2" />
            </svg>

            <div className="hero-circle-stage">
              <Illustration
                name="hero-teacher-student.webp"
                width={280}
                height={220}
                alt="Student teaching another student"
              />
            </div>

            <div className="hero-overlap-cards">
              {heroOffers.map((offer, idx) => {
                const mentor = memberMap[offer.mentorId];
                return (
                  <Link
                    key={offer.id}
                    to="/explore"
                    className="card card-interactive lp-hero-card"
                    style={{
                      padding: '12px 16px',
                      transform: idx === 0 ? 'rotate(-2deg)' : 'rotate(2deg)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      '--d': `${idx * 150}ms`,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '14px' }}>{offer.title}</div>
                      <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>{mentor?.name}</div>
                    </div>
                    <span className="badge badge-yellow">{offer.cost} cr</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. MARQUEE STRIP (ink background, cream text, 30s loop) */}
      <div className="marquee-strip" aria-hidden="true">
        <div className="marquee-track">
          <span>Teach an hour • Learn an hour • No money, just time • </span>
          <span>Teach an hour • Learn an hour • No money, just time • </span>
          <span>Teach an hour • Learn an hour • No money, just time • </span>
          <span>Teach an hour • Learn an hour • No money, just time • </span>
        </div>
      </div>

      {/* 3. STATS STRIP */}
      <section ref={statsRef} className="page-section" style={{ padding: '48px 0' }} aria-labelledby="stats-heading">
        <div className="container">
          <h2 id="stats-heading" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
            Platform stats
          </h2>
          <div className={`stats-grid ${statsVisible ? 'is-revealed' : ''}`}>
            {[
              { label: 'Skill offers', value: statCounts[0] },
              { label: 'Sessions completed', value: statCounts[1] },
              { label: 'Credits exchanged', value: statCounts[2] },
              { label: 'Active members', value: statCounts[3] },
            ].map((item, idx) => (
              <div key={item.label} className="card lp-stat-card" style={{ textAlign: 'center', '--stagger': `${idx * 100}ms` }}>
                <div className="lp-stat-num" style={{ fontFamily: 'var(--font-display)', fontSize: '36px', fontWeight: 800, lineHeight: 1.1 }}>
                  {item.value}
                </div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--ink-muted)', marginTop: 4 }}>
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FEATURED SKILLS (sky blue band) */}
      <section ref={featuredRef} className="page-section band-sky">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 12, marginBottom: 28 }}>
            <h2 style={{ margin: 0, color: '#101B3D' }}>Featured skills</h2>
            <Link to="/explore" className="btn btn-secondary btn-sm lp-view-all">
              View all <ArrowRight size={14} strokeWidth={2} className="lp-btn-arrow" />
            </Link>
          </div>

          <div className={`offers-grid ${featuredVisible ? 'is-revealed' : ''}`}>
            {featuredOffers.map((offer, idx) => {
              const mentor = memberMap[offer.mentorId];
              const rating = getOfferRating(offer, state.bookings);
              const open = getOpenSlotsCount(offer);
              const isFullyBooked = open === 0;
              return (
                <article
                  key={offer.id}
                  className={`card lp-feat-card ${isFullyBooked ? 'is-fully-booked' : 'card-interactive is-bookable'}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    height: '100%',
                    '--stagger': `${idx * 80}ms`,
                    opacity: isFullyBooked ? 0.85 : 1,
                    filter: isFullyBooked ? 'grayscale(0.7)' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <CategoryBadge category={offer.category} />
                    {isFullyBooked ? (
                      <span className="badge badge-muted">Fully Booked</span>
                    ) : open <= 2 ? (
                      <span className="lp-low-slots" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--pop)' }}>
                        Only {open} left
                      </span>
                    ) : (
                      <span style={{ fontSize: '13px', fontWeight: 700 }}>{open} open</span>
                    )}
                  </div>
                  <h3 style={{ margin: 0 }}>{offer.title}</h3>
                  <p className="clamp-2" style={{ color: 'var(--ink-muted)', fontSize: '14px', margin: 0, flexGrow: 1 }}>
                    {offer.description}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px', paddingTop: 10, borderTop: '2px solid var(--ink)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Avatar name={mentor?.name} color={mentor?.avatarColor} size={24} />
                      <strong>{mentor?.name}</strong>
                    </span>
                    <span className="badge badge-outline">{offer.level}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 'auto' }}>
                    <div style={{ display: 'flex', gap: 10, fontSize: '13px', fontWeight: 700 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Coins size={14} strokeWidth={2} /> {offer.cost} cr
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={14} strokeWidth={2} /> {offer.duration}m
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Star size={14} strokeWidth={2} fill="#FF6B5E" color="#101B3D" /> {rating.average}
                      </span>
                    </div>
                    {isFullyBooked ? (
                      <button type="button" className="btn btn-sm" disabled>
                        Fully Booked
                      </button>
                    ) : (
                      <Link to={`/explore?q=${encodeURIComponent(offer.title)}`} className="btn btn-primary btn-sm">
                        Book
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS (cream) */}
      <section ref={stepsRef} className="page-section">
        <div className="container">
          <h2 style={{ marginBottom: 32 }}>How it works</h2>
          <div className={`steps-grid ${stepsVisible ? 'is-revealed' : ''}`}>
            {[
              { num: '1', img: 'step-teach.webp', title: 'Teach a skill and earn credits', desc: 'List a 30 or 60 minute session and mark it completed after it starts.' },
              { num: '2', img: 'step-earn.webp', title: 'Spend credits to learn', desc: 'Use earned credits—plus your 10 starting credits—to book 1-on-1 help.' },
              { num: '3', img: 'step-learn.webp', title: 'Rate the session', desc: 'Leave a 1–5 star rating after completion so great mentors stand out.' },
            ].map((step, idx) => (
              <div key={step.num} className="card step-card" style={{ '--stagger': `${idx * 150}ms` }}>
                <span className="badge badge-yellow" style={{ marginBottom: 12 }}>Step {step.num}</span>
                <Illustration name={step.img} width={220} height={130} alt={step.title} />
                <h3 style={{ marginTop: 14 }}>{step.title}</h3>
                <p style={{ color: 'var(--ink-muted)', fontSize: '14px', margin: 0 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. CREDIT RULES AT A GLANCE (yellow band) */}
      <section ref={rulesRef} className="page-section band-yellow">
        <div className="container">
          <h2 style={{ marginBottom: 24, color: '#101B3D' }}>Credit rules at a glance</h2>
          <div className={`stats-grid ${rulesVisible ? 'is-revealed' : ''}`}>
            {[
              '10 free credits to start',
              'Max 3 active bookings',
              'Cancel 2h+ before: full refund',
              'Less than 2h: 50% back',
            ].map((rule, idx) => (
              <Link
                key={rule}
                to="/how-it-works"
                className="card card-interactive lp-rule-tile"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, '--stagger': `${idx * 100}ms` }}
              >
                <span style={{ fontWeight: 700, fontSize: '15px' }}>{rule}</span>
                <ArrowRight size={16} strokeWidth={2} className="lp-btn-arrow" style={{ flexShrink: 0 }} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. WHY CREDITS, NOT CASH (cream) */}
      <section ref={whyRef} className="page-section">
        <div className={`container hero-grid ${whyVisible ? 'is-revealed' : ''}`}>
          <div>
            <h2>Why credits, not cash?</h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: '17px' }}>
              Every student starts with <strong className="h1-mark">10 free credits</strong>. An hour of React
              help costs the same currency as an hour of acoustic guitar or essay review.
            </p>
            <p style={{ color: 'var(--ink-muted)', margin: 0 }}>
              Every booking, refund, and mentor earning is recorded in an append-only ledger.
            </p>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Illustration name="credits-swap.webp" width={320} height={220} alt="Time credits swap illustration" />
          </div>
        </div>
      </section>

      {/* 8. TOP MENTORS */}
      {topMentors.length > 0 && (
        <section ref={mentorsRef} className="page-section band-soft" style={{ borderTop: '2px solid var(--ink)' }}>
          <div className="container">
            <h2 style={{ marginBottom: 24 }}>Top mentors</h2>
            <div className={`stats-grid ${mentorsVisible ? 'is-revealed' : ''}`}>
              {topMentors.map(({ mentor, taught, offersCount, avgRating }, idx) => (
                <div key={mentor.id} className="card lp-mentor-card" style={{ display: 'flex', alignItems: 'center', gap: 12, '--stagger': `${idx * 100}ms` }}>
                  <Avatar name={mentor.name} color={mentor.avatarColor} size={44} />
                  <div>
                    <div style={{ fontWeight: 700 }}>{mentor.name}</div>
                    <div style={{ fontSize: '13px', color: 'var(--ink-muted)', fontWeight: 600 }}>
                      {taught > 0 ? `${taught} taught` : `${offersCount} offers`} • {avgRating}★
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. FAQ PREVIEW (Fix c: shared 1200px container, left-aligned) */}
      <section ref={faqRef} className="page-section">
        <div className="container">
          <div style={{ maxWidth: 800 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
              <h2 style={{ margin: 0 }}>Frequently asked questions</h2>
              <Link to="/faq" style={{ fontSize: '14px', fontWeight: 700, textDecoration: 'underline' }}>
                See all questions →
              </Link>
            </div>
            <div style={{ display: 'grid', gap: 12 }}>
              {FAQ_PREVIEW.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      className="lp-faq-btn"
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
                    <div className={`lp-faq-panel ${isOpen ? 'is-open' : ''}`}>
                      <div className="lp-faq-inner">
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
        </div>
      </section>

      {/* 10. FINAL CTA BAND (ink background) */}
      <section ref={ctaRef} style={{ backgroundColor: '#101B3D', color: '#FFF8EC', padding: '64px 0', borderTop: '2px solid var(--ink)' }}>
        <div className={`container ${ctaVisible ? 'is-revealed' : ''}`} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
          <h2 style={{ color: '#FFF8EC', margin: 0 }}>Ready to swap a skill?</h2>
          <Link to="/explore" className="btn btn-primary lp-cta-btn">
            Browse skills
            <ArrowRight size={16} strokeWidth={2} className="lp-btn-arrow" />
          </Link>
        </div>
      </section>

      <style>{`
        .hero-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 40px;
          align-items: center;
        }
        @media (min-width: 900px) {
          .hero-grid { grid-template-columns: 1.15fr 0.85fr; }
        }
        .hero-search-form {
          display: flex;
          gap: 10px;
          max-width: 480px;
        }
        @media (max-width: 480px) {
          .hero-search-form { flex-direction: column; }
        }
        .lp-search-wrap:focus-within .lp-search-icon {
          color: var(--primary) !important;
          transform: translateY(-50%) scale(1.1) !important;
        }
        .hero-visual-wrap {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }
        .hero-deco {
          display: none;
          position: absolute;
          z-index: 2;
        }
        @media (min-width: 768px) {
          .hero-deco { display: block; }
        }
        .hero-circle-stage {
          width: 100%;
          max-width: 320px;
          padding: 20px;
          border-radius: 50%;
          background-color: var(--primary);
          border: 2px solid var(--ink);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .hero-overlap-cards {
          display: grid;
          gap: 10px;
          width: 100%;
          max-width: 320px;
        }
        .marquee-strip {
          background-color: #101B3D;
          color: #FFF8EC;
          border-top: 2px solid var(--ink);
          border-bottom: 2px solid var(--ink);
          overflow: hidden;
          padding: 12px 0;
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 16px;
        }
        .marquee-track {
          display: flex;
          white-space: nowrap;
          gap: 24px;
        }
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
        }
        @media (min-width: 1024px) {
          .stats-grid { grid-template-columns: repeat(4, 1fr); }
        }
        .offers-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 24px;
        }
        @media (min-width: 640px) {
          .offers-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (min-width: 1024px) {
          .offers-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        .clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .steps-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 24px;
        }
        @media (min-width: 768px) {
          .steps-grid { grid-template-columns: repeat(3, 1fr); }
        }
        .lp-faq-btn {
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
        .lp-faq-panel {
          display: grid;
          grid-template-rows: 0fr;
          transition: grid-template-rows 250ms ease-out;
        }
        .lp-faq-panel.is-open { grid-template-rows: 1fr; }
        .lp-faq-inner { overflow: hidden; }
        .lp-mark-wrap {
          position: relative;
          display: inline-block;
          padding: 0 8px;
        }
        .lp-mark-bg {
          position: absolute;
          inset: 0;
          background-color: var(--accent);
          border-radius: 6px;
          z-index: 0;
        }
        .lp-btn-arrow { transition: transform 180ms ease-out; }

        @media (hover: hover) {
          .marquee-strip:hover .marquee-track { animation-play-state: paused; }
          .lp-search-btn:hover .lp-btn-arrow,
          .lp-view-all:hover .lp-btn-arrow,
          .lp-rule-tile:hover .lp-btn-arrow,
          .lp-cta-btn:hover .lp-btn-arrow { transform: translateX(4px); }
          .lp-pop-chip:hover { transform: translateY(-2px); background-color: var(--accent); }
          .lp-stat-card:hover { transform: translate(-4px, -4px); box-shadow: 8px 8px 0 var(--ink); }
          .lp-stat-card:hover .lp-stat-num { transform: scale(1.08); }
          .lp-faq-btn:hover { background-color: var(--primary-soft); }
        }
        .lp-pop-chip:active { transform: scale(0.96); }

        @media (prefers-reduced-motion: no-preference) {
          .marquee-track { animation: marqueeScroll 30s linear infinite; }
          .lp-pill-in { animation: lpFadeDown 450ms cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms) both; }
          .lp-word { display: inline-block; animation: lpWordRise 550ms cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms) both; }
          .lp-mark-bg { transform-origin: left center; animation: lpMarkDraw 450ms cubic-bezier(0.22, 1, 0.36, 1) 420ms both; }
          .lp-seq-in { animation: lpFadeUp 500ms cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms) both; }
          .lp-hero-card { animation: lpSlideInRight 500ms cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms) both; }
          .hero-deco { animation: lpDrift 6s ease-in-out infinite; }
          .lp-low-slots { animation: lpPulse 2s ease-in-out infinite; }
          .is-revealed .lp-stat-card,
          .is-revealed .lp-feat-card,
          .is-revealed .step-card,
          .is-revealed .lp-rule-tile,
          .is-revealed .lp-mentor-card {
            animation: lpFadeUp 500ms cubic-bezier(0.22, 1, 0.36, 1) var(--stagger, 0ms) both;
          }
        }
        @keyframes marqueeScroll {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        @keyframes lpFadeDown {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes lpWordRise {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes lpMarkDraw {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        @keyframes lpFadeUp {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes lpSlideInRight {
          from { opacity: 0; transform: translateX(24px); }
          to { opacity: 1; }
        }
        @keyframes lpDrift {
          0%, 100% { transform: translateY(-6px); }
          50% { transform: translateY(6px); }
        }
        @keyframes lpPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </div>
  );
}
