import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Star,
  Clock,
  Coins,
  Copy,
  Check,
  AlertCircle,
  X,
  SlidersHorizontal,
  Code2,
  Palette,
  Music,
  Languages,
  Calculator,
  Film,
  Dumbbell,
  PenTool,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { CATEGORIES, LEVELS, DURATIONS, getOfferRating, getOpenSlotsCount } from '../lib/rules.js';
import { formatDateTime } from '../lib/format.js';
import { Avatar } from '../components/Avatar.jsx';
import { Modal } from '../components/Modal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

const CATEGORY_META = {
  Programming: { icon: Code2, tint: '#E3F3FD' },
  Design: { icon: Palette, tint: '#FDE8E4' },
  Music: { icon: Music, tint: '#F3E8FF' },
  Languages: { icon: Languages, tint: '#E0F7F4' },
  Maths: { icon: Calculator, tint: '#E8EAFD' },
  'Video Editing': { icon: Film, tint: '#FCE7F3' },
  Fitness: { icon: Dumbbell, tint: '#DFF5EC' },
  Writing: { icon: PenTool, tint: '#FFF1CC' },
};

export default function ExplorePage() {
  const { state, activeMember, balance, actions } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') || '';
  const category = searchParams.get('category') || 'All';
  const level = searchParams.get('level') || 'All';
  const sort = searchParams.get('sort') || 'rating';

  const [searchInput, setSearchInput] = useState(query);
  const [durations, setDurations] = useState([]);
  const [costs, setCosts] = useState([]);
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(9);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState(null);
  const [inlineError, setInlineError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loadingSkeleton, setLoadingSkeleton] = useState(true);
  const [shakenSlotId, setShakenSlotId] = useState(null);

  const drawerRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setLoadingSkeleton(false), 400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedOfferId(null);
        setMobileFiltersOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
    setVisibleCount(9);
  };

  const clearAllFilters = () => {
    setSearchParams({}, { replace: true });
    setSearchInput('');
    setDurations([]);
    setCosts([]);
    setOnlyOpen(false);
    setVisibleCount(9);
  };

  const toggleDuration = (d) => {
    setDurations((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
    setVisibleCount(9);
  };

  const toggleCost = (c) => {
    setCosts((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
    setVisibleCount(9);
  };

  const memberMap = useMemo(() => {
    const map = {};
    for (const m of state.members) map[m.id] = m;
    return map;
  }, [state.members]);

  const nowMs = Date.now();

  const filteredOffers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.offers
      .map((offer) => {
        const mentor = memberMap[offer.mentorId];
        const rating = getOfferRating(offer, state.bookings);
        const openSlots = getOpenSlotsCount(offer);
        const nextOpenSlot = offer.slots
          .filter((s) => !s.bookingId && new Date(s.startTime).getTime() > nowMs)
          .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))[0];
        return { offer, mentor, rating, openSlots, nextOpenSlot };
      })
      .filter(({ offer, mentor, openSlots }) => {
        if (category !== 'All' && offer.category !== category) return false;
        if (level !== 'All' && offer.level !== level) return false;
        if (durations.length > 0 && !durations.includes(offer.duration)) return false;
        if (costs.length > 0 && !costs.includes(offer.cost)) return false;
        if (onlyOpen && openSlots === 0) return false;
        if (q) {
          const titleMatch = offer.title.toLowerCase().includes(q);
          const mentorMatch = mentor?.name.toLowerCase().includes(q);
          if (!titleMatch && !mentorMatch) return false;
        }
        return true;
      });

    list.sort((a, b) => {
      if (sort === 'cost-asc') return a.offer.cost - b.offer.cost;
      if (sort === 'cost-desc') return b.offer.cost - a.offer.cost;
      return b.rating.average - a.rating.average;
    });

    return list;
  }, [state.offers, state.bookings, memberMap, query, category, level, durations, costs, onlyOpen, sort, nowMs]);

  const activeFilterCount =
    (query ? 1 : 0) +
    (category !== 'All' ? 1 : 0) +
    (level !== 'All' ? 1 : 0) +
    durations.length +
    costs.length +
    (onlyOpen ? 1 : 0);

  const selectedOffer = useMemo(
    () => state.offers.find((o) => o.id === selectedOfferId) || null,
    [state.offers, selectedOfferId]
  );

  const openOffer = (offerId) => {
    setInlineError('');
    setSelectedOfferId(offerId);
  };

  const handleBookSlot = (offerId, slotId) => {
    setInlineError('');
    const res = actions.book(offerId, slotId);
    if (!res.ok) {
      setInlineError(res.error);
      setShakenSlotId(slotId);
      setTimeout(() => setShakenSlotId(null), 400);
      return;
    }
    setSelectedOfferId(null);
    setCopied(false);
    setConfirmedBooking({
      booking: res.data.booking,
      offer: state.offers.find((o) => o.id === offerId),
    });
  };

  const copyBookingId = async (id) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam('q', searchInput.trim());
  };

  const renderFilterGroups = () => (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="field">
        <span style={{ fontSize: '14px', fontWeight: 700 }}>Level</span>
        <div style={{ display: 'grid', gap: 8, marginTop: 4 }}>
          {['All', ...LEVELS].map((l) => (
            <label key={l} style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500, cursor: 'pointer', minHeight: 28 }}>
              <input
                type="radio"
                name="filter-level"
                checked={level === l}
                onChange={() => updateParam('level', l)}
              />
              <span>{l}</span>
            </label>
          ))}
        </div>
      </div>

      <hr style={{ border: 0, borderTop: '2px solid var(--ink)', margin: 0 }} />

      <div className="field">
        <span style={{ fontSize: '14px', fontWeight: 700 }}>Duration</span>
        <div style={{ display: 'grid', gap: 8, marginTop: 4 }}>
          {DURATIONS.map((d) => (
            <label key={d} style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500, cursor: 'pointer', minHeight: 28 }}>
              <input
                type="checkbox"
                checked={durations.includes(d)}
                onChange={() => toggleDuration(d)}
              />
              <span>{d} min</span>
            </label>
          ))}
        </div>
      </div>

      <hr style={{ border: 0, borderTop: '2px solid var(--ink)', margin: 0 }} />

      <div className="field">
        <span style={{ fontSize: '14px', fontWeight: 700 }}>Credit cost</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
          {[1, 2, 3, 4, 5].map((c) => {
            const active = costs.includes(c);
            return (
              <button
                key={c}
                type="button"
                className={`badge ${active ? 'badge-yellow' : 'badge-outline'}`}
                onClick={() => toggleCost(c)}
                style={{ cursor: 'pointer', minHeight: 36, padding: '4px 12px' }}
              >
                {c} cr
              </button>
            );
          })}
        </div>
      </div>

      <hr style={{ border: 0, borderTop: '2px solid var(--ink)', margin: 0 }} />

      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600, fontSize: '14px', cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={onlyOpen}
          onChange={(e) => {
            setOnlyOpen(e.target.checked);
            setVisibleCount(9);
          }}
        />
        <span>Only show offers with open slots</span>
      </label>
    </div>
  );

  const displayedOffers = filteredOffers.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredOffers.length - visibleCount);

  return (
    <div>
      {/* 1. Page Header Band */}
      <section className="band-soft" style={{ padding: '36px 0' }}>
        <div className="container">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 20 }}>
            <div>
              <h1 className="exp-title-in" style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginBottom: 8 }}>Explore skills</h1>
              <p className="exp-sub-in" style={{ color: 'var(--ink-muted)', margin: 0 }}>
                Book 1-on-1 peer sessions using your time credits.
              </p>
            </div>
            <div className="badge badge-yellow exp-bal-in" style={{ fontSize: '14px', padding: '8px 16px' }}>
              <Coins size={15} strokeWidth={2} />
              Your balance: {balance} cr
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="explore-search-bar exp-search-in">
            <div className="exp-search-wrap" style={{ position: 'relative', flex: 1 }}>
              <Search
                size={18}
                strokeWidth={2}
                className="exp-search-icon"
                style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink)', transition: 'color 180ms ease-out, transform 180ms ease-out' }}
              />
              <input
                type="search"
                className="input exp-search-input"
                aria-label="Search a skill or mentor"
                placeholder="Search a skill or mentor..."
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  updateParam('q', e.target.value);
                }}
                style={{ paddingLeft: 44, paddingRight: searchInput ? 40 : 14, minHeight: 56 }}
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchInput('');
                    updateParam('q', '');
                  }}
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
                  <X size={16} strokeWidth={2} />
                </button>
              )}
            </div>
            <button type="submit" className="btn btn-primary" style={{ minHeight: 56 }}>
              Search
            </button>
          </form>
        </div>
      </section>

      {/* 2. Category Chip Row */}
      <div style={{ borderBottom: '2px solid var(--ink)', backgroundColor: 'var(--bg)' }}>
        <div className="container explore-cat-row" role="navigation" aria-label="Skill categories">
          <button
            type="button"
            className={`badge exp-cat-chip ${category === 'All' ? 'badge-yellow is-selected' : 'badge-outline'}`}
            onClick={() => updateParam('category', 'All')}
            style={{ '--stagger': '0ms', cursor: 'pointer', minHeight: 40, padding: '6px 14px', flexShrink: 0 }}
          >
            <Sparkles size={14} strokeWidth={2} className="exp-cat-icon" />
            All
          </button>
          {CATEGORIES.map((c, idx) => {
            const Icon = CATEGORY_META[c]?.icon || Sparkles;
            const selected = category === c;
            return (
              <button
                key={c}
                type="button"
                className={`badge exp-cat-chip ${selected ? 'badge-yellow is-selected' : 'badge-outline'}`}
                onClick={() => updateParam('category', c)}
                style={{ '--stagger': `${(idx + 1) * 40}ms`, cursor: 'pointer', minHeight: 40, padding: '6px 14px', flexShrink: 0 }}
              >
                <Icon size={14} strokeWidth={2} className="exp-cat-icon" />
                {c}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Two-Column Body */}
      <div className="container" style={{ paddingTop: 32, paddingBottom: 64 }}>
        <div className="explore-layout">
          {/* Left Sidebar (Desktop >= 1024px) */}
          <aside className="explore-sidebar card" aria-label="Filter skills">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: '20px', margin: 0 }}>Filters</h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  style={{ background: 'none', border: 'none', fontWeight: 700, fontSize: '13px', textDecoration: 'underline', cursor: 'pointer' }}
                >
                  Clear all
                </button>
              )}
            </div>
            {renderFilterGroups()}
          </aside>

          {/* Right Results */}
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm explore-mobile-filter-btn"
                  onClick={() => setMobileFiltersOpen(true)}
                >
                  <SlidersHorizontal size={15} strokeWidth={2} />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="badge badge-yellow" style={{ padding: '2px 7px' }}>
                      {activeFilterCount}
                    </span>
                  )}
                </button>
                <span aria-live="polite" style={{ fontSize: '15px', fontWeight: 700 }}>
                  Showing {filteredOffers.length} skill{filteredOffers.length === 1 ? '' : 's'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label htmlFor="explore-sort" style={{ fontSize: '14px', fontWeight: 700 }}>
                  Sort by
                </label>
                <select
                  id="explore-sort"
                  className="select"
                  value={sort}
                  onChange={(e) => updateParam('sort', e.target.value)}
                  style={{ width: 'auto', minHeight: 44 }}
                >
                  <option value="rating">Highest rated</option>
                  <option value="cost-asc">Credits: low to high</option>
                  <option value="cost-desc">Credits: high to low</option>
                </select>
              </div>
            </div>

            {loadingSkeleton ? (
              <div className="explore-grid" aria-busy="true" aria-label="Loading skills">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="card exp-skeleton-card" style={{ height: 340, padding: 0, overflow: 'hidden' }}>
                    <div className="exp-shimmer" style={{ height: 140, borderBottom: '2px solid var(--ink)' }} />
                    <div style={{ padding: 18, display: 'grid', gap: 12 }}>
                      <div className="exp-shimmer" style={{ height: 22, width: '75%' }} />
                      <div className="exp-shimmer" style={{ height: 16, width: '95%' }} />
                      <div className="exp-shimmer" style={{ height: 16, width: '50%' }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : displayedOffers.length === 0 ? (
              <EmptyState
                title="No skills match your filters"
                description="Try clearing your search or switching to another category."
                action={
                  <button type="button" className="btn btn-primary" onClick={clearAllFilters}>
                    Clear filters
                  </button>
                }
              />
            ) : (
              <>
                <div className="explore-grid">
                  {displayedOffers.map(({ offer, mentor, rating, openSlots, nextOpenSlot }) => {
                    const isOwn = offer.mentorId === activeMember.id;
                    const isFullyBooked = openSlots === 0;
                    const meta = CATEGORY_META[offer.category] || { icon: Sparkles, tint: '#E3F3FD' };
                    const CatIcon = meta.icon;

                    return (
                      <article
                        key={offer.id}
                        className={`card-calm explore-card ${isFullyBooked ? 'is-fully-booked' : 'is-bookable'}`}
                        onClick={() => openOffer(offer.id)}
                        style={{
                          padding: 0,
                          overflow: 'hidden',
                          display: 'flex',
                          flexDirection: 'column',
                          height: '100%',
                          cursor: isFullyBooked ? 'default' : 'pointer',
                          opacity: isFullyBooked ? 0.85 : 1,
                        }}
                      >
                        {/* 140px Thumbnail Area */}
                        <div
                          className="exp-card-thumb"
                          style={{
                            height: 140,
                            backgroundColor: isFullyBooked ? 'var(--muted-bg)' : meta.tint,
                            borderBottom: '2px solid var(--ink)',
                            position: 'relative',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            filter: isFullyBooked ? 'grayscale(1)' : 'none',
                          }}
                        >
                          <CatIcon size={44} strokeWidth={2} color="#101B3D" className="exp-thumb-icon" />
                          <span className="badge badge-accent" style={{ position: 'absolute', top: 10, left: 10 }}>
                            {offer.category}
                          </span>
                          <span className="badge badge-yellow exp-coin-sticker" style={{ position: 'absolute', top: 10, right: 10 }}>
                            <Coins size={12} strokeWidth={2} />
                            {offer.cost} cr
                          </span>
                          {isOwn && (
                            <span className="badge badge-outline" style={{ position: 'absolute', bottom: 10, left: 10 }}>
                              Your offer
                            </span>
                          )}
                        </div>

                        {/* Body */}
                        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10, flexGrow: 1 }}>
                          <h3 className="explore-clamp-2" style={{ margin: 0, fontSize: '18px', minHeight: 'calc(1.2em * 2)' }}>
                            {offer.title}
                          </h3>

                          <p className="explore-clamp-2" style={{ color: 'var(--ink-muted)', fontSize: '14px', margin: 0 }}>
                            {offer.description}
                          </p>

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <Avatar name={mentor?.name} color={mentor?.avatarColor} size={24} />
                              <strong>{mentor?.name}</strong>
                            </span>
                            <span className="badge badge-outline">{offer.level}</span>
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: '13px', fontWeight: 600, color: 'var(--ink-muted)' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Clock size={14} strokeWidth={2} /> {offer.duration}m
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Star size={14} strokeWidth={2} fill="#FF6B5E" color="#101B3D" />
                              {rating.count > 0 ? `${rating.average} (${rating.count})` : 'New'}
                            </span>
                            {nextOpenSlot && (
                              <span>Next: {formatDateTime(nextOpenSlot.startTime)}</span>
                            )}
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              paddingTop: 10,
                              borderTop: '2px solid var(--ink)',
                              marginTop: 'auto',
                            }}
                          >
                            {isFullyBooked ? (
                              <span className="badge badge-muted">Fully Booked</span>
                            ) : openSlots <= 2 ? (
                              <span className="exp-low-slots" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--pop)' }}>
                                Only {openSlots} left
                              </span>
                            ) : (
                              <span style={{ fontSize: '13px', fontWeight: 700 }}>
                                {openSlots} open
                              </span>
                            )}

                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={isFullyBooked}
                              onClick={(e) => {
                                e.stopPropagation();
                                openOffer(offer.id);
                              }}
                            >
                              {isFullyBooked ? 'Fully Booked' : 'Book'}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {remainingCount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 32 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setVisibleCount((c) => c + 9)}
                    >
                      Load more ({remainingCount} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Bottom Sheet */}
      <Modal
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filters"
      >
        <div style={{ display: 'grid', gap: 16 }}>
          {renderFilterGroups()}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                clearAllFilters();
                setMobileFiltersOpen(false);
              }}
            >
              Clear all
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Apply
            </button>
          </div>
        </div>
      </Modal>

      {/* Quick-View Drawer / Slot Picker */}
      {selectedOffer && (
        <div
          className="modal-backdrop"
          style={{ justifyContent: 'flex-end', padding: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOfferId(null);
          }}
        >
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
            className="explore-drawer"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <h2 id="drawer-title" style={{ fontSize: '24px', margin: 0 }}>{selectedOffer.title}</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label="Close drawer"
                onClick={() => setSelectedOfferId(null)}
                style={{ minWidth: 44, minHeight: 44, padding: 0 }}
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <span className="badge badge-accent">{selectedOffer.category}</span>
              <span className="badge badge-outline">{selectedOffer.level}</span>
              <span className="badge badge-outline">{selectedOffer.duration} min</span>
              <span className="badge badge-yellow">{selectedOffer.cost} credits</span>
            </div>

            <p style={{ color: 'var(--ink-muted)' }}>{selectedOffer.description}</p>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <Avatar
                name={memberMap[selectedOffer.mentorId]?.name}
                color={memberMap[selectedOffer.mentorId]?.avatarColor}
                size={36}
              />
              <div>
                <div style={{ fontWeight: 700 }}>{memberMap[selectedOffer.mentorId]?.name}</div>
                <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>Mentor</div>
              </div>
            </div>

            {inlineError && (
              <div className="inline-alert inline-alert-error" role="alert" style={{ marginBottom: 16 }}>
                <AlertCircle size={16} strokeWidth={2} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{inlineError}</span>
              </div>
            )}

            <h3 style={{ fontSize: '16px', marginBottom: 10 }}>Pick a time slot</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {selectedOffer.slots.map((slot) => {
                const isTaken = Boolean(slot.bookingId);
                const isPast = new Date(slot.startTime).getTime() <= Date.now();
                return (
                  <button
                    key={slot.id}
                    type="button"
                    className={`btn btn-secondary ${shakenSlotId === slot.id ? 'exp-slot-shake' : ''}`}
                    onClick={() => handleBookSlot(selectedOffer.id, slot.id)}
                    style={{
                      justifyContent: 'space-between',
                      width: '100%',
                      opacity: isTaken || isPast ? 0.75 : 1,
                    }}
                  >
                    <span>{formatDateTime(slot.startTime)}</span>
                    {isTaken ? (
                      <span className="badge badge-warning">Taken</span>
                    ) : isPast ? (
                      <span className="badge badge-muted">Passed</span>
                    ) : (
                      <span className="badge badge-success">Available</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Booking Confirmation Modal */}
      <Modal
        open={Boolean(confirmedBooking)}
        onClose={() => setConfirmedBooking(null)}
        title="Session booked!"
      >
        {confirmedBooking && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
              Your spot for <strong>{confirmedBooking.offer?.title}</strong> is confirmed.
              {confirmedBooking.booking.cost} credits were deducted from your wallet.
            </p>
            <div
              className="card"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: 'var(--primary-soft)',
              }}
            >
              <div>
                <div style={{ fontSize: '12px', fontWeight: 600 }}>Booking ID</div>
                <strong style={{ fontSize: '20px', letterSpacing: '0.04em' }}>
                  {confirmedBooking.booking.id}
                </strong>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => copyBookingId(confirmedBooking.booking.id)}
              >
                {copied ? <Check size={14} strokeWidth={2} /> : <Copy size={14} strokeWidth={2} />}
                {copied ? 'Copied' : 'Copy ID'}
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary" onClick={() => setConfirmedBooking(null)}>
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      <style>{`
        .explore-search-bar {
          display: flex;
          gap: 10px;
          max-width: 680px;
        }
        @media (max-width: 639px) {
          .explore-search-bar { flex-direction: column; }
        }
        .explore-cat-row {
          display: flex;
          gap: 8px;
          padding-top: 12px;
          padding-bottom: 12px;
          overflow-x: auto;
          scroll-behavior: smooth;
          scrollbar-width: none;
        }
        .exp-search-wrap:focus-within .exp-search-icon {
          color: var(--primary) !important;
          transform: translateY(-50%) scale(1.1) !important;
        }
        .exp-cat-chip {
          transition: transform 160ms ease-out, background-color 180ms ease-out;
        }
        .exp-cat-chip:active { transform: scale(0.96); }
        @media (hover: hover) {
          .exp-cat-chip:hover { transform: translateY(-2px); }
          .exp-cat-chip:hover .exp-cat-icon { animation: expWiggle 350ms ease-out; }
        }
        .exp-shimmer {
          background: linear-gradient(90deg, var(--primary-soft) 25%, var(--bg) 50%, var(--primary-soft) 75%);
          background-size: 200% 100%;
          animation: expShimmer 1.2s infinite;
          border-radius: 6px;
        }
        @media (prefers-reduced-motion: no-preference) {
          .exp-title-in { animation: expFadeUp 450ms cubic-bezier(0.22, 1, 0.36, 1) both; }
          .exp-sub-in { animation: expFadeUp 450ms cubic-bezier(0.22, 1, 0.36, 1) 100ms both; }
          .exp-bal-in { animation: expPopIn 450ms cubic-bezier(0.22, 1, 0.36, 1) 120ms both; }
          .exp-search-in { animation: expFadeUp 450ms cubic-bezier(0.22, 1, 0.36, 1) 150ms both; }
          .exp-cat-chip { animation: expFadeUp 400ms cubic-bezier(0.22, 1, 0.36, 1) var(--stagger, 0ms) both; }
          .exp-cat-chip.is-selected { animation: expSpring 260ms ease-out; }
          .explore-card { animation: expFadeUp 400ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        }
        @keyframes expFadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes expPopIn {
          0% { opacity: 0; transform: scale(0.9); }
          70% { opacity: 1; transform: scale(1.04); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes expSpring {
          0% { transform: scale(0.94); }
          60% { transform: scale(1.06); }
          100% { transform: scale(1); }
        }
        @keyframes expWiggle {
          0%, 100% { transform: rotate(0deg); }
          30% { transform: rotate(-8deg); }
          65% { transform: rotate(8deg); }
        }
        .exp-thumb-icon {
          transition: transform 200ms ease-out;
        }
        @media (hover: hover) {
          .explore-card.is-bookable:hover {
            transform: translate(-4px, -4px);
            box-shadow: 8px 8px 0 var(--ink);
          }
          .explore-card.is-bookable:hover .exp-thumb-icon {
            transform: scale(1.12) rotate(4deg);
          }
          .explore-card.is-bookable:hover .exp-coin-sticker {
            animation: expWiggle 350ms ease-out;
          }
          .explore-card.is-fully-booked:hover {
            transform: none;
            box-shadow: none;
          }
        }
        @media (prefers-reduced-motion: no-preference) {
          .exp-low-slots { animation: expPulse 2s ease-in-out infinite; }
          .exp-slot-shake { animation: expShake 350ms ease-out; }
        }
        @media (prefers-reduced-motion: reduce) {
          .exp-slot-shake { background-color: var(--danger-soft) !important; }
        }
        @keyframes expPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
        @keyframes expShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
        @keyframes expShimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .explore-cat-row::-webkit-scrollbar { display: none; }
        .explore-layout {
          display: grid;
          grid-template-columns: 1fr;
          gap: 28px;
          align-items: start;
        }
        .explore-sidebar {
          display: none;
        }
        @media (min-width: 1024px) {
          .explore-layout { grid-template-columns: 280px 1fr; }
          .explore-sidebar {
            display: block;
            position: sticky;
            top: 96px;
          }
          .explore-mobile-filter-btn { display: none; }
        }
        .explore-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 20px;
        }
        @media (min-width: 640px) {
          .explore-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (min-width: 1280px) {
          .explore-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        .explore-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .explore-drawer {
          width: min(440px, 100%);
          height: 100%;
          background: var(--surface);
          border-left: 2px solid var(--ink);
          padding: 24px;
          overflow-y: auto;
        }
        @media (max-width: 639px) {
          .explore-drawer {
            width: 100%;
            height: auto;
            max-height: 85vh;
            border-left: none;
            border-top: 2px solid var(--ink);
            border-radius: 14px 14px 0 0;
          }
        }
      `}</style>
    </div>
  );
}
