import React from 'react';
import { Illustration } from './Illustration.jsx';

export function EmptyState({ title, description, action }) {
  return (
    <div
      className="card"
      style={{
        textAlign: 'center',
        padding: '48px 24px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <Illustration
        name="empty-state.webp"
        width={180}
        height={130}
        alt="No items yet"
      />
      <h3 style={{ margin: 0 }}>{title}</h3>
      <p style={{ margin: 0, color: 'var(--ink-muted)', maxWidth: 420 }}>{description}</p>
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}
