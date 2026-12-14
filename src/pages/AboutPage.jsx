import React from 'react';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div className="container page-section" style={{ maxWidth: 820 }}>
      <h1>About SkillSwap</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-lg)' }}>
        Built for students who want to learn from peers without turning every favor
        into a cash transaction.
      </p>

      <div style={{ display: 'grid', gap: 'var(--space-5)', marginTop: 'var(--space-6)' }}>
        <section className="card">
          <h2 style={{ fontSize: 'var(--text-xl)' }}>Why time credits are fair</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            On a campus, everyone has something they can teach—debugging React, tuning a
            guitar, cleaning a Pandas dataset, or reviewing an internship SOP. Time
            credits value every student’s hour equally, whether you are teaching maths
            or mobility drills.
          </p>
        </section>

        <section className="card">
          <h2 style={{ fontSize: 'var(--text-xl)' }}>Built for transparency</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            Mentors only receive credits after a session’s start time has passed and they
            mark it completed. Every credit movement is visible in the wallet ledger.
          </p>
        </section>
      </div>

      <div style={{ marginTop: 'var(--space-6)' }}>
        <Link to="/explore" className="btn btn-primary">Browse skills</Link>
      </div>
    </div>
  );
}
