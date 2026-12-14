import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { BrandLogo } from './BrandLogo.jsx';
import { Modal } from './Modal.jsx';

export function Footer() {
  const { actions } = useStore();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <footer
      style={{
        borderTop: '2px solid var(--ink)',
        backgroundColor: '#101B3D',
        color: '#FFF8EC',
        padding: '56px 0 36px',
        marginTop: 64,
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 'var(--space-6)',
            marginBottom: 'var(--space-6)',
          }}
        >
          <div style={{ gridColumn: 'span 1' }}>
            <BrandLogo size={26} />
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginTop: 'var(--space-3)' }}>
              Teach an hour. Learn an hour. Peer skill-exchange powered by time credits.
            </p>
          </div>

          <div>
            <h4 style={{ fontSize: 'var(--text-sm)', fontFamily: 'var(--font-body)', marginBottom: 'var(--space-3)' }}>
              Product
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8, fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              <li><Link to="/explore">Explore skills</Link></li>
              <li><Link to="/wallet">Credit wallet</Link></li>
              <li><Link to="/sessions">My sessions</Link></li>
              <li><Link to="/mentor">Mentor desk</Link></li>
            </ul>
          </div>

          <div>
            <h4 style={{ fontSize: 'var(--text-sm)', fontFamily: 'var(--font-body)', marginBottom: 'var(--space-3)' }}>
              Learn
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8, fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              <li><Link to="/how-it-works">How credits work</Link></li>
              <li><Link to="/about">About SkillSwap</Link></li>
              <li><Link to="/faq">FAQ</Link></li>
            </ul>
          </div>

          <div>
            <h4 style={{ fontSize: 'var(--text-sm)', fontFamily: 'var(--font-body)', marginBottom: 'var(--space-3)' }}>
              Project
            </h4>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-3)' }}>
              Built for SkillSwap Campus Hackathon
              <br />
              <strong>NAME-PRITHWI ROY ROLL NUMBER-2601040007</strong>
            </p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setConfirmOpen(true)}
            >
              <RotateCcw size={14} strokeWidth={1.5} />
              Reset demo
            </button>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid var(--border)',
            paddingTop: 'var(--space-4)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-muted)',
          }}
        >
          <span>All members and offers are fictional demo data.</span>
          <span>10 starting credits • Every balance computed from ledger</span>
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Reset demo data?"
      >
        <p style={{ color: 'var(--text-muted)' }}>
          This restores all 6 demo students, 14 skill offers, bookings, and ledger
          entries to their initial state. Any new offers or bookings you created will be cleared.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setConfirmOpen(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              actions.resetDemo();
              setConfirmOpen(false);
            }}
          >
            Reset demo
          </button>
        </div>
      </Modal>
    </footer>
  );
}
