import { useNavigate } from 'react-router-dom';
import {
  Sparkles, Check, ArrowRight, ShieldCheck, Crown,
  PenTool, GraduationCap, Layers, Zap,
  Users, Wand2, BarChart3, Lock, CheckCircle2
} from 'lucide-react';
import { motion } from 'framer-motion';
import { PageWrapper } from '@/components/ui';
import { studentApi } from '@/api/services';
import { useApi } from '@/hooks/useApi';
import useAuthStore from '@/store/authStore';
import useRazorpay from '@/hooks/useRazorpay';
import useIsLightTheme from '@/hooks/useIsLightTheme';
import toast from 'react-hot-toast';

const CSS = `
  .pr-root {
    --pr-bg-card: rgba(13, 19, 36, 0.88);
    --pr-bg-right: linear-gradient(160deg, rgba(22, 29, 54, 0.92) 0%, rgba(11, 16, 30, 0.96) 100%);
    --pr-border: rgba(255, 255, 255, 0.08);
    --pr-divider: rgba(255, 255, 255, 0.07);
    --pr-heading: #F8FAFC;
    --pr-text: #CBD5E1;
    --pr-muted: #94A3B8;
    --pr-gold: #FBBF24;
    --pr-gold-soft: rgba(245, 158, 11, 0.12);
    --pr-gold-bdr: rgba(251, 191, 36, 0.3);
    --pr-item-bg: rgba(255, 255, 255, 0.025);
    --pr-item-hover: rgba(255, 255, 255, 0.05);
    --pr-shadow: 0 28px 70px rgba(0, 0, 0, 0.55);

    font-family: 'Inter', sans-serif;
    color: var(--pr-heading);
    display: flex;
    flex-direction: column;
    align-items: center;
    position: relative;
    padding: 1.15rem 1.25rem 1.75rem;
    background:
      radial-gradient(620px 320px at 18% 0%, rgba(245, 158, 11, 0.08), transparent 70%),
      radial-gradient(560px 320px at 85% 95%, rgba(99, 102, 241, 0.1), transparent 70%);
  }

  html.light .pr-root {
    --pr-bg-card: #FFFFFF;
    --pr-bg-right: linear-gradient(160deg, #FAFBFF 0%, #EEF2FF 58%, #FFFBEB 100%);
    --pr-border: #E2E8F0;
    --pr-divider: #E2E8F0;
    --pr-heading: #0F172A;
    --pr-text: #334155;
    --pr-muted: #64748B;
    --pr-gold: #B45309;
    --pr-gold-soft: #FFFBEB;
    --pr-gold-bdr: #FDE68A;
    --pr-item-bg: #F8FAFC;
    --pr-item-hover: #F1F5F9;
    --pr-shadow: 0 14px 36px rgba(15, 23, 42, 0.07);
    background:
      radial-gradient(620px 320px at 18% 0%, rgba(245, 158, 11, 0.07), transparent 70%),
      radial-gradient(560px 320px at 85% 95%, rgba(99, 102, 241, 0.07), transparent 70%);
  }

  .pr-root *, .pr-root *::before, .pr-root *::after {
    box-sizing: border-box;
  }

  /* Hero Header — Compact & Crisp */
  .pr-hero {
    position: relative;
    z-index: 1;
    text-align: center;
    max-width: 640px;
    margin-bottom: 1.15rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.45rem;
  }

  .pr-vip-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.28rem 0.85rem;
    border-radius: 999px;
    background: var(--pr-gold-soft);
    border: 1px solid var(--pr-gold-bdr);
    color: var(--pr-gold);
    font-size: 0.68rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .pr-title {
    font-family: 'Outfit', sans-serif;
    font-size: clamp(1.65rem, 3.2vw, 2.25rem);
    font-weight: 900;
    letter-spacing: -0.03em;
    line-height: 1.12;
    margin: 0;
    background: linear-gradient(125deg, #FFFFFF 0%, #FDE68A 48%, #A5B4FC 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  html.light .pr-title {
    background: linear-gradient(125deg, #1E1B4B 0%, #4F46E5 55%, #B45309 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .pr-sub {
    font-size: 0.86rem;
    color: var(--pr-muted);
    line-height: 1.5;
    margin: 0;
    max-width: 520px;
    font-weight: 500;
  }

  /* Iridescent Luxury Frame (GPU-light, no backdrop-filter) */
  .pr-shell-wrap {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 920px;
    padding: 1.5px;
    border-radius: 26px;
    background: linear-gradient(135deg, rgba(251, 191, 36, 0.5) 0%, rgba(99, 102, 241, 0.45) 48%, rgba(56, 189, 248, 0.35) 100%);
    box-shadow: var(--pr-shadow);
  }
  html.light .pr-shell-wrap {
    background: linear-gradient(135deg, rgba(245, 158, 11, 0.45) 0%, rgba(99, 102, 241, 0.38) 52%, rgba(14, 165, 233, 0.3) 100%);
  }

  .pr-card {
    background: #0D1324;
    border-radius: 24.5px;
    overflow: hidden;
    display: grid;
    grid-template-columns: 1fr;
  }
  html.light .pr-card {
    background: #FFFFFF;
  }
  @media (min-width: 820px) {
    .pr-card {
      grid-template-columns: 1.24fr 0.86fr;
    }
  }

  /* Left: Benefits Showcase */
  .pr-left {
    padding: 1.5rem 1.7rem;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 1rem;
    border-bottom: 1px solid var(--pr-divider);
  }
  @media (min-width: 820px) {
    .pr-left {
      border-bottom: none;
      border-right: 1px solid var(--pr-divider);
    }
  }

  .pr-section-kicker {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .pr-left-heading {
    font-family: 'Outfit', sans-serif;
    font-size: 1.18rem;
    font-weight: 800;
    color: var(--pr-heading);
    letter-spacing: -0.02em;
    margin: 0;
  }

  .pr-included-tag {
    font-size: 0.68rem;
    font-weight: 700;
    color: var(--pr-gold);
    background: var(--pr-gold-soft);
    border: 1px solid var(--pr-gold-bdr);
    padding: 0.18rem 0.6rem;
    border-radius: 999px;
  }

  .pr-feature-list {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
  }

  .pr-feature-row {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    padding: 0.62rem 0.8rem;
    border-radius: 14px;
    background: var(--pr-item-bg);
    border: 1px solid var(--pr-border);
    transition: transform 0.15s ease, background 0.15s ease;
  }
  .pr-feature-row:hover {
    background: var(--pr-item-hover);
    transform: translateX(2px);
  }

  .pr-feature-icon {
    width: 34px;
    height: 34px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .pr-feature-copy {
    flex: 1;
    min-width: 0;
  }

  .pr-feature-title {
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--pr-heading);
    line-height: 1.25;
  }

  .pr-feature-desc {
    font-size: 0.73rem;
    color: var(--pr-muted);
    margin-top: 0.12rem;
    line-height: 1.38;
    font-weight: 500;
  }

  .pr-feature-check {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: rgba(16, 185, 129, 0.14);
    color: #10B981;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  /* Right: Checkout Vault */
  .pr-right {
    padding: 1.55rem 1.6rem;
    background: var(--pr-bg-right);
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    gap: 1rem;
    position: relative;
  }

  .pr-crown-orb {
    width: 46px;
    height: 46px;
    border-radius: 14px;
    background: linear-gradient(135deg, rgba(245, 158, 11, 0.22) 0%, rgba(251, 191, 36, 0.08) 100%);
    border: 1px solid var(--pr-gold-bdr);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 8px 20px rgba(245, 158, 11, 0.18);
    margin: 0 auto 0.55rem;
  }
  html.light .pr-crown-orb {
    background: linear-gradient(135deg, #FEF3C7 0%, #FFFBEB 100%);
    box-shadow: 0 6px 16px rgba(245, 158, 11, 0.14);
  }

  .pr-plan-label {
    font-size: 0.66rem;
    font-weight: 800;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--pr-gold);
    margin-bottom: 0.2rem;
  }

  .pr-plan-name {
    font-family: 'Outfit', sans-serif;
    font-size: 1.12rem;
    font-weight: 800;
    color: var(--pr-heading);
    margin: 0;
  }

  .pr-price-block {
    width: 100%;
    padding: 1rem 1.1rem;
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid var(--pr-border);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
  }
  html.light .pr-price-block {
    background: rgba(255, 255, 255, 0.9);
    border-color: #E0E7FF;
    box-shadow: 0 3px 12px rgba(79, 70, 229, 0.05);
  }

  .pr-old-row {
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }

  .pr-old-price {
    font-size: 0.92rem;
    font-weight: 600;
    color: var(--pr-muted);
    text-decoration: line-through;
  }

  .pr-discount-pill {
    font-size: 0.65rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    padding: 0.16rem 0.5rem;
    border-radius: 999px;
    background: rgba(244, 63, 94, 0.14);
    border: 1px solid rgba(244, 63, 94, 0.3);
    color: #FB7185;
  }
  html.light .pr-discount-pill {
    background: #FFF1F2;
    border-color: #FECDD3;
    color: #E11D48;
  }

  .pr-price-main {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 0.25rem;
    line-height: 1;
  }

  .pr-price-num {
    font-family: 'Outfit', sans-serif;
    font-size: 2.85rem;
    font-weight: 900;
    letter-spacing: -0.04em;
    background: linear-gradient(135deg, #FFFFFF 0%, #FDE68A 65%, #F59E0B 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  html.light .pr-price-num {
    background: linear-gradient(135deg, #1E1B4B 0%, #4F46E5 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .pr-price-period {
    font-size: 0.85rem;
    font-weight: 700;
    color: var(--pr-muted);
  }

  .pr-savings-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.72rem;
    font-weight: 700;
    color: #34D399;
    background: rgba(16, 185, 129, 0.12);
    border: 1px solid rgba(16, 185, 129, 0.28);
    padding: 0.22rem 0.65rem;
    border-radius: 999px;
  }
  html.light .pr-savings-pill {
    background: #ECFDF5;
    border-color: #A7F3D0;
    color: #047857;
  }

  .pr-monthly-note {
    font-size: 0.71rem;
    color: var(--pr-muted);
    font-weight: 600;
  }

  /* Shimmer CTA Button */
  .pr-cta-btn {
    position: relative;
    width: 100%;
    padding: 0.82rem 1.25rem;
    border-radius: 14px;
    border: none;
    background: linear-gradient(135deg, #F59E0B 0%, #D97706 45%, #7C3AED 100%);
    background-size: 180% 180%;
    color: #FFFFFF;
    font-family: 'Outfit', sans-serif;
    font-size: 0.94rem;
    font-weight: 800;
    letter-spacing: 0.01em;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    box-shadow: 0 8px 22px rgba(245, 158, 11, 0.24), 0 4px 14px rgba(124, 58, 237, 0.22);
    transition: transform 0.18s ease, box-shadow 0.18s ease, background-position 0.35s ease;
    overflow: hidden;
  }
  .pr-cta-btn::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(105deg, transparent 30%, rgba(255, 255, 255, 0.26) 50%, transparent 70%);
    transform: translateX(-120%);
    transition: transform 0.55s ease;
  }
  .pr-cta-btn:hover:not(:disabled) {
    transform: translateY(-1px);
    background-position: 100% 50%;
    box-shadow: 0 12px 28px rgba(124, 58, 237, 0.32), 0 6px 16px rgba(245, 158, 11, 0.24);
  }
  .pr-cta-btn:hover:not(:disabled)::after {
    transform: translateX(120%);
  }
  .pr-cta-btn:disabled {
    opacity: 0.65;
    cursor: not-allowed;
    transform: none;
  }

  .pr-active-box {
    width: 100%;
    padding: 0.85rem 1rem;
    border-radius: 14px;
    background: rgba(16, 185, 129, 0.12);
    border: 1px solid rgba(16, 185, 129, 0.32);
    color: #34D399;
    font-size: 0.84rem;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
  }
  html.light .pr-active-box {
    background: #ECFDF5;
    border-color: #A7F3D0;
    color: #047857;
  }

  .pr-back-dash-btn {
    margin-top: 0.55rem;
    width: 100%;
    padding: 0.65rem 0.95rem;
    border-radius: 11px;
    background: var(--pr-item-bg);
    border: 1px solid var(--pr-border);
    color: var(--pr-heading);
    font-size: 0.8rem;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.15s ease;
  }
  .pr-back-dash-btn:hover {
    background: var(--pr-item-hover);
  }

  .pr-trust-list {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.55rem 0.9rem;
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--pr-muted);
  }
  .pr-trust-item {
    display: inline-flex;
    align-items: center;
    gap: 0.28rem;
  }

  /* Bottom Highlight Strip — Compact */
  .pr-highlights {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 920px;
    margin-top: 0.95rem;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.75rem;
  }
  @media (max-width: 720px) {
    .pr-highlights {
      grid-template-columns: 1fr;
    }
    .pr-left, .pr-right {
      padding: 1.35rem 1.2rem;
    }
  }

  .pr-highlight-card {
    background: #0D1324;
    border: 1px solid var(--pr-border);
    border-radius: 15px;
    padding: 0.78rem 0.95rem;
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  html.light .pr-highlight-card {
    background: #FFFFFF;
    box-shadow: 0 3px 12px rgba(15, 23, 42, 0.04);
  }
  .pr-hl-val {
    font-family: 'Outfit', sans-serif;
    font-size: 0.92rem;
    font-weight: 800;
    color: var(--pr-heading);
    line-height: 1.15;
  }
  .pr-hl-label {
    font-size: 0.71rem;
    color: var(--pr-muted);
    font-weight: 500;
    margin-top: 0.1rem;
  }

  @keyframes pr-shimmer {
    0% { opacity: 0.45; }
    50% { opacity: 0.85; }
    100% { opacity: 0.45; }
  }
`;

