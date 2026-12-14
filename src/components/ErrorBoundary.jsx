import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container" style={{ padding: '64px 16px', maxWidth: 640 }}>
          <h1>Something went wrong</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            SkillSwap hit an unexpected error. You can reload the page or reset the
            demo data below.
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                try {
                  localStorage.removeItem('skillswap_state_v1');
                } catch {
                  // ignore
                }
                window.location.hash = '#/';
                window.location.reload();
              }}
            >
              Reset demo data
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
