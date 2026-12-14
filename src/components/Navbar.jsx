import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Menu, X, Palette, ChevronDown, Coins } from 'lucide-react';
import { useStore, THEMES } from '../lib/store.jsx';
import { BrandLogo } from './BrandLogo.jsx';
import { Avatar } from './Avatar.jsx';

const NAV_LINKS = [
  { to: '/explore', label: 'Explore' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/wallet', label: 'Wallet' },
  { to: '/sessions', label: 'My Sessions' },
  { to: '/mentor', label: 'Mentor Desk' },
];

const THEME_META = {
  sky: { label: 'Sky', swatch: '#1274B8', bg: '#FFFFFF' },
  night: { label: 'Night', swatch: '#38BDF8', bg: '#0B192C' },
};

export function Navbar() {
  const { state, activeMember, balance, theme, setTheme, actions } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const themeRef = useRef(null);
  const memberRef = useRef(null);
  const drawerRef = useRef(null);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY || 0;
        setScrolled(y > 80);
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        setScrollProgress(docH > 0 ? Math.min(1, y / docH) : 0);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (themeRef.current && !themeRef.current.contains(e.target)) setThemeOpen(false);
      if (memberRef.current && !memberRef.current.contains(e.target)) setMemberOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setThemeOpen(false);
        setMemberOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen || !drawerRef.current) return;
    const focusable = drawerRef.current.querySelectorAll('a, button');
    if (focusable.length) focusable[0].focus();
  }, [mobileOpen]);

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 500,
        backgroundColor: 'var(--bg)',
        borderBottom: '2px solid var(--ink)',
        boxShadow: scrolled ? '0 3px 0 var(--ink)' : 'none',
        transition: 'box-shadow 200ms ease-out',
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: scrolled ? 64 : 72,
          gap: 16,
          transition: 'height 200ms ease-out',
        }}
      >
        <Link to="/" aria-label="SkillSwap Home">
          <BrandLogo />
        </Link>

        <nav className="nav-desktop" aria-label="Primary">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'nav-link-active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          {/* Theme Switcher */}
          <div ref={themeRef} style={{ position: 'relative' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label="Switch color theme"
              aria-expanded={themeOpen}
              onClick={() => setThemeOpen((v) => !v)}
              style={{ minWidth: 44, minHeight: 44, padding: '0 10px' }}
            >
              <Palette size={18} strokeWidth={1.5} />
            </button>
            {themeOpen && (
              <div
                role="menu"
                aria-label="Color themes"
                className="card"
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 8px)',
                  width: 184,
                  padding: 'var(--space-2)',
                  zIndex: 600,
                }}
              >
                {THEMES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="menuitemradio"
                    aria-checked={theme === t}
                    onClick={() => {
                      setTheme(t);
                      setThemeOpen(false);
                    }}
                    className="btn btn-ghost btn-sm"
                    style={{
                      width: '100%',
                      justifyContent: 'space-between',
                      backgroundColor: theme === t ? 'var(--bg-muted)' : 'transparent',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          backgroundColor: THEME_META[t].bg,
                          border: `3px solid ${THEME_META[t].swatch}`,
                        }}
                      />
                      {THEME_META[t].label}
                    </span>
                    {theme === t && <span aria-hidden="true">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Member Switcher */}
          <div ref={memberRef} style={{ position: 'relative' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Switch demo member"
              aria-expanded={memberOpen}
              onClick={() => setMemberOpen((v) => !v)}
              style={{ minHeight: 44, padding: '0 12px', gap: 8 }}
            >
              <Avatar name={activeMember.name} color={activeMember.avatarColor} size={24} />
              <span className="member-name-hide-sm">{activeMember.name.split(' ')[0]}</span>
              <span className="badge badge-yellow" style={{ gap: 4 }}>
                <Coins size={12} strokeWidth={2} />
                {balance}
              </span>
              <ChevronDown size={14} strokeWidth={1.5} />
            </button>
            {memberOpen && (
              <div
                role="menu"
                aria-label="Demo members"
                className="card"
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 8px)',
                  width: 240,
                  padding: 'var(--space-2)',
                  zIndex: 600,
                }}
              >
                <div
                  style={{
                    fontSize: 'var(--text-xs)',
                    color: 'var(--text-muted)',
                    padding: '4px 10px 8px',
                    fontWeight: 600,
                  }}
                >
                  Switch active student
                </div>
                {state.members.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={m.id === activeMember.id}
                    onClick={() => {
                      actions.switchMember(m.id);
                      setMemberOpen(false);
                    }}
                    className="btn btn-ghost btn-sm"
                    style={{
                      width: '100%',
                      justifyContent: 'space-between',
                      backgroundColor: m.id === activeMember.id ? 'var(--bg-muted)' : 'transparent',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Avatar name={m.name} color={m.avatarColor} size={22} />
                      <span>{m.name}</span>
                    </span>
                    {m.id === activeMember.id && <span aria-hidden="true">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            className="btn btn-ghost btn-sm nav-mobile-btn"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            style={{ minWidth: 44, minHeight: 44, padding: 0 }}
          >
            <Menu size={20} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Thin yellow scroll-progress bar */}
      <div
        aria-hidden="true"
        style={{
          height: 3,
          width: '100%',
          backgroundColor: 'var(--accent)',
          transformOrigin: 'left center',
          transform: `scaleX(${scrollProgress})`,
        }}
      />

      {/* Mobile Slide-over */}
      {mobileOpen && (
        <div
          className="modal-backdrop"
          style={{ justifyContent: 'flex-end', padding: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            style={{
              width: 'min(300px, 85vw)',
              height: '100%',
              backgroundColor: 'var(--bg-elevated)',
              borderLeft: '1px solid var(--border)',
              padding: 'var(--space-5)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-2)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
              <BrandLogo size={24} />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                style={{ minWidth: 44, minHeight: 44, padding: 0 }}
              >
                <X size={20} strokeWidth={1.5} />
              </button>
            </div>
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'nav-link-active' : ''}`
                }
                style={{ padding: '12px 14px', borderRadius: 'var(--radius-control)' }}
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}

      <style>{`
        .nav-desktop {
          display: none;
          align-items: center;
          gap: var(--space-1);
        }
        .nav-link {
          position: relative;
          padding: 8px 12px;
          border-radius: var(--radius-control);
          font-size: var(--text-sm);
          font-weight: 500;
          color: var(--text-muted);
          transition: color var(--transition-fast), background-color var(--transition-fast);
        }
        .nav-link:not(.nav-link-active)::after {
          content: '';
          position: absolute;
          left: 12px;
          right: 12px;
          bottom: 4px;
          height: 2px;
          background-color: var(--ink);
          transform: scaleX(0);
          transform-origin: center;
          transition: transform 180ms ease-out;
        }
        @media (hover: hover) {
          .nav-link:hover {
            color: var(--ink);
            background-color: var(--primary-soft);
          }
          .nav-link:not(.nav-link-active):hover::after {
            transform: scaleX(1);
          }
        }
        .nav-link-active {
          color: #101B3D;
          background-color: var(--accent);
          border: 2px solid var(--ink);
          border-radius: var(--radius-pill);
          font-weight: 700;
        }
        .member-name-hide-sm {
          display: none;
        }
        @media (min-width: 768px) {
          .member-name-hide-sm { display: inline; }
          .nav-desktop { display: flex; }
          .nav-mobile-btn { display: none; }
        }
      `}</style>
    </header>
  );
}
