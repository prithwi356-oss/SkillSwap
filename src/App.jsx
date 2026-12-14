import React, { Suspense, lazy, useEffect, useState } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { StoreProvider } from './lib/store.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { Navbar } from './components/Navbar.jsx';
import { Footer } from './components/Footer.jsx';
import { ToastContainer } from './components/ToastContainer.jsx';

const LandingPage = lazy(() => import('./pages/LandingPage.jsx'));
const ExplorePage = lazy(() => import('./pages/ExplorePage.jsx'));
const WalletPage = lazy(() => import('./pages/WalletPage.jsx'));
const SessionsPage = lazy(() => import('./pages/SessionsPage.jsx'));
const MentorDeskPage = lazy(() => import('./pages/MentorDeskPage.jsx'));
const HowItWorksPage = lazy(() => import('./pages/HowItWorksPage.jsx'));
const AboutPage = lazy(() => import('./pages/AboutPage.jsx'));
const FaqPage = lazy(() => import('./pages/FaqPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

const ROUTE_META = {
  '/': {
    title: 'SkillSwap — Teach an hour. Learn an hour.',
    desc: 'Peer skill-exchange for students powered by time credits.',
  },
  '/explore': {
    title: 'Explore Skills — SkillSwap',
    desc: 'Browse 1-on-1 peer skill sessions and book with time credits.',
  },
  '/wallet': {
    title: 'Credit Wallet — SkillSwap',
    desc: 'View your time credit balance, ledger history, and CSV export.',
  },
  '/sessions': {
    title: 'My Sessions — SkillSwap',
    desc: 'Manage upcoming, completed, and cancelled skill sessions.',
  },
  '/mentor': {
    title: 'Mentor Desk — SkillSwap',
    desc: 'Create skill offers, manage time slots, and complete sessions.',
  },
  '/how-it-works': {
    title: 'How It Works — SkillSwap',
    desc: 'Learn how 10 starting credits, 3 active bookings, and the 2-hour cancellation rule work.',
  },
  '/about': {
    title: 'About — SkillSwap',
    desc: 'Why time credits are a fair currency for campus peer learning.',
  },
  '/faq': {
    title: 'FAQ — SkillSwap',
    desc: 'Frequently asked questions about SkillSwap.',
  },
};

function RouteEffects() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const meta = ROUTE_META[pathname] || {
      title: 'Page Not Found — SkillSwap',
      desc: 'SkillSwap peer skill-exchange.',
    };
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.desc);
  }, [pathname]);
  return null;
}

function PageSkeleton() {
  return (
    <div className="container page-section" aria-busy="true" aria-label="Loading page">
      <div className="skeleton" style={{ height: 36, width: 240, marginBottom: 16 }} />
      <div className="skeleton" style={{ height: 18, width: '60%', marginBottom: 32 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
        <div className="skeleton" style={{ height: 180 }} />
        <div className="skeleton" style={{ height: 180 }} />
        <div className="skeleton" style={{ height: 180 }} />
      </div>
    </div>
  );
}

function AnimatedRoutes() {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="page-enter">
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/wallet" element={<WalletPage />} />
        <Route path="/sessions" element={<SessionsPage />} />
        <Route path="/mentor" element={<MentorDeskPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  );
}

function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow((window.scrollY || 0) > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (!show) return null;
  return (
    <button
      type="button"
      className="btn btn-primary"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 700,
        minWidth: 44,
        minHeight: 44,
        padding: 0,
      }}
    >
      <ArrowUp size={18} strokeWidth={2} />
    </button>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <HashRouter>
          <RouteEffects />
          <a href="#main-content" className="skip-link">
            Skip to content
          </a>
          <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <div
              style={{
                backgroundColor: 'var(--accent)',
                color: '#101B3D',
                borderBottom: '2px solid var(--ink)',
                padding: '6px 0',
                fontSize: '12px',
                fontWeight: 800,
                letterSpacing: '0.03em',
              }}
            >
              <div
                className="container"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <span>NAME-PRITHWI ROY</span>
                <span>ROLL NUMBER-2601040007</span>
              </div>
            </div>
            <main id="main-content" style={{ flex: 1 }}>
              <Suspense fallback={<PageSkeleton />}>
                <AnimatedRoutes />
              </Suspense>
            </main>
            <Footer />
          </div>
          <ToastContainer />
          <BackToTop />
        </HashRouter>
      </StoreProvider>
    </ErrorBoundary>
  );
}