export default function PremiumPage() {
  const navigate = useNavigate();
  const isLight = useIsLightTheme();
  const { user } = useAuthStore();
  const { startPayment, loading: upgrading } = useRazorpay();
  const { data: settings, loading } = useApi(studentApi.getSettings);

  const isStudent = user?.role === 'student';
  const price = isStudent ? (settings?.student_premium_price || '39') : (settings?.premium_price || '65');
  const currency = settings?.premium_currency || '$';
  const billingPeriod = settings?.premium_billing_period || '/ year';
  const discountPct = parseFloat(isStudent ? (settings?.student_premium_discount || '40') : (settings?.premium_discount || '40')) || 0;

  const originalVal = parseFloat(price) || 0;
  const hasDiscount = discountPct > 0 && discountPct <= 100;
  const discountedVal = hasDiscount ? Math.round(originalVal * (1 - discountPct / 100)) : originalVal;
  const savingsVal = originalVal - discountedVal;
  const monthlyApprox = discountedVal > 0 ? (discountedVal / 12).toFixed(2) : null;

  const handleUpgrade = async () => {
    const selectedPlan = isStudent ? 'student' : 'teacher';
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone?.toLowerCase() || '';
    const isIndianUser = tz.includes('kolkata') || tz.includes('calcutta') || tz.includes('delhi') || tz.includes('india') || tz.includes('ist');
    const checkoutCurrency = isIndianUser ? 'INR' : (settings?.premium_currency === '$' ? 'USD' : 'INR');

    await startPayment({
      plan: selectedPlan,
      user,
      currency: checkoutCurrency,
      onSuccess: (updatedUser) => {
        if (updatedUser) {
          localStorage.setItem('user', JSON.stringify(updatedUser));
          useAuthStore.setState({ user: updatedUser });
        }
        toast.success('Congratulations! Mentara Learning Premium is now active.');
      },
    });
  };

  const isPremium = user?.is_premium;

  const studentBenefits = [
    {
      icon: Layers,
      title: 'Interactive 3D Simulations & Labs',
      desc: 'Explore living science, maths, and visual 3D models directly inside your lessons.',
      bg: isLight ? '#E0F2FE' : 'rgba(14, 165, 233, 0.14)',
      color: isLight ? '#0284C7' : '#38BDF8',
    },
    {
      icon: PenTool,
      title: 'Interactive Drawing Worksheets',
      desc: 'Sketch, solve, and submit colorful practice sheets right inside your workspace.',
      bg: isLight ? '#FFFBEB' : 'rgba(245, 158, 11, 0.14)',
      color: isLight ? '#D97706' : '#FBBF24',
    },
    {
      icon: GraduationCap,
      title: 'Full Checkpoint Mock Quests',
      desc: 'Authentic Cambridge Primary practice exams with teacher-reviewed feedback.',
      bg: isLight ? '#ECFDF5' : 'rgba(16, 185, 129, 0.14)',
      color: isLight ? '#059669' : '#34D399',
    },
    {
      icon: Sparkles,
      title: 'GOGO AI Study Companion',
      desc: 'Instant step-by-step hints and friendly voice guidance whenever you need help.',
      bg: isLight ? '#FDF2F8' : 'rgba(236, 72, 153, 0.14)',
      color: isLight ? '#DB2777' : '#F472B6',
    },
  ];

  const teacherBenefits = [
    {
      icon: Layers,
      title: 'Complete Cambridge Primary Library',
      desc: 'Unlock every stage, 3D lab, worksheet, story book, and mock exam across the curriculum.',
      bg: isLight ? '#E0F2FE' : 'rgba(14, 165, 233, 0.14)',
      color: isLight ? '#0284C7' : '#38BDF8',
    },
    {
      icon: PenTool,
      title: 'Full-Screen Explanation Board',
      desc: 'Teach live with geometry tools, laser pointer, dark/light grids, and instant PNG export.',
      bg: isLight ? '#FFFBEB' : 'rgba(245, 158, 11, 0.14)',
      color: isLight ? '#D97706' : '#FBBF24',
    },
    {
      icon: Users,
      title: 'Virtual Classrooms & Batch Control',
      desc: 'Create student batches, assign targeted exams, and manage higher seat quotas effortlessly.',
      bg: isLight ? '#ECFDF5' : 'rgba(16, 185, 129, 0.14)',
      color: isLight ? '#059669' : '#34D399',
    },
    {
      icon: Wand2,
      title: 'AI Assessment Studio',
      desc: 'Generate authentic Cambridge checkpoint questions with diagrams & mark schemes in seconds.',
      bg: isLight ? '#EEF2FF' : 'rgba(99, 102, 241, 0.16)',
      color: isLight ? '#4F46E5' : '#A5B4FC',
    },
    {
      icon: BarChart3,
      title: 'Real-Time Progress & Analytics',
      desc: 'Track student streaks, exam submissions, and performance insights from one hub.',
      bg: isLight ? '#FDF2F8' : 'rgba(236, 72, 153, 0.14)',
      color: isLight ? '#DB2777' : '#F472B6',
    },
  ];

  const benefits = isStudent ? studentBenefits : teacherBenefits;

  return (
    <PageWrapper title="Mentara Premium">
      <style>{CSS}</style>
      <div className="pr-root">
        {/* Editorial Hero Header */}
        <motion.div
          className="pr-hero"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <div className="pr-vip-pill">
            <Crown size={13} strokeWidth={2.2} />
            <span>Mentara {isStudent ? 'Student' : 'Teacher'} VIP · All-Access</span>
          </div>

          <h1 className="pr-title">
            {isStudent ? 'Elevate Your Learning Journey' : 'Elevate Your Teaching Studio'}
          </h1>

          <p className="pr-sub">
            {isStudent
              ? 'Unlock interactive 3D simulations, drawable worksheets, checkpoint mock exams, and full AI guidance across Cambridge Primary.'
              : 'Equip every class with 3D curriculum labs, full-screen teaching boards, virtual classrooms, and AI assessment creation.'}
          </p>
        </motion.div>

        {/* Main Luxury Card */}
        <motion.div
          className="pr-shell-wrap"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.06 }}
        >
          <div className="pr-card">
            {/* LEFT: Curated Feature Showcase */}
            <div className="pr-left">
              <div className="pr-section-kicker">
                <h2 className="pr-left-heading">Everything Included</h2>
                <span className="pr-included-tag">Full Curriculum Access</span>
              </div>

              <div className="pr-feature-list">
                {benefits.map(({ icon: Icon, title, desc, bg, color }) => (
                  <div key={title} className="pr-feature-row">
                    <div className="pr-feature-icon" style={{ background: bg, color }}>
                      <Icon size={18} strokeWidth={2} />
                    </div>
                    <div className="pr-feature-copy">
                      <div className="pr-feature-title">{title}</div>
                      <div className="pr-feature-desc">{desc}</div>
                    </div>
                    <div className="pr-feature-check" aria-hidden="true">
                      <Check size={13} strokeWidth={2.8} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT: Luxury Pricing & Checkout Vault */}
            <div className="pr-right">
              <div>
                <div className="pr-crown-orb">
                  <Crown size={22} color="#F59E0B" strokeWidth={2.1} />
                </div>
                <div className="pr-plan-label">Best Value · Annual Pass</div>
                <h3 className="pr-plan-name">
                  Mentara {isStudent ? 'Student' : 'Teacher'} Pro
                </h3>
              </div>

              {/* Price Showcase Card */}
              <div className="pr-price-block">
                {loading ? (
                  <div
                    style={{
                      height: 72,
                      width: 180,
                      borderRadius: 14,
                      background: isLight ? '#E2E8F0' : 'rgba(255,255,255,0.06)',
                      animation: 'pr-shimmer 1.4s ease-in-out infinite',
                    }}
                  />
                ) : (
                  <>
                    {hasDiscount && (
                      <div className="pr-old-row">
                        <span className="pr-old-price">{currency}{price}</span>
                        <span className="pr-discount-pill">Save {discountPct}%</span>
                      </div>
                    )}

                    <div className="pr-price-main">
                      <span className="pr-price-num">
                        {currency}{hasDiscount ? discountedVal : price}
                      </span>
                      <span className="pr-price-period">{billingPeriod}</span>
                    </div>

                    {hasDiscount && savingsVal > 0 && (
                      <div className="pr-savings-pill">
                        <Sparkles size={12} />
                        <span>You save {currency}{savingsVal} today</span>
                      </div>
                    )}

                    {monthlyApprox && billingPeriod.toLowerCase().includes('year') && (
                      <div className="pr-monthly-note">
                        Just {currency}{monthlyApprox} / month · billed annually
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Action CTA */}
              <div style={{ width: '100%' }}>
                {isPremium ? (
                  <>
                    <div className="pr-active-box">
                      <CheckCircle2 size={18} />
                      <span>Your Premium Membership is Active</span>
                    </div>
                    <button
                      type="button"
                      className="pr-back-dash-btn"
                      onClick={() => navigate(isStudent ? '/student/dashboard' : '/courses')}
                    >
                      Continue to Workspace →
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="pr-cta-btn"
                    onClick={handleUpgrade}
                    disabled={upgrading || loading}
                  >
                    {upgrading ? (
                      <span>Activating Premium...</span>
                    ) : (
                      <>
                        <Crown size={17} strokeWidth={2.2} />
                        <span>Unlock Premium Access</span>
                        <ArrowRight size={16} strokeWidth={2.4} />
                      </>
                    )}
                  </button>
                )}

                <div className="pr-trust-list" style={{ marginTop: '1rem' }}>
                  <span className="pr-trust-item">
                    <Zap size={12} color="#F59E0B" /> Instant unlock
                  </span>
                  <span className="pr-trust-item">
                    <ShieldCheck size={12} color="#10B981" /> Secure checkout
                  </span>
                  <span className="pr-trust-item">
                    <Lock size={12} color={isLight ? '#4F46E5' : '#A5B4FC'} /> All updates included
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Bottom Credibility Highlight Strip */}
        <motion.div
          className="pr-highlights"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.14 }}
        >
          <div className="pr-highlight-card">
            <div className="pr-feature-icon" style={{ background: isLight ? '#EEF2FF' : 'rgba(99, 102, 241, 0.15)', color: isLight ? '#4F46E5' : '#A5B4FC' }}>
              <GraduationCap size={18} />
            </div>
            <div>
              <div className="pr-hl-val">Cambridge Aligned</div>
              <div className="pr-hl-label">Structured across Primary Stages 1–5</div>
            </div>
          </div>

          <div className="pr-highlight-card">
            <div className="pr-feature-icon" style={{ background: isLight ? '#FFFBEB' : 'rgba(245, 158, 11, 0.15)', color: isLight ? '#D97706' : '#FBBF24' }}>
              <Zap size={18} />
            </div>
            <div>
              <div className="pr-hl-val">Instant Activation</div>
              <div className="pr-hl-label">Immediate access right after upgrade</div>
            </div>
          </div>

          <div className="pr-highlight-card">
            <div className="pr-feature-icon" style={{ background: isLight ? '#ECFDF5' : 'rgba(16, 185, 129, 0.15)', color: isLight ? '#059669' : '#34D399' }}>
              <ShieldCheck size={18} />
            </div>
            <div>
              <div className="pr-hl-val">100% Safe &amp; Ad-Free</div>
              <div className="pr-hl-label">Built for focused, distraction-free study</div>
            </div>
          </div>
        </motion.div>
      </div>
    </PageWrapper>
  );
}
