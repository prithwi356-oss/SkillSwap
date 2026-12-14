import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Download,
  RotateCcw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../lib/store.jsx';
import { STARTING_CREDITS, getLedgerSum } from '../lib/rules.js';
import { formatDateTime } from '../lib/format.js';
import { EmptyState } from '../components/EmptyState.jsx';

const EMPTY_MESSAGES = {
  all: {
    title: 'No ledger entries yet',
    desc: 'Book a skill session or teach one to see your time credits move.',
  },
  booking: {
    title: 'No bookings yet',
    desc: 'Browse the marketplace to book your first 1-on-1 session.',
  },
  refund: {
    title: 'No refunds yet',
    desc: 'Cancel a session early and your refund will show up here.',
  },
  earning: {
    title: 'No earnings yet',
    desc: 'Teach a session and mark it completed in Mentor Desk to earn credits.',
  },
};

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

export default function WalletPage() {
  const { state, activeMember, balance, addToast } = useStore();
  const [typeFilter, setTypeFilter] = useState('all');
  const [exported, setExported] = useState(false);

  const ledgerSum = getLedgerSum(state, activeMember.id);

  // Read-only selector for summary totals
  const summary = useMemo(() => {
    const mine = state.ledger.filter((e) => e.memberId === activeMember.id);
    let spent = 0;
    let refunded = 0;
    let earned = 0;
    for (const e of mine) {
      if (e.type === 'booking') spent += Math.abs(e.amount);
      else if (e.type === 'refund') refunded += e.amount;
      else if (e.type === 'earning') earned += e.amount;
    }
    return { spent, refunded, earned };
  }, [state.ledger, activeMember.id]);

  const displayBalance = useCountUp(balance, 700);
  const displaySpent = useCountUp(summary.spent, 700);
  const displayRefunded = useCountUp(summary.refunded, 700);
  const displayEarned = useCountUp(summary.earned, 700);

  const memberLedger = useMemo(() => {
    return state.ledger
      .filter((entry) => entry.memberId === activeMember.id)
      .filter((entry) => (typeFilter === 'all' ? true : entry.type === typeFilter))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [state.ledger, activeMember.id, typeFilter]);

  const exportCsv = () => {
    const allMine = state.ledger
      .filter((entry) => entry.memberId === activeMember.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const header = ['Date', 'Type', 'Amount', 'Offer', 'Booking ID'];
    const rows = allMine.map((e) => [
      e.date,
      e.type,
      e.amount,
      `"${(e.offerTitle || '').replace(/"/g, '""')}"`,
      e.bookingId,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillswap-ledger-${activeMember.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    setExported(true);
    addToast('Ledger exported', 'success');
    setTimeout(() => setExported(false), 1500);
  };

  const copyId = async (id) => {
    try {
      await navigator.clipboard.writeText(id);
      addToast(`Copied ${id}`, 'info');
    } catch {
      // ignore
    }
  };

  const emptyInfo = EMPTY_MESSAGES[typeFilter] || EMPTY_MESSAGES.all;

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
            <h1 className="wal-title-in" style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginBottom: 6 }}>
              Credit wallet
            </h1>
            <p className="wal-sub-in" style={{ color: 'var(--ink-muted)', margin: 0 }}>
              Every credit for <strong>{activeMember.name}</strong> is computed live from the ledger.
            </p>
          </div>

          <button type="button" className="btn btn-secondary wal-export-btn" onClick={exportCsv}>
            {exported ? <Check size={16} strokeWidth={2} /> : <Download size={16} strokeWidth={2} className="wal-dl-icon" />}
            {exported ? 'Exported' : 'Export CSV'}
          </button>
        </div>
      </section>

      <div key={activeMember.id} className="container wal-member-fade" style={{ paddingTop: 32, paddingBottom: 64 }}>
        {/* Balance Card */}
        <div
          className="card wal-balance-card"
          style={{
            marginBottom: 24,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div>
            <div style={{ fontSize: '14px', color: 'var(--ink-muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Coins size={18} strokeWidth={2} className="wal-coin-spin" />
              Available balance
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6 }}>
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '72px',
                  fontWeight: 800,
                  lineHeight: 1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {displayBalance}
              </span>
              <span style={{ fontSize: '20px', color: 'var(--ink-muted)', fontWeight: 600 }}>
                credits
              </span>
            </div>
          </div>

          <div
            className="badge badge-success wal-reconcile"
            tabIndex={0}
            title={`${STARTING_CREDITS} starting credits, minus ${summary.spent} spent, plus ${summary.refunded + summary.earned} returned/earned`}
            style={{
              padding: '10px 16px',
              fontSize: '14px',
              borderRadius: 'var(--radius-input)',
            }}
          >
            <CheckCircle2 size={16} strokeWidth={2} />
            <span>
              {STARTING_CREDITS} starting + ({ledgerSum >= 0 ? `+${ledgerSum}` : ledgerSum}) ledger ={' '}
              <strong>{balance}</strong> ✓
            </span>
          </div>
        </div>

        {/* 3 Summary Tiles */}
        <div className="wal-summary-grid" style={{ marginBottom: 24 }}>
          <div className="card wal-sum-tile" style={{ '--stagger': '0ms' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-muted)' }}>Total spent</span>
              <ArrowUpRight size={18} strokeWidth={2} className="wal-tile-icon" color="var(--danger)" />
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800 }}>
              {displaySpent} cr
            </div>
          </div>

          <div className="card wal-sum-tile" style={{ '--stagger': '100ms' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-muted)' }}>Refunded</span>
              <RotateCcw size={18} strokeWidth={2} className="wal-tile-icon" color="var(--success)" />
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800 }}>
              {displayRefunded} cr
            </div>
          </div>

          <div className="card wal-sum-tile" style={{ '--stagger': '200ms' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-muted)' }}>Earned</span>
              <ArrowDownLeft size={18} strokeWidth={2} className="wal-tile-icon" color="var(--success)" />
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800 }}>
              {displayEarned} cr
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginTop: 24,
            marginBottom: 24,
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['all', 'booking', 'refund', 'earning'].map((t) => (
              <button
                key={t}
                type="button"
                className={`btn btn-sm wal-tab ${typeFilter === t ? 'btn-primary is-selected' : 'btn-secondary'}`}
                onClick={() => setTypeFilter(t)}
                style={{ textTransform: 'capitalize' }}
              >
                {t}
              </button>
            ))}
          </div>
          <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-muted)' }}>
            {memberLedger.length} entr{memberLedger.length === 1 ? 'y' : 'ies'}
          </span>
        </div>

        {/* Ledger Table */}
        {memberLedger.length === 0 ? (
          <EmptyState
            title={emptyInfo.title}
            description={emptyInfo.desc}
            action={
              <Link to="/explore" className="btn btn-primary">
                <Coins size={16} strokeWidth={2} />
                Browse skills
              </Link>
            }
          />
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="wallet-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Skill</th>
                  <th>Booking ID</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {memberLedger.map((entry, idx) => (
                  <tr key={entry.id} className="wal-row" style={{ '--stagger': `${Math.min(idx, 9) * 50}ms` }}>
                    <td data-label="Date">{formatDateTime(entry.date)}</td>
                    <td data-label="Type">
                      <span
                        className={`badge ${
                          entry.type === 'earning'
                            ? 'badge-yellow'
                            : entry.type === 'refund'
                            ? 'badge-success'
                            : 'badge-accent'
                        }`}
                        style={{ textTransform: 'capitalize' }}
                      >
                        {entry.type}
                      </span>
                    </td>
                    <td data-label="Skill" style={{ fontWeight: 600 }}>
                      {entry.offerTitle}
                    </td>
                    <td data-label="Booking ID">
                      <button
                        type="button"
                        onClick={() => copyId(entry.bookingId)}
                        className="wal-copy-id"
                        title="Copy booking ID"
                      >
                        <span style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '13px' }}>
                          {entry.bookingId}
                        </span>
                        <Copy size={12} strokeWidth={2} className="wal-copy-icon" />
                      </button>
                    </td>
                    <td
                      data-label="Amount"
                      className="wal-amount"
                      style={{
                        textAlign: 'right',
                        fontWeight: 800,
                        fontVariantNumeric: 'tabular-nums',
                        color: entry.amount > 0 ? 'var(--success)' : 'var(--danger)',
                      }}
                    >
                      {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style>{`
        .wal-summary-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
        }
        @media (min-width: 768px) {
          .wal-summary-grid { grid-template-columns: repeat(3, 1fr); }
        }
        .wal-copy-id {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: none;
          border: none;
          padding: 4px 6px;
          border-radius: 6px;
          cursor: pointer;
        }
        .wal-copy-icon { opacity: 0.45; transition: opacity 150ms ease; }
        .wallet-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
        }
        .wallet-table th,
        .wallet-table td {
          padding: 14px 16px;
          text-align: left;
          border-bottom: 2px solid var(--ink);
        }
        .wallet-table th {
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          background-color: var(--primary-soft);
        }
        .wallet-table tr:last-child td { border-bottom: none; }

        @media (max-width: 639px) {
          .wallet-table thead { display: none; }
          .wallet-table, .wallet-table tbody, .wallet-table tr, .wallet-table td {
            display: block;
            width: 100%;
          }
          .wallet-table tr {
            padding: 14px 16px;
            border-bottom: 2px solid var(--ink);
          }
          .wallet-table td {
            border-bottom: none;
            padding: 4px 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
            text-align: right !important;
          }
          .wallet-table td::before {
            content: attr(data-label);
            font-weight: 700;
            color: var(--ink-muted);
            font-size: 12px;
            text-align: left;
          }
        }

        @media (hover: hover) {
          .wal-balance-card:hover,
          .wal-sum-tile:hover {
            transform: translate(-4px, -4px);
            box-shadow: 8px 8px 0 var(--ink);
          }
          .wal-sum-tile:hover .wal-tile-icon { animation: walWiggle 350ms ease-out; }
          .wal-reconcile:hover { transform: scale(1.03); }
          .wal-export-btn:hover .wal-dl-icon { transform: translateY(2px); }
          .wal-row:hover { background-color: var(--primary-soft); }
          .wal-row:hover .wal-copy-icon { opacity: 1; }
          .wal-row:hover .wal-amount { transform: scale(1.06); }
        }
        .wal-dl-icon, .wal-amount, .wal-reconcile { transition: transform 180ms ease-out; }

        @media (prefers-reduced-motion: no-preference) {
          .wal-title-in { animation: walFadeUp 450ms cubic-bezier(0.22, 1, 0.36, 1) both; }
          .wal-sub-in { animation: walFadeUp 450ms cubic-bezier(0.22, 1, 0.36, 1) 100ms both; }
          .wal-balance-card { animation: walScaleIn 450ms cubic-bezier(0.22, 1, 0.36, 1) both; }
          .wal-coin-spin { animation: walCoinSpin 700ms ease-out; }
          .wal-sum-tile { animation: walFadeUp 450ms cubic-bezier(0.22, 1, 0.36, 1) var(--stagger, 0ms) both; }
          .wal-row { animation: walFadeUp 400ms cubic-bezier(0.22, 1, 0.36, 1) var(--stagger, 0ms) both; }
          .wal-member-fade { animation: walFadeUp 250ms ease-out both; }
        }
        @keyframes walFadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes walScaleIn {
          from { opacity: 0; transform: scale(0.96); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes walCoinSpin {
          from { transform: rotateY(0deg); }
          to { transform: rotateY(360deg); }
        }
        @keyframes walWiggle {
          0%, 100% { transform: rotate(0deg); }
          30% { transform: rotate(-8deg); }
          65% { transform: rotate(8deg); }
        }
      `}</style>
    </div>
  );
}
