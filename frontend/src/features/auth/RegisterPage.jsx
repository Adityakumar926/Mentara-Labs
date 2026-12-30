import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useAuthStore from '@/store/authStore';
import toast from 'react-hot-toast';
import AuthSurferShell from '@/components/auth/AuthSurferShell';
import OnboardingWizard from '@/components/auth/OnboardingWizard';
import { Compass, Award, Sparkles, CheckCircle2, Loader2 } from 'lucide-react';

export default function RegisterPage() {
  const { user, loginWithGoogle, loading } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const queryRedirect = new URLSearchParams(location.search).get('redirect');
  const redirectTarget = queryRedirect || sessionStorage.getItem('mentara_post_auth_redirect') || null;

  const [inWizard, setInWizard] = useState(
    () => Boolean(user && ['student', 'teacher'].includes(user.role) && !user.onboarded)
  );
  const [statusBadge, setStatusBadge] = useState(null);

  useEffect(() => {
    if (queryRedirect) {
      try {
        sessionStorage.setItem('mentara_post_auth_redirect', queryRedirect);
      } catch {
        // ignore
      }
    }
  }, [queryRedirect]);

  // If an un-onboarded user restores session on /register, open the wizard seamlessly
  useEffect(() => {
    if (user && ['student', 'teacher'].includes(user.role) && !user.onboarded) {
      setInWizard(true);
    }
  }, [user]);

  useEffect(() => {
    if (!document.getElementById('google-gsi-client')) {
      const script = document.createElement('script');
      script.id = 'google-gsi-client';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }
  }, []);

  const handleStepChange = useCallback((badge) => {
    if (badge) setStatusBadge(badge);
  }, []);

  const handleAuthSuccess = (authedUser) => {
    const firstName = authedUser?.full_name?.trim()?.split(/\s+/)?.[0] || 'there';

    // New or un-onboarded student/teacher -> stay on this exact split-screen page & launch the 4-step wizard!
    if (['student', 'teacher'].includes(authedUser.role) && !authedUser.onboarded) {
      toast.success(`Account created! Let's personalise your space, ${firstName}!`);
      setInWizard(true);
      return;
    }

    // Already onboarded user (or admin) -> honour redirect target or jump straight to dashboard
    toast.success(`Welcome back, ${firstName}!`);
    const target =
      queryRedirect ||
      sessionStorage.getItem('mentara_post_auth_redirect') ||
      localStorage.getItem('mentara_post_auth_redirect');
    if (target) {
      try {
        sessionStorage.removeItem('mentara_post_auth_redirect');
        localStorage.removeItem('mentara_post_auth_redirect');
      } catch {
        // ignore
      }
      navigate(target, { replace: true });
      return;
    }
    navigate(
      authedUser.role === 'admin'
        ? '/admin'
        : authedUser.role === 'teacher'
        ? '/courses'
        : '/student/dashboard',
      { replace: true }
    );
  };

  const triggerGoogleSignUp = () => {
    if (loading) return;
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) {
      toast.error('Google Client ID is missing');
      return;
    }

    const startOAuthPopup = () => {
      if (window.google?.accounts?.oauth2) {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'openid email profile',
          callback: async (tokenResponse) => {
            if (tokenResponse?.error) {
              return toast.error(tokenResponse.error_description || 'Google sign-up cancelled');
            }
            if (tokenResponse?.access_token) {
              try {
                const authedUser = await loginWithGoogle(
                  { access_token: tokenResponse.access_token },
                  null,
                  'register'
                );
                handleAuthSuccess(authedUser);
              } catch (err) {
                toast.error(err.message || 'Google authentication failed');
              }
            }
          },
        });
        client.requestAccessToken();
      } else {
        toast.error('Google Auth SDK is loading, please try clicking again');
      }
    };

    if (window.google?.accounts?.oauth2) {
      startOAuthPopup();
    } else {
      const existingScript = document.getElementById('google-gsi-client');
      if (existingScript) {
        existingScript.onload = startOAuthPopup;
      } else {
        const script = document.createElement('script');
        script.id = 'google-gsi-client';
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.onload = startOAuthPopup;
        document.body.appendChild(script);
      }
    }
  };

  return (
    <AuthSurferShell statusBadge={statusBadge} maxWidth={inWizard ? 488 : 448}>
      <style>{`
        .reg-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.75rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.09em;
          color: #0284c7;
          margin-bottom: 0.4rem;
        }

        .reg-title {
          font-family: 'Outfit', sans-serif;
          font-size: 2.25rem;
          font-weight: 850;
          letter-spacing: -0.03em;
          color: #0f172a;
          margin: 0 0 0.45rem 0;
          line-height: 1.12;
        }

        .reg-sub {
          font-size: 0.94rem;
          color: #475569;
          margin: 0 0 1.5rem 0;
          line-height: 1.5;
        }

        .reg-preview-card {
          padding: 1.15rem 1.2rem;
          border-radius: 20px;
          background: rgba(255, 255, 255, 0.84);
          backdrop-filter: blur(14px);
          border: 1.5px solid rgba(255, 255, 255, 0.96);
          box-shadow: 0 10px 30px rgba(12, 74, 110, 0.06);
          margin-bottom: 1.35rem;
        }

        .reg-journey-steps {
          display: flex;
          flex-direction: column;
          gap: 0.65rem;
        }

        .reg-journey-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          font-size: 0.84rem;
          font-weight: 600;
          color: #1e293b;
        }

        .reg-journey-dot {
          width: 24px;
          height: 24px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Outfit', sans-serif;
          font-size: 0.75rem;
          font-weight: 800;
          flex-shrink: 0;
        }

        /* ── RGB rotating border lighting effect on Google button ── */
        @property --rgb-angle {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }
        @keyframes rgb-spin {
          to { --rgb-angle: 360deg; }
        }
        .google-btn-wrapper {
          position: relative;
          padding: 2.4px;
          border-radius: 999px;
          background: conic-gradient(
            from var(--rgb-angle),
            #22d3ee, #818cf8, #c084fc, #f43f5e, #fbbf24, #34d399, #22d3ee
          );
          animation: rgb-spin 3s linear infinite;
          display: flex;
          justify-content: center;
          align-items: center;
          width: 100%;
          height: 54px;
          box-sizing: border-box;
          cursor: pointer;
          border: none;
          transition: transform 0.2s ease, opacity 0.2s ease;
        }
        .google-btn-wrapper:hover:not(:disabled) {
          transform: translateY(-2px);
        }
        .google-btn-wrapper:disabled {
          opacity: 0.65;
          cursor: wait;
        }
        .google-btn-wrapper::before {
          content: '';
          position: absolute;
          inset: -4px;
          border-radius: 999px;
          background: conic-gradient(
            from var(--rgb-angle),
            rgba(34,211,238,0.5), rgba(129,140,248,0.5), rgba(192,132,252,0.5),
            rgba(244,63,94,0.45), rgba(251,191,36,0.45), rgba(52,211,153,0.45), rgba(34,211,238,0.5)
          );
          filter: blur(11px);
          z-index: 0;
          animation: rgb-spin 3s linear infinite;
          pointer-events: none;
        }
        .custom-google-btn {
          position: relative;
          z-index: 1;
          width: 100%;
          height: 100%;
          background: #ffffff;
          border-radius: 999px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: #0f172a;
          font-family: 'Outfit', sans-serif;
          font-weight: 700;
          font-size: 1rem;
          pointer-events: none;
          box-sizing: border-box;
        }

        .reg-trust-row {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 0.9rem;
          margin-top: 1rem;
          font-size: 0.76rem;
          font-weight: 600;
          color: #64748b;
        }

        .reg-trust-item {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        .auth-divider {
          height: 1px;
          background: rgba(148, 163, 184, 0.3);
          margin: 1.55rem 0 1.25rem;
        }

        .auth-footer-link {
          text-align: center;
          font-size: 0.89rem;
          color: #64748b;
          margin: 0;
        }

        .auth-footer-link a {
          color: #0284c7;
          font-weight: 700;
          text-decoration: none;
          transition: color 0.15s;
        }

        .auth-footer-link a:hover {
          color: #0369a1;
          text-decoration: underline;
        }
      `}</style>

      <AnimatePresence mode="wait">
        {inWizard ? (
          <motion.div
            key="onboarding-wizard"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          >
            <OnboardingWizard
              onStepChange={handleStepChange}
              redirectTarget={redirectTarget}
            />
          </motion.div>
        ) : (
          <motion.div
            key="register-start"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -32 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
            <div className="reg-eyebrow">
              <Sparkles size={14} />
              <span>Get Started Free</span>
            </div>
            <h1 className="reg-title">Create Account</h1>
            <p className="reg-sub">
              {redirectTarget?.startsWith('/discover-thinking-style')
                ? 'Sign up in one tap to launch the 8-Level "Discover Your Thinking Style" diagnostic.'
                : redirectTarget?.startsWith('/checkpoint-test')
                ? 'Create a free account in one tap to unlock all 33 Checkpoint Revision chapters.'
                : 'Sign up with Google first — then personalise your role, curriculum, and stage in seconds.'}
            </p>

            {redirectTarget?.startsWith('/discover-thinking-style') && (
              <div
                style={{
                  marginBottom: '1.25rem',
                  padding: '0.85rem 1rem',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.08) 0%, rgba(2, 132, 199, 0.08) 100%)',
                  border: '1.5px solid rgba(124, 58, 237, 0.28)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #7c3aed, #0284c7)',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '2px',
                  }}
                >
                  <Compass size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#4c1d95', lineHeight: 1.25 }}>
                    Discover Your Thinking Style
                  </div>
                  <div style={{ fontSize: '0.73rem', fontWeight: 600, color: '#0369a1', marginTop: '2px', lineHeight: 1.35 }}>
                    Conceptualised and crafted by Ms. Sakshi Srivastava (B.Sc. Psychology · B.Ed. · Child Educator)
                  </div>
                </div>
              </div>
            )}

            {redirectTarget?.startsWith('/checkpoint-test') && (
              <div
                style={{
                  marginBottom: '1.25rem',
                  padding: '0.85rem 1rem',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.09) 0%, rgba(14, 165, 233, 0.09) 100%)',
                  border: '1.5px solid rgba(20, 184, 166, 0.32)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #10b981, #0ea5e9)',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '2px',
                  }}
                >
                  <Award size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f766e', lineHeight: 1.25 }}>
                    Checkpoint Revision — Unlock All 33 Chapters Free
                  </div>
                  <div style={{ fontSize: '0.73rem', fontWeight: 600, color: '#0369a1', marginTop: '2px', lineHeight: 1.35 }}>
                    Cambridge Primary · English, Maths &amp; Science (330 Adaptive Clues + Hint Room)
                  </div>
                </div>
              </div>
            )}

            {/* Quick Journey Preview Card */}
            <div className="reg-preview-card">
              <div
                style={{
                  fontSize: '0.71rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: '#64748b',
                  marginBottom: '0.75rem',
                }}
              >
                Quick 30-Second Setup
              </div>
              <div className="reg-journey-steps">
                <div className="reg-journey-item">
                  <span
                    className="reg-journey-dot"
                    style={{ background: 'rgba(14, 165, 233, 0.14)', color: '#0284c7' }}
                  >
                    1
                  </span>
                  <span>Sign up instantly with your Google account</span>
                </div>
                <div className="reg-journey-item">
                  <span
                    className="reg-journey-dot"
                    style={{ background: 'rgba(99, 102, 241, 0.14)', color: '#4f46e5' }}
                  >
                    2
                  </span>
                  <span>Pick Student or Teacher, Curriculum &amp; Stage</span>
                </div>
                <div className="reg-journey-item">
                  <span
                    className="reg-journey-dot"
                    style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#059669' }}
                  >
                    3
                  </span>
                  <span>Enter your personalised dashboard right away</span>
                </div>
              </div>
            </div>

            {/* 1-Click Google Registration Button */}
            <button
              type="button"
              className="google-btn-wrapper"
              disabled={loading}
              onClick={triggerGoogleSignUp}
            >
              <div className="custom-google-btn">
                {loading ? (
                  <>
                    <Loader2 size={20} className="animate-spin" style={{ color: '#0284c7' }} />
                    <span>Creating your account…</span>
                  </>
                ) : (
                  <>
                    <svg width="21" height="21" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span>Continue with Google</span>
                  </>
                )}
              </div>
            </button>

            <div className="reg-trust-row">
              <span className="reg-trust-item">
                <CheckCircle2 size={14} style={{ color: '#10b981' }} />
                Free to join
              </span>
              <span className="reg-trust-item">
                <CheckCircle2 size={14} style={{ color: '#10b981' }} />
                No credit card
              </span>
              <span className="reg-trust-item">
                <CheckCircle2 size={14} style={{ color: '#10b981' }} />
                Instant access
              </span>
            </div>

            <div className="auth-divider" />
            <p className="auth-footer-link">
              Already have an account?{' '}
              <Link to={redirectTarget ? `/login?redirect=${encodeURIComponent(redirectTarget)}` : '/login'}>
                Sign in
              </Link>
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthSurferShell>
  );
}
