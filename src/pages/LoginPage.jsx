import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, ArrowRight } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { getBalance } from '../lib/rules.js';
import { Avatar } from '../components/Avatar.jsx';

export default function LoginPage() {
  const { state, activeMember, actions } = useStore();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState(activeMember.id);
  const [email, setEmail] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    actions.switchMember(selectedId);
    navigate('/explore');
  };

  return (
    <div>
      <section className="band-soft" style={{ padding: '40px 0' }}>
        <div className="container">
          <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginBottom: 6 }}>
            Sign in to <span className="h1-mark">SkillSwap</span>
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: 0 }}>
            Pick a demo student profile to test bookings, wallet credits, and mentoring.
          </p>
        </div>
      </section>

      <div className="container" style={{ paddingTop: 32, paddingBottom: 64 }}>
        <div className="card" style={{ maxWidth: 520, padding: 28 }}>
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 20 }}>
            <div className="field">
              <label htmlFor="login-email">Campus email (optional)</label>
              <input
                id="login-email"
                type="email"
                className="input"
                placeholder="student@campus.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <span style={{ fontSize: '14px', fontWeight: 700 }}>Choose student profile</span>
              <div style={{ display: 'grid', gap: 10, marginTop: 4 }}>
                {state.members.map((m) => {
                  const isSelected = selectedId === m.id;
                  const bal = getBalance(state, m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedId(m.id)}
                      className="btn btn-secondary"
                      style={{
                        justifyContent: 'space-between',
                        width: '100%',
                        backgroundColor: isSelected ? 'var(--primary-soft)' : 'var(--surface)',
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Avatar name={m.name} color={m.avatarColor} size={28} />
                        <span>{m.name}</span>
                      </span>
                      <span className="badge badge-yellow">{bal} cr</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              <LogIn size={16} strokeWidth={2} />
              Continue as {state.members.find((m) => m.id === selectedId)?.name.split(' ')[0]}
              <ArrowRight size={16} strokeWidth={2} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
