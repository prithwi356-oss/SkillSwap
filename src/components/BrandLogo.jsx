import React from 'react';

export function BrandLogo({ size = 28, showText = true }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="16"
          cy="16"
          r="12.5"
          stroke="var(--primary)"
          strokeWidth="2.2"
          strokeDasharray="58 14"
          strokeLinecap="round"
        />
        <path
          d="M23.5 6.5L26 10.5L21.5 11"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16 10.5V16L19.8 18.2"
          stroke="var(--text)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showText && (
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: '1.25rem',
            letterSpacing: '-0.02em',
            color: 'var(--text)',
          }}
        >
          SkillSwap
        </span>
      )}
    </span>
  );
}
