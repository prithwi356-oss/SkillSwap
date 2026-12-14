import React from 'react';

export function Illustration({ name, width = 260, height = 200, alt, className = '', style = {} }) {
  return (
    <div
      role="img"
      aria-label={alt || name}
      className={className}
      style={{
        width: '100%',
        maxWidth: width,
        height,
        borderRadius: 'var(--radius-card)',
        border: '2px dashed var(--ink)',
        backgroundColor: 'var(--primary-soft)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        padding: 16,
        textAlign: 'center',
        color: 'var(--ink)',
        fontSize: '13px',
        fontWeight: 700,
        ...style,
      }}
    >
      <span>{alt}</span>
      <span style={{ fontSize: '11px', color: 'var(--ink-muted)', fontWeight: 500 }}>
        /src/assets/illustrations/{name}
      </span>
    </div>
  );
}
