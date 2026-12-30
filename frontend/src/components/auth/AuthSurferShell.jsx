import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Star, Sparkles } from 'lucide-react';
import Auth3DSurfer from '@/components/auth/Auth3DSurfer';

/**
 * Shared split-screen auth & onboarding stage:
 * - Left: Sky-blue brand panel with interactive 3D Surfer, animated logo, optional step badge, stats & copyright
 * - Right: Smooth light-blue + warm-cream gradient panel for registration or the 4-step onboarding wizard
 */
export default function AuthSurferShell({
  statusBadge = null,
  maxWidth = 468,
  children,
}) {
  return (
    <>
      <style>{`
        .auth-shell {
          min-height: 100vh;
          width: 100vw;
          display: grid;
          grid-template-columns: 1.06fr 1fr;
          background: #FAF9F6;
          font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
          overflow-x: hidden;
          color: #0f172a;
        }

        /* ---------------- LEFT PANEL (Sky Blue Brand Stage) ---------------- */
        .auth-panel {
          position: sticky;
          top: 0;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 2.25rem 3rem;
          height: 100vh;
          min-height: 540px;
          box-sizing: border-box;
          overflow: hidden;
          background: linear-gradient(135deg, #edf6fd 0%, #cce7f9 32%, #b5ddf7 68%, #9dd4f4 100%);
          border-right: 1px solid rgba(255, 255, 255, 0.55);
        }

        .auth-panel-sunbeam {
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse at 15% 15%, rgba(255, 255, 255, 0.75) 0%, transparent 60%);
          pointer-events: none;
          z-index: 1;
        }

        .auth-panel-mesh {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(circle at 10% 90%, rgba(255, 255, 255, 0.35) 0%, transparent 45%);
          opacity: 0.6;
          pointer-events: none;
          z-index: 1;
        }

        .panel-header {
          position: relative;
          z-index: 10;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .panel-logo {
          display: flex;
          align-items: center;
          gap: 12px;
          text-decoration: none;
        }

        @keyframes logo-gradient-shift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }

        .panel-logo-text {
          font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif;
          font-size: 1.55rem;
          font-weight: 850;
          letter-spacing: -0.02em;
          background: linear-gradient(
            120deg,
            #4f46e5 0%,
            #7c3aed 22%,
            #0284c7 48%,
            #06b6d4 72%,
            #6366f1 100%
          );
          background-size: 250% 250%;
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: logo-gradient-shift 4.5s ease-in-out infinite;
          display: inline-block;
          filter: drop-shadow(0 2px 8px rgba(79, 70, 229, 0.15));
        }

        .panel-tag-pill {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 7px 14px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.72);
          backdrop-filter: blur(10px);
          border: 1.5px solid rgba(255, 255, 255, 0.9);
          font-size: 0.74rem;
          font-weight: 700;
          color: #034b75;
          letter-spacing: 0.02em;
          box-shadow: 0 4px 14px rgba(10, 80, 120, 0.08);
          white-space: nowrap;
        }

        .panel-3d-stage {
          position: relative;
          z-index: 5;
          flex: 1 1 0%;
          min-height: 260px;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0;
        }

        .panel-footer-content {
          position: relative;
          z-index: 10;
          margin-top: auto;
          display: flex;
          flex-direction: column;
          gap: 1.1rem;
          padding-top: 0.5rem;
        }

        .panel-stats-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .ps-card {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .ps-icon {
          width: 44px;
          height: 44px;
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.45);
          backdrop-filter: blur(12px);
          border: 1.5px solid rgba(255, 255, 255, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #034b75;
          box-shadow: 0 4px 12px rgba(4, 47, 74, 0.04);
          flex-shrink: 0;
        }

        .ps-num {
          font-family: 'Outfit', sans-serif;
          font-size: 1.35rem;
          font-weight: 850;
          color: #05263f;
          line-height: 1.1;
          letter-spacing: -0.02em;
        }

        .ps-label {
          font-size: 0.75rem;
          color: #0c3e60;
          font-weight: 600;
          white-space: nowrap;
        }

        .panel-copyright {
          font-size: 0.78rem;
          font-family: 'Inter', sans-serif;
          color: #1a567c;
          letter-spacing: 0.01em;
          font-weight: 500;
        }

        /* ---------------- RIGHT FORM SIDE ---------------- */
        .auth-form-side {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2.5rem 2.25rem;
          background:
            radial-gradient(ellipse 85% 60% at 92% 10%, rgba(154, 215, 250, 0.5) 0%, transparent 65%),
            radial-gradient(ellipse 85% 65% at 10% 92%, rgba(249, 232, 194, 0.62) 0%, transparent 65%),
            linear-gradient(145deg, #dff0fc 0%, #ebf6fe 35%, #fdf8ec 70%, #f8efda 100%);
          overflow-x: hidden;
          overflow-y: auto;
        }

        .auth-form-box {
          position: relative;
          z-index: 10;
          width: 100%;
        }

        .md-hidden {
          display: none;
        }

        @media (max-height: 820px) {
          .auth-panel {
            padding: 1.5rem 2.25rem;
          }
          .auth-form-side {
            padding: 1.75rem 2rem;
          }
          .panel-footer-content {
            gap: 0.75rem;
          }
        }

        @media (max-width: 960px) {
          .auth-shell {
            grid-template-columns: 1fr;
          }
          .auth-panel {
            display: none;
          }
          .auth-form-side {
            min-height: 100vh;
            padding: 2rem 1.25rem 2.75rem;
            align-items: flex-start;
          }
          .auth-form-box {
            margin: auto 0;
          }
          .md-hidden {
            display: flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 1.5rem;
          }
        }
      `}</style>

      <div className="auth-shell">
        {/* LEFT — Sky Blue Brand Panel with Interactive 3D Surfer */}
        <aside className="auth-panel">
          <div className="auth-panel-sunbeam" />
          <div className="auth-panel-mesh" />

          <div className="panel-header">
            <Link to="/" className="panel-logo">
              <img src="/mentara-new.png" alt="Mentara Learning Logo" className="h-10 w-10 object-contain" />
              <span className="panel-logo-text">Mentara Learning</span>
            </Link>

            <AnimatePresence mode="wait">
              {statusBadge && (
                <motion.div
                  key={statusBadge}
                  initial={{ opacity: 0, y: -8, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                  className="panel-tag-pill"
                >
                  <Sparkles size={13} style={{ color: '#0284c7' }} />
                  <span>{statusBadge}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="panel-3d-stage">
            <Auth3DSurfer />
          </div>

          <div className="panel-footer-content">
            <div className="panel-stats-row">
              <div className="ps-card">
                <div className="ps-icon">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="ps-num">100+</div>
                  <div className="ps-label">Active Learners</div>
                </div>
              </div>

              <div className="ps-card">
                <div className="ps-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
                    <circle cx="9" cy="12" r="1" fill="currentColor" />
                    <circle cx="15" cy="12" r="1" fill="currentColor" />
                  </svg>
                </div>
                <div>
                  <div className="ps-num">1K+</div>
                  <div className="ps-label">Questions</div>
                </div>
              </div>

              <div className="ps-card">
                <div className="ps-icon">
                  <Star className="w-5 h-5" />
                </div>
                <div>
                  <div className="ps-num">98%</div>
                  <div className="ps-label">Satisfaction</div>
                </div>
              </div>
            </div>

            <div className="panel-copyright">
              © 2026 Mentara Learning · Cambridge Primary Practice
            </div>
          </div>
        </aside>

        {/* RIGHT — Smooth Light Blue + Warm Cream Gradient Panel */}
        <main className="auth-form-side">
          <div className="auth-form-box" style={{ maxWidth }}>
            {/* Mobile-only brand logo */}
            <div className="md-hidden">
              <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
                <img src="/mentara-new.png" alt="Mentara Learning Logo" className="h-9 w-9 object-contain" />
                <span className="panel-logo-text" style={{ fontSize: '1.35rem' }}>Mentara Learning</span>
              </Link>
            </div>

            {children}
          </div>
        </main>
      </div>
    </>
  );
}
