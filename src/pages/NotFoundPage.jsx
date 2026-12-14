import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div
      className="container page-section"
      style={{
        textAlign: 'center',
        maxWidth: 540,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 'var(--space-4)',
      }}
    >
      <svg width="96" height="72" viewBox="0 0 96 72" fill="none" aria-hidden="true">
        <circle cx="48" cy="36" r="28" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="6 6" />
        <path d="M48 22v14l9 5" stroke="var(--text)" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <h1>Page not found</h1>
      <p style={{ color: 'var(--text-muted)', margin: 0 }}>
        That route doesn’t exist on SkillSwap. Head back home or browse open skills.
      </p>
      <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
        <Link to="/" className="btn btn-primary">Go home</Link>
        <Link to="/explore" className="btn btn-secondary">Explore skills</Link>
      </div>
    </div>
  );
}
