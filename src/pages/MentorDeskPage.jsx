import React, { useEffect, useMemo, useState } from 'react';
import { Award, Calendar, CheckCircle2, ChevronDown, Coins, Minus, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { CATEGORIES, LEVELS, DURATIONS, getOfferRating, getOpenSlotsCount } from '../lib/rules.js';
import { formatDateTime } from '../lib/format.js';
import { Avatar } from '../components/Avatar.jsx';
import { CategoryBadge } from '../components/CategoryBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

function formatCountdown(isoTime, nowMs) {
  const diff = new Date(isoTime).getTime() - nowMs;
  const absMin = Math.round(Math.abs(diff) / 60000);
  if (absMin < 60) {
    return diff >= 0 ? `Starts in ${absMin} m` : `Started ${absMin} m ago`;
  }
  const hours = Math.floor(absMin / 60);
  const mins = absMin % 60;
  if (hours < 24) {
    const label = mins > 0 ? `${hours} h ${mins} m` : `${hours} h`;
    return diff >= 0 ? `Starts in ${label}` : `Started ${label} ago`;
  }
  const days = Math.round(hours / 24);
  const unit = days === 1 ? 'day' : 'days';
  return diff >= 0 ? `Starts in ${days} ${unit}` : `Started ${days} ${unit} ago`;
}

function useCountUp(target, duration = 900) {
  const [display, setDisplay] = useState(target);
  useEffect(() => {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(target);
      return;
    }
    const startVal = display;
    const diff = target - startVal;
    if (diff === 0) return;
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(startVal + diff * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
      else setDisplay(target);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return display;
}

export default function MentorDeskPage() {
  const { state, activeMember, actions } = useStore();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [level, setLevel] = useState(LEVELS[0]);
  const [duration, setDuration] = useState(60);
  const [cost, setCost] = useState(3);
  const [slotInput, setSlotInput] = useState('');
  const [slots, setSlots] = useState([]);
  const [formError, setFormError] = useState('');
  const [shakeForm, setShakeForm] = useState(false);
  const [mobileFormOpen, setMobileFormOpen] = useState(false);
  const [expandedOfferId, setExpandedOfferId] = useState(null);

  const memberMap = useMemo(() => {
    const map = {};
    for (const m of state.members) map[m.id] = m;
    return map;
  }, [state.members]);

  const myOffers = useMemo(
    () => state.offers.filter((o) => o.mentorId === activeMember.id),
    [state.offers, activeMember.id]
  );

  const myOfferIds = useMemo(() => new Set(myOffers.map((o) => o.id)), [myOffers]);

  const bookingsOnMyOffers = useMemo(() => {
    return state.bookings
      .filter((b) => myOfferIds.has(b.offerId))
      .map((b) => {
        const offer = myOffers.find((o) => o.id === b.offerId);
        const slot = offer?.slots.find((s) => s.id === b.slotId);
        const learner = memberMap[b.learnerId];
        const startMs = slot ? new Date(slot.startTime).getTime() : new Date(b.createdAt).getTime();
        return { booking: b, offer, slot, learner, startMs };
      })
      .sort((a, b) => a.startMs - b.startMs);
  }, [state.bookings, myOfferIds, myOffers, memberMap]);

  const mentorStats = useMemo(() => {
    const taught = bookingsOnMyOffers.filter((x) => x.booking.status === 'Completed').length;
    const earned = state.ledger
      .filter((e) => e.memberId === activeMember.id && e.type === 'earning')
      .reduce((acc, e) => acc + e.amount, 0);
    return { taught, earned };
  }, [bookingsOnMyOffers, state.ledger, activeMember.id]);

  const displayTaught = useCountUp(mentorStats.taught, 700);
  const displayEarned = useCountUp(mentorStats.earned, 700);

  const triggerShake = () => {
    setShakeForm(true);
    setTimeout(() => setShakeForm(false), 380);
  };

  const addSlot = () => {
    setFormError('');
    if (!slotInput) {
      setFormError('Pick a date and time before adding a slot.');
      triggerShake();
      return;
    }
    const ms = new Date(slotInput).getTime();
    if (Number.isNaN(ms) || ms <= Date.now()) {
      setFormError('Pick a future time.');
      triggerShake();
      return;
    }
    const iso = new Date(ms).toISOString();
    if (slots.includes(iso)) {
      setFormError('That time slot is already in your list.');
      triggerShake();
      return;
    }
    const endMs = ms + duration * 60 * 1000;
    for (const s of slots) {
      const sMs = new Date(s).getTime();
      const sEnd = sMs + duration * 60 * 1000;
      if (ms < sEnd && sMs < endMs) {
        setFormError('That time overlaps another slot.');
        triggerShake();
        return;
      }
    }
    setSlots((prev) => [...prev, iso]);
    setSlotInput('');
  };

  const removeSlot = (idx) => {
    setSlots((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    const res = actions.createOffer({
      title,
      description,
      category,
      level,
      duration,
      cost,
      slots,
    });
    if (!res.ok) {
      setFormError(res.error);
      triggerShake();
      return;
    }
    setTitle('');
    setDescription('');
    setSlots([]);
    setSlotInput('');
    setMobileFormOpen(false);
  };

  const nowMs = Date.now();

  const renderForm = () => (
    <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: 20 }}>
      {formError && (
        <div className="inline-alert inline-alert-error" role="alert">
          {formError}
        </div>
      )}

      <div className="field">
        <label htmlFor="offer-title">Skill title *</label>
        <input
          id="offer-title"
          type="text"
          className="input"
          placeholder="e.g. Git Branching & PR Workflows"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="offer-desc">Description *</label>
        <textarea
          id="offer-desc"
          className="textarea"
          placeholder="What will you cover in this session?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="field">
          <label htmlFor="offer-cat">Category *</label>
          <select
            id="offer-cat"
            className="select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="offer-level">Level *</label>
          <select
            id="offer-level"
            className="select"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            {LEVELS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="field">
          <label htmlFor="offer-duration">Duration *</label>
          <select
            id="offer-duration"
            className="select"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
          >
            {DURATIONS.map((d) => (
              <option key={d} value={d}>{d} minutes</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="offer-cost">Cost *</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Decrease cost"
              onClick={() => setCost((c) => Math.max(1, c - 1))}
              style={{ minWidth: 44, padding: 0 }}
            >
              <Minus size={14} strokeWidth={2} />
            </button>
            <input
              id="offer-cost"
              type="number"
              min={1}
              max={5}
              step={1}
              className="input"
              value={cost}
              onChange={(e) => setCost(Number(e.target.value))}
              style={{ textAlign: 'center', fontWeight: 700 }}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Increase cost"
              onClick={() => setCost((c) => Math.min(5, c + 1))}
              style={{ minWidth: 44, padding: 0 }}
            >
              <Plus size={14} strokeWidth={2} />
            </button>
          </div>
          <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>1 to 5 credits</span>
        </div>
      </div>

      <div className="field">
        <label htmlFor="offer-slot">Time slots *</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            id="offer-slot"
            type="datetime-local"
            className="input"
            value={slotInput}
            onChange={(e) => setSlotInput(e.target.value)}
          />
          <button type="button" className="btn btn-secondary" onClick={addSlot}>
            <Plus size={16} strokeWidth={2} />
            Add
          </button>
        </div>
        <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>Add at least one future time</span>
      </div>

      {slots.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {slots.map((s, idx) => (
            <span key={s} className="badge badge-accent men-slot-chip" style={{ gap: 6, padding: '6px 10px' }}>
              <span>{formatDateTime(s)}</span>
              <button
                type="button"
                aria-label={`Remove slot ${formatDateTime(s)}`}
                onClick={() => removeSlot(idx)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}
              >
                <Trash2 size={13} strokeWidth={2} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div>
        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
          Publish offer
        </button>
        {slots.length === 0 && (
          <p style={{ margin: '6px 0 0', fontSize: '12px', color: 'var(--ink-muted)', textAlign: 'center' }}>
            Add at least one slot before publishing
          </p>
        )}
      </div>
    </form>
  );

  return (
    <div>
      {/* Header Band */}
      <section className="band-soft" style={{ padding: '40px 0' }}>
        <div className="container">
          <h1 className="men-title-in" style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginBottom: 6 }}>
            Mentor desk
          </h1>
          <p className="men-sub-in" style={{ color: 'var(--ink-muted)', margin: 0 }}>
            Publish skill offers for <strong>{activeMember.name}</strong> and mark completed sessions to earn credits.
          </p>
        </div>
      </section>

      <div key={activeMember.id} className="container" style={{ paddingTop: 24, paddingBottom: 64 }}>
        {/* Stat Tiles Row */}
        <div className="men-stats-grid" style={{ marginBottom: 32 }}>
          <div className="card men-stat-tile" style={{ '--stagger': '0ms' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-muted)' }}>Sessions taught</span>
              <Award size={20} strokeWidth={2} className="men-tile-icon" color="var(--primary)" />
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '40px', fontWeight: 800, lineHeight: 1.1 }}>
              {displayTaught}
            </div>
          </div>

          <div className="card men-stat-tile" style={{ '--stagger': '100ms' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-muted)' }}>Credits earned</span>
              <Coins size={20} strokeWidth={2} className="men-tile-icon" color="var(--success)" />
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '40px', fontWeight: 800, lineHeight: 1.1 }}>
              {displayEarned}
            </div>
          </div>
        </div>

        {/* Mobile Collapsible Create Offer */}
        <div className="men-mobile-form" style={{ marginBottom: 32 }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%' }}
            onClick={() => setMobileFormOpen((v) => !v)}
          >
            {mobileFormOpen ? 'Hide create offer form' : '+ Create a new offer'}
          </button>
          {mobileFormOpen && (
            <div className={`card ${shakeForm ? 'men-shake' : ''}`} style={{ padding: 24, marginTop: 12 }}>
              <h2 style={{ fontSize: '22px', marginBottom: 16 }}>Create a skill offer</h2>
              {renderForm()}
            </div>
          )}
        </div>

        {/* Two-column Desktop Layout */}
        <div className="men-layout">
          {/* Left Sticky Form (Desktop >= 1024px) */}
          <aside className={`card men-desktop-form ${shakeForm ? 'men-shake' : ''}`} style={{ padding: 24 }}>
            <h2 style={{ fontSize: '22px', marginBottom: 18 }}>Create a skill offer</h2>
            {renderForm()}
          </aside>

          {/* Right Column: Bookings & Published Offers */}
          <div>
            <section aria-labelledby="incoming-bookings-heading">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <h2 id="incoming-bookings-heading" style={{ fontSize: '24px', margin: 0 }}>
                  Bookings on your offers
                </h2>
                <span className="badge badge-yellow">{bookingsOnMyOffers.length}</span>
              </div>

              {bookingsOnMyOffers.length === 0 ? (
                <EmptyState
                  title="No bookings yet"
                  description="Learners will appear here once they book your offers."
                />
              ) : (
                <div style={{ display: 'grid', gap: 16 }}>
                  {bookingsOnMyOffers.map(({ booking, offer, slot, learner, startMs }, idx) => {
                    const hasStarted = nowMs >= startMs;
                    const isBooked = booking.status === 'Booked';
                    const isCompleted = booking.status === 'Completed';
                    const slotTime = slot ? slot.startTime : booking.createdAt;

                    return (
                      <article
                        key={booking.id}
                        className="card men-booking-card"
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 16,
                          '--stagger': `${Math.min(idx, 5) * 100}ms`,
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: '1 1 260px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span
                                className={`badge ${
                                  isBooked ? 'badge-accent' : isCompleted ? 'badge-success' : 'badge-muted'
                                }`}
                              >
                                {booking.status}
                              </span>
                              <span style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '13px', color: 'var(--ink-muted)' }}>
                                {booking.id}
                              </span>
                            </div>
                            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink-muted)' }}>
                              {formatCountdown(slotTime, nowMs)}
                            </span>
                          </div>

                          <div style={{ fontWeight: 700, fontSize: '18px' }}>{offer?.title}</div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: '14px', color: 'var(--ink-muted)' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink)', fontWeight: 600 }}>
                              <Avatar name={learner?.name} color={learner?.avatarColor} size={22} />
                              {learner?.name || 'Student'}
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              <Calendar size={14} strokeWidth={2} />
                              {formatDateTime(slotTime)}
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              <Coins size={14} strokeWidth={2} />
                              {booking.cost} cr
                            </span>
                          </div>
                        </div>

                        <div>
                          {isCompleted ? (
                            <span className="badge badge-success" style={{ padding: '8px 14px', fontSize: '13px' }}>
                              Completed. +{booking.cost} credits earned
                            </span>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                              <button
                                type="button"
                                className={`btn btn-sm ${isBooked && hasStarted ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => actions.complete(booking.id)}
                              >
                                <CheckCircle2 size={15} strokeWidth={2} />
                                Mark Completed
                              </button>
                              {isBooked && !hasStarted && (
                                <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                                  Available after {new Date(slotTime).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true })}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section aria-labelledby="my-offers-heading" style={{ marginTop: 40 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <h2 id="my-offers-heading" style={{ fontSize: '24px', margin: 0 }}>
                  Your published offers
                </h2>
                <span className="badge badge-yellow">{myOffers.length}</span>
              </div>

              {myOffers.length === 0 ? (
                <EmptyState
                  title="You haven't published an offer yet"
                  description="Use the form to share a skill you can teach."
                />
              ) : (
                <div style={{ display: 'grid', gap: 16 }}>
                  {myOffers.map((offer) => {
                    const rating = getOfferRating(offer, state.bookings);
                    const open = getOpenSlotsCount(offer);
                    const isExpanded = expandedOfferId === offer.id;
                    return (
                      <div key={offer.id} className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                          <CategoryBadge category={offer.category} />
                          <span className="badge badge-outline">{open}/{offer.slots.length} open</span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '18px', marginBottom: 4 }}>{offer.title}</div>
                        <div style={{ fontSize: '14px', color: 'var(--ink-muted)', marginBottom: 10 }}>
                          {offer.level} • {offer.duration}m • {offer.cost} cr •{' '}
                          {rating.count > 0 ? `${rating.average}★ (${rating.count})` : 'No ratings yet'}
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedOfferId(isExpanded ? null : offer.id)}
                          style={{ padding: '4px 8px', minHeight: 36 }}
                        >
                          <span>Slots ({offer.slots.length})</span>
                          <ChevronDown
                            size={15}
                            strokeWidth={2}
                            style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 160ms ease' }}
                          />
                        </button>
                        {isExpanded && (
                          <div style={{ display: 'grid', gap: 6, marginTop: 10, paddingTop: 10, borderTop: '2px solid var(--ink)' }}>
                            {offer.slots.map((s) => (
                              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                <span>{formatDateTime(s.startTime)}</span>
                                <span className={`badge ${s.bookingId ? 'badge-warning' : 'badge-success'}`}>
                                  {s.bookingId ? 'Booked' : 'Open'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      <style>{`
        .men-stats-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
        }
        @media (min-width: 640px) {
          .men-stats-grid { grid-template-columns: repeat(2, 1fr); }
        }
        .men-layout {
          display: grid;
          grid-template-columns: 1fr;
          gap: 32px;
          align-items: start;
        }
        .men-desktop-form { display: none; }
        .men-mobile-form { display: block; }
        @media (min-width: 1024px) {
          .men-layout { grid-template-columns: 5fr 7fr; }
          .men-desktop-form {
            display: block;
            position: sticky;
            top: 96px;
          }
          .men-mobile-form { display: none; }
        }

        @media (hover: hover) {
          .men-stat-tile:hover,
          .men-booking-card:hover {
            transform: translate(-4px, -4px);
            box-shadow: 8px 8px 0 var(--ink);
          }
          .men-stat-tile:hover .men-tile-icon { animation: menWiggle 350ms ease-out; }
        }

        @media (prefers-reduced-motion: no-preference) {
          .men-title-in { animation: menFadeUp 450ms cubic-bezier(0.22, 1, 0.36, 1) both; }
          .men-sub-in { animation: menFadeUp 450ms cubic-bezier(0.22, 1, 0.36, 1) 100ms both; }
          .men-stat-tile { animation: menScaleIn 450ms cubic-bezier(0.22, 1, 0.36, 1) var(--stagger, 0ms) both; }
          .men-booking-card { animation: menFadeUp 450ms cubic-bezier(0.22, 1, 0.36, 1) var(--stagger, 0ms) both; }
          .men-slot-chip { animation: menScaleIn 220ms ease-out both; }
          .men-shake { animation: menShake 350ms ease-out; }
        }
        @keyframes menFadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes menScaleIn {
          from { opacity: 0; transform: scale(0.92); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes menWiggle {
          0%, 100% { transform: rotate(0deg); }
          30% { transform: rotate(-8deg); }
          65% { transform: rotate(8deg); }
        }
        @keyframes menShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
      `}</style>
    </div>
  );
}
