import { useState } from 'react';
import { Star, Send, CheckCircle2, MessageSquareHeart } from 'lucide-react';
import { feedbackApi } from '@/api/services';
import useAuthStore from '@/store/authStore';
import useIsLightTheme from '@/hooks/useIsLightTheme';
import toast from 'react-hot-toast';

const RATING_LABELS = {
  1: 'Needs Work',
  2: 'Fair',
  3: 'Good',
  4: 'Great!',
  5: 'Love It!',
};

export default function FeedbackWidget({ variant = 'dashboard' }) {
  const user = useAuthStore((s) => s.user);
  const isLight = useIsLightTheme();
  const isFooter = variant === 'footer';

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [name, setName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const activeStars = hoverRating || rating;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating || rating < 1 || rating > 5) {
      toast.error('Please pick a star rating.');
      return;
    }
    if (!message.trim() || message.trim().length < 3) {
      toast.error('Please write a short feedback message.');
      return;
    }
    if (isFooter && !user && !name.trim()) {
      toast.error('Please enter your name.');
      return;
    }

    try {
      setSubmitting(true);
      await feedbackApi.submit({
        name: user?.full_name || name.trim(),
        email: user?.email || email.trim() || undefined,
        rating,
        message: message.trim(),
        source: isFooter ? 'landing' : 'dashboard',
      });
      setSubmitted(true);
      setMessage('');
      toast.success('Thank you! Your feedback has been sent.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not send feedback right now.');
    } finally {
      setSubmitting(false);
    }
  };

  /* ── VARIANT 1: LANDING PAGE FOOTER (Compact, Light Editorial Style) ── */
  if (isFooter) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_6px_22px_rgba(15,23,42,0.05)]">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <span className="h-7 w-7 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <MessageSquareHeart className="h-3.5 w-3.5" />
            </span>
            <div>
              <div className="font-display text-xs font-bold text-slate-800 leading-tight">
                Share Your Feedback
              </div>
              <div className="text-[10.5px] text-slate-500 leading-tight">
                Rate Mentara &amp; help us improve
              </div>
            </div>
          </div>

          {!submitted && (
            <span className="inline-block w-[84px] text-center whitespace-nowrap text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200/80 text-amber-700 shrink-0">
              {RATING_LABELS[activeStars]}
            </span>
          )}
        </div>

        {submitted ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-3.5 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-emerald-800 text-xs font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Thanks for your {rating}★ feedback!</span>
            </div>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="text-[11px] font-bold text-indigo-600 hover:underline shrink-0 cursor-pointer"
            >
              Send another
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2.5">
            {/* Interactive Star Rating Row */}
            <div className="flex items-center" role="radiogroup" aria-label="Star rating">
              <div
                className="inline-flex items-center"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                    className="px-1 py-0.5 cursor-pointer"
                  >
                    <Star
                      className={`h-4 w-4 pointer-events-none transition-transform duration-150 ${hoverRating === star ? 'scale-110' : 'scale-100'}`}
                      fill={star <= activeStars ? '#F59E0B' : 'none'}
                      stroke={star <= activeStars ? '#F59E0B' : '#CBD5E1'}
                      strokeWidth={2}
                    />
                  </button>
                ))}
              </div>
              <span className="ml-2 text-[11px] font-bold text-slate-500 tabular-nums">
                {activeStars}/5
              </span>
            </div>

            {!user && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Your name *"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none"
                />
                <input
                  type="email"
                  placeholder="Email (optional)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div className="flex items-stretch gap-2">
              <input
                type="text"
                required
                maxLength={1000}
                placeholder="Tell us what you love or what we can improve..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:brightness-105 disabled:opacity-60 transition-all shrink-0 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{submitting ? 'Sending...' : 'Send'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    );
  }

  /* ── VARIANT 2: DASHBOARD FEEDBACK SECTION (Student & Teacher — Dynamic Dark/Light) ── */
  const cardBg = isLight ? '#FFFFFF' : '#0E1424';
  const cardBdr = isLight ? '1.5px solid #E2E8F0' : '1px solid rgba(255, 255, 255, 0.08)';
  const titleColor = isLight ? '#0F172A' : '#F8FAFC';
  const mutedColor = isLight ? '#64748B' : '#94A3B8';
  const inputBg = isLight ? '#F8FAFC' : '#141B2D';
  const inputBdr = isLight ? '1px solid #CBD5E1' : '1px solid rgba(255, 255, 255, 0.1)';

  return (
    <div
      style={{
        background: cardBg,
        border: cardBdr,
        borderRadius: 24,
        padding: '1.35rem 1.55rem',
        boxShadow: isLight ? '0 6px 22px rgba(15, 23, 42, 0.045)' : '0 10px 28px rgba(0, 0, 0, 0.22)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: isLight ? '#EEF2FF' : 'rgba(99, 102, 241, 0.15)',
              border: isLight ? '1px solid #C7D2FE' : '1px solid rgba(129, 140, 248, 0.28)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isLight ? '#4F46E5' : '#A5B4FC',
              flexShrink: 0,
            }}
          >
            <MessageSquareHeart size={19} />
          </div>
          <div>
            <h3 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.05rem', fontWeight: 800, color: titleColor, margin: 0, lineHeight: 1.2 }}>
              Share Your Feedback
            </h3>
            <p style={{ fontSize: '0.78rem', color: mutedColor, margin: '0.15rem 0 0', fontWeight: 500 }}>
              Help us make Mentara Learning even better for you.
            </p>
          </div>
        </div>

        {/* Interactive Star Picker */}
        {!submitted && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.32rem 0.75rem 0.32rem 0.55rem',
              borderRadius: 999,
              background: isLight ? '#FFFBEB' : 'rgba(245, 158, 11, 0.1)',
              border: isLight ? '1px solid #FDE68A' : '1px solid rgba(251, 191, 36, 0.25)',
              flexShrink: 0,
            }}
            role="radiogroup"
            aria-label="Rate your experience"
          >
            <div
              onMouseLeave={() => setHoverRating(0)}
              style={{ display: 'inline-flex', alignItems: 'center' }}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '4px 3.5px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: 1,
                  }}
                >
                  <Star
                    size={18}
                    fill={star <= activeStars ? '#F59E0B' : 'none'}
                    stroke={star <= activeStars ? '#F59E0B' : (isLight ? '#CBD5E1' : '#475569')}
                    strokeWidth={2}
                    style={{
                      pointerEvents: 'none',
                      transform: hoverRating === star ? 'scale(1.16)' : 'scale(1)',
                      transition: 'transform 0.12s ease-out',
                    }}
                  />
                </button>
              ))}
            </div>
            <span
              style={{
                width: 78,
                textAlign: 'left',
                whiteSpace: 'nowrap',
                fontSize: '0.75rem',
                fontWeight: 800,
                color: isLight ? '#B45309' : '#FBBF24',
                userSelect: 'none',
              }}
            >
              {RATING_LABELS[activeStars]}
            </span>
          </div>
        )}
      </div>

      {submitted ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            padding: '0.9rem 1.1rem',
            borderRadius: 14,
            background: isLight ? '#ECFDF5' : 'rgba(16, 185, 129, 0.12)',
            border: isLight ? '1px solid #A7F3D0' : '1px solid rgba(16, 185, 129, 0.28)',
            color: isLight ? '#047857' : '#34D399',
            fontSize: '0.84rem',
            fontWeight: 700,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle2 size={18} />
            <span>Thank you{user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}! Your {rating}★ feedback has been delivered to our team.</span>
          </div>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            style={{
              background: 'none',
              border: 'none',
              color: isLight ? '#4F46E5' : '#A5B4FC',
              fontSize: '0.8rem',
              fontWeight: 800,
              cursor: 'pointer',
              textDecoration: 'underline',
              padding: 0,
            }}
          >
            Write another
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <textarea
            rows={2}
            required
            maxLength={2000}
            placeholder="Share a suggestion, report an issue, or tell us what you enjoy most..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            style={{
              width: '100%',
              background: inputBg,
              border: inputBdr,
              borderRadius: 14,
              padding: '0.75rem 0.95rem',
              color: titleColor,
              fontSize: '0.85rem',
              fontWeight: 500,
              outline: 'none',
              resize: 'vertical',
              fontFamily: 'inherit',
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.65rem' }}>
            <span style={{ fontSize: '0.74rem', color: mutedColor, fontWeight: 600 }}>
              Submitting as <strong style={{ color: titleColor }}>{user?.full_name || 'User'}</strong>
              {user?.email ? ` (${user.email})` : ''}
            </span>

            <button
              type="submit"
              disabled={submitting}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.58rem 1.2rem',
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(135deg, #4F46E5 0%, #0EA5E9 100%)',
                color: '#FFFFFF',
                fontSize: '0.82rem',
                fontWeight: 800,
                cursor: submitting ? 'wait' : 'pointer',
                boxShadow: '0 6px 16px rgba(79, 70, 229, 0.24)',
                opacity: submitting ? 0.7 : 1,
              }}
            >
              <Send size={14} />
              <span>{submitting ? 'Sending...' : 'Send Feedback'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
