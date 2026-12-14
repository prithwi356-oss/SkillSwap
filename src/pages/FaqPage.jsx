import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'How do I earn more time credits?',
    a: 'Publish a skill offer in Mentor Desk. Once a student books your slot and the session start time passes, click "Mark Completed" to receive the credits.',
  },
  {
    q: 'Can I book my own skill offer?',
    a: 'No. SkillSwap blocks booking your own offers so credits only move between peers.',
  },
  {
    q: 'What happens if I cancel a session?',
    a: 'If you cancel at least 2 hours before the start time, you get a full refund. Within 2 hours, you receive 50% rounded down.',
  },
  {
    q: 'Why can I only hold 3 active bookings?',
    a: 'Capping active bookings at 3 prevents anyone from hoarding open slots and keeps the marketplace fair for all students.',
  },
  {
    q: 'Where is my data stored?',
    a: 'All demo data is stored locally in your browser via localStorage. You can reset it anytime from the footer.',
  },
];

export default function FaqPage() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="container page-section" style={{ maxWidth: 820 }}>
      <h1>Frequently asked questions</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-6)' }}>
        Everything you need to know about credits, bookings, and mentoring.
      </p>

      <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 'var(--space-3)',
                  padding: 'var(--space-4) var(--space-5)',
                  background: 'transparent',
                  border: 'none',
                  textAlign: 'left',
                  fontWeight: 600,
                  cursor: 'pointer',
                  minHeight: 52,
                }}
              >
                <span>{item.q}</span>
                <ChevronDown
                  size={18}
                  strokeWidth={1.5}
                  style={{
                    transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 180ms ease',
                    flexShrink: 0,
                  }}
                />
              </button>
              {isOpen && (
                <div
                  style={{
                    padding: '0 var(--space-5) var(--space-4)',
                    color: 'var(--text-muted)',
                    fontSize: 'var(--text-sm)',
                  }}
                >
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
