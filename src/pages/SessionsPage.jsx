import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Coins, Star } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { MAX_ACTIVE_BOOKINGS, getCancellationRefund } from '../lib/rules.js';
import { formatDateTime } from '../lib/format.js';
import { Avatar } from '../components/Avatar.jsx';
import { Modal } from '../components/Modal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

const TABS = [
  { key: 'Booked', label: 'Upcoming' },
  { key: 'Completed', label: 'Completed' },
  { key: 'Cancelled', label: 'Cancelled' },
];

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

export default function SessionsPage() {
  const { state, activeMember, activeBookings, actions } = useStore();
  const [tab, setTab] = useState('Booked');
  const [cancelTarget, setCancelTarget] = useState(null);

  const memberMap = useMemo(() => {
    const map = {};
    for (const m of state.members) map[m.id] = m;
    return map;
  }, [state.members]);

  const offerMap = useMemo(() => {
    const map = {};
    for (const o of state.offers) map[o.id] = o;
    return map;
  }, [state.offers]);

  const tabCounts = useMemo(() => {
    const counts = { Booked: 0, Completed: 0, Cancelled: 0 };
    for (const b of state.bookings) {
      if (b.learnerId === activeMember.id && counts[b.status] !== undefined) {
        counts[b.status] += 1;
      }
    }
    return counts;
  }, [state.bookings, activeMember.id]);

  const myBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.learnerId === activeMember.id && b.status === tab)
      .map((b) => {
        const offer = offerMap[b.offerId];
        const mentor = offer ? memberMap[offer.mentorId] : null;
        const slot = offer?.slots.find((s) => s.id === b.slotId);
        return { booking: b, offer, mentor, slot };
      });
  }, [state.bookings, activeMember.id, tab, offerMap, memberMap]);

  const nowMs = Date.now();

  const refundPreview = useMemo(() => {
    if (!cancelTarget) return 0;
    const slotMs = cancelTarget.slot
      ? new Date(cancelTarget.slot.startTime).getTime()
      : nowMs;
    return getCancellationRefund(cancelTarget.booking, slotMs, nowMs);
  }, [cancelTarget, nowMs]);

  const handleCancelClick = (item) => {
    if (item.booking.status !== 'Booked') {
      actions.cancel(item.booking.id);
      return;
    }
    setCancelTarget(item);
  };

  const atLimit = activeBookings.length >= MAX_ACTIVE_BOOKINGS;

  return (
    <div>
      {/* Header Band */}
      <section className="band-soft" style={{ padding: '40px 0' }}>
        <div
          className="container"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <div>
            <h1 className="ses-title-in" style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginBottom: 6 }}>
              My sessions
            </h1>
            <p className="ses-sub-in" style={{ color: 'var(--ink-muted)', margin: 0 }}>
              Sessions booked by <strong>{activeMember.name}</strong>. Cancel 2+ hours ahead for a full refund.
            </p>
          </div>

          <div
            className={`badge ${atLimit ? 'badge-pop' : 'badge-yellow'}`}
            style={{ fontSize: '14px', padding: '8px 16px' }}
          >
            Active bookings: {activeBookings.length} / {MAX_ACTIVE_BOOKINGS}
          </div>
        </div>
      </section>

      <div key={activeMember.id} className="container ses-member-fade" style={{ paddingTop: 24, paddingBottom: 64 }}>
        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Session status"
          style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}
        >
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`btn btn-sm ${tab === t.key ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab(t.key)}
              style={{ gap: 8 }}
            >
              <span>{t.label}</span>
              <span className="badge badge-outline" style={{ padding: '2px 8px' }}>
                {tabCounts[t.key]}
              </span>
            </button>
          ))}
        </div>

        {myBookings.length === 0 ? (
          <EmptyState
            title={`No ${TABS.find((t) => t.key === tab)?.label.toLowerCase()} sessions`}
            description="Browse the skill marketplace to book a 1-on-1 session with a peer."
            action={
              <Link to="/explore" className="btn btn-primary">
                Explore skills
              </Link>
            }
          />
        ) : (
          <div style={{ display: 'grid', gap: 16 }}>
            {myBookings.map(({ booking, offer, mentor, slot }, idx) => {
              const slotTime = slot ? slot.startTime : booking.createdAt;
              const slotMs = new Date(slotTime).getTime();
              const hintRefund =
                booking.status === 'Booked'
                  ? getCancellationRefund(booking, slotMs, nowMs)
                  : 0;

              return (
                <article
                  key={booking.id}
                  className="card ses-card"
                  style={{
                    padding: 24,
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 16,
                    '--stagger': `${Math.min(idx, 8) * 60}ms`,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: '1 1 320px' }}>
                    {/* Top row: status badge, booking ID, countdown */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          className={`badge ${
                            booking.status === 'Booked'
                              ? 'badge-accent'
                              : booking.status === 'Completed'
                              ? 'badge-success'
                              : 'badge-muted'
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

                    <h3 style={{ margin: 0, fontSize: '20px' }}>
                      {offer ? offer.title : 'Skill session'}
                    </h3>

                    {/* Meta row */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, fontSize: '14px', color: 'var(--ink-muted)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink)', fontWeight: 600 }}>
                        <Avatar name={mentor?.name} color={mentor?.avatarColor} size={22} />
                        {mentor?.name || 'Peer'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Calendar size={14} strokeWidth={2} />
                        {formatDateTime(slotTime)}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Coins size={14} strokeWidth={2} />
                        {booking.cost} {booking.cost === 1 ? 'credit' : 'credits'}
                      </span>
                      {offer && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <Clock size={14} strokeWidth={2} />
                          {offer.duration}m
                        </span>
                      )}
                    </div>

                    {booking.status === 'Booked' && (
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-muted)' }}>
                        Cancel now → {hintRefund} {hintRefund === 1 ? 'credit' : 'credits'} refunded
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    {booking.status === 'Completed' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }} aria-label="Rate this session">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const filled = booking.rating !== null && star <= booking.rating;
                          return (
                            <button
                              key={star}
                              type="button"
                              className="btn btn-ghost btn-sm ses-star-btn"
                              aria-label={`Rate ${star} out of 5`}
                              onClick={() => actions.rate(booking.id, star)}
                              style={{
                                minWidth: 40,
                                minHeight: 40,
                                padding: 0,
                                color: filled ? 'var(--pop)' : 'var(--ink-muted)',
                              }}
                            >
                              <Star
                                size={18}
                                strokeWidth={2}
                                fill={filled ? 'currentColor' : 'none'}
                              />
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleCancelClick({ booking, offer, slot })}
                    >
                      Cancel
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Cancel Confirm Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel this session?"
      >
        {cancelTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
              You are cancelling <strong>{cancelTarget.offer?.title}</strong> (
              {cancelTarget.booking.id}).
            </p>
            <div className="inline-alert inline-alert-info">
              <span>
                You will receive a refund of{' '}
                <strong>
                  {refundPreview} credit{refundPreview === 1 ? '' : 's'}
                </strong>{' '}
                (out of {cancelTarget.booking.cost}). The time slot will reopen for other
                students.
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setCancelTarget(null)}>
                Keep session
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  actions.cancel(cancelTarget.booking.id);
                  setCancelTarget(null);
                }}
              >
                Confirm cancel
              </button>
            </div>
          </div>
        )}
      </Modal>

      <style>{`
        @media (hover: hover) {
          .ses-card:hover {
            transform: translate(-4px, -4px);
            box-shadow: 8px 8px 0 var(--ink);
          }
          .ses-star-btn:hover { transform: scale(1.15); }
        }
        @media (prefers-reduced-motion: no-preference) {
          .ses-title-in { animation: sesFadeUp 450ms cubic-bezier(0.22, 1, 0.36, 1) both; }
          .ses-sub-in { animation: sesFadeUp 450ms cubic-bezier(0.22, 1, 0.36, 1) 100ms both; }
          .ses-card { animation: sesFadeUp 450ms cubic-bezier(0.22, 1, 0.36, 1) var(--stagger, 0ms) both; }
          .ses-member-fade { animation: sesFadeUp 250ms ease-out both; }
        }
        @keyframes sesFadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
