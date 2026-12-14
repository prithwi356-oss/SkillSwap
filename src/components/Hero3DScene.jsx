import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const CUBES = [
  { id: 1, label: 'React', sub: '3 cr', x: 16, y: 14, z: 45, size: 86, delay: '0s' },
  { id: 2, label: 'Figma', sub: '3 cr', x: 56, y: 10, z: 75, size: 92, delay: '0.4s' },
  { id: 3, label: 'Python', sub: '3 cr', x: 36, y: 46, z: 95, size: 96, delay: '0.8s' },
  { id: 4, label: 'Guitar', sub: '2 cr', x: 68, y: 54, z: 55, size: 82, delay: '1.2s' },
  { id: 5, label: 'Maths', sub: '3 cr', x: 10, y: 60, z: 35, size: 78, delay: '1.6s' },
];

export function Hero3DScene() {
  const [tilt, setTilt] = useState({ rx: 6, ry: -8 });
  const navigate = useNavigate();

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 18).toFixed(2)),
      ry: Number((nx * 22).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 6, ry: -8 });
  };

  return (
    <div
      className="hero-3d-stage"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label="Interactive 3D SkillSwap cubes"
    >
      <div
        className="hero-3d-rig"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        <div className="hero-3d-center-badge">
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 18 }}>
            SkillSwap
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Click a skill to explore
          </span>
        </div>

        {CUBES.map((cube) => (
          <button
            key={cube.id}
            type="button"
            className="hero-3d-cube"
            onClick={() => navigate(`/explore?q=${encodeURIComponent(cube.label)}`)}
            style={{
              left: `${cube.x}%`,
              top: `${cube.y}%`,
              width: cube.size,
              height: cube.size,
              transform: `translateZ(${cube.z}px)`,
              animationDelay: cube.delay,
            }}
          >
            <span className="hero-3d-cube-label">{cube.label}</span>
            <span className="hero-3d-cube-sub">{cube.sub}</span>
          </button>
        ))}
      </div>

      <style>{`
        .hero-3d-stage {
          position: relative;
          width: 100%;
          height: 380px;
          border-radius: var(--radius-card);
          border: 1px solid var(--border);
          background-color: var(--bg-soft);
          perspective: 1000px;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: border-color 220ms var(--ease-out);
        }
        .hero-3d-stage:hover {
          border-color: var(--primary);
        }
        .hero-3d-rig {
          position: relative;
          width: 100%;
          height: 100%;
          transform-style: preserve-3d;
          transition: transform 220ms var(--ease-out);
        }
        .hero-3d-center-badge {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%) translateZ(10px);
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-card);
          padding: 12px 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          box-shadow: var(--shadow-hover);
          pointer-events: none;
          transition: transform 240ms var(--ease-out), border-color 220ms var(--ease-out);
        }
        .hero-3d-stage:hover .hero-3d-center-badge {
          transform: translate(-50%, -50%) translateZ(36px);
          border-color: var(--primary);
        }
        .hero-3d-cube {
          position: absolute;
          border-radius: var(--radius-card);
          background: var(--surface);
          border: 1px solid var(--primary);
          box-shadow: 0 10px 24px rgba(18, 116, 184, 0.14);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2px;
          cursor: pointer;
          transform-style: preserve-3d;
          transition:
            transform 240ms var(--ease-out),
            background-color 180ms var(--ease-out),
            color 180ms var(--ease-out),
            box-shadow 240ms var(--ease-out);
          animation: cubeFloat 5s ease-in-out infinite;
          user-select: none;
        }
        .hero-3d-cube:hover {
          background: var(--primary);
          color: var(--on-primary);
          box-shadow: 0 18px 34px rgba(18, 116, 184, 0.28);
          transform: translateZ(120px) scale(1.1) rotateX(-6deg) !important;
        }
        .hero-3d-cube-label {
          font-weight: 700;
          font-size: 14px;
        }
        .hero-3d-cube-sub {
          font-size: 12px;
          opacity: 0.78;
        }
        @keyframes cubeFloat {
          0%, 100% { margin-top: 0px; }
          50% { margin-top: -8px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-3d-cube { animation: none; }
          .hero-3d-rig, .hero-3d-center-badge { transition: none; }
        }
      `}</style>
    </div>
  );
}
