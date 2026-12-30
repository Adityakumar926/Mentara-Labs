import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import useAuthStore from '@/store/authStore';
import { studentApi } from '@/api/services';
import {
  BookOpen,
  GraduationCap,
  Layers,
  Phone,
  Check,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  ChevronRight,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

const STEPS = [
  { id: 1, key: 'role',       short: 'Role',       badge: 'Step 1 of 4 · Choose Role' },
  { id: 2, key: 'curriculum', short: 'Curriculum', badge: 'Step 2 of 4 · Curriculum' },
  { id: 3, key: 'stage',      short: 'Stage',      badge: 'Step 3 of 4 · Pick Stage' },
  { id: 4, key: 'phone',      short: 'Phone',      badge: 'Step 4 of 4 · Almost Ready!' },
];

const COUNTRY_CODES = [
  { code: '+91',  flag: '🇮🇳', label: 'IN +91' },
  { code: '+44',  flag: '🇬🇧', label: 'UK +44' },
  { code: '+1',   flag: '🇺🇸', label: 'US +1' },
  { code: '+971', flag: '🇦🇪', label: 'AE +971' },
  { code: '+65',  flag: '🇸🇬', label: 'SG +65' },
  { code: '+61',  flag: '🇦🇺', label: 'AU +61' },
  { code: '+60',  flag: '🇲🇾', label: 'MY +60' },
  { code: '+49',  flag: '🇩🇪', label: 'DE +49' },
  { code: '+33',  flag: '🇫🇷', label: 'FR +33' },
  { code: '+81',  flag: '🇯🇵', label: 'JP +81' },
];

const STAGE_PALETTES = [
  { bg: 'rgba(14, 165, 233, 0.12)',  border: '#0284c7', text: '#0369a1', activeBg: 'rgba(224, 242, 254, 0.92)', ring: 'rgba(2, 132, 199, 0.18)' },
  { bg: 'rgba(16, 185, 129, 0.12)',  border: '#059669', text: '#047857', activeBg: 'rgba(209, 250, 229, 0.90)', ring: 'rgba(16, 185, 129, 0.18)' },
  { bg: 'rgba(139, 92, 246, 0.12)',  border: '#7c3aed', text: '#6d28d9', activeBg: 'rgba(237, 233, 254, 0.92)', ring: 'rgba(124, 58, 237, 0.18)' },
  { bg: 'rgba(245, 158, 11, 0.13)',  border: '#d97706', text: '#b45309', activeBg: 'rgba(254, 243, 199, 0.92)', ring: 'rgba(217, 119, 6, 0.18)' },
  { bg: 'rgba(244, 63, 94, 0.11)',   border: '#e11d48', text: '#be123c', activeBg: 'rgba(255, 228, 230, 0.92)', ring: 'rgba(225, 29, 72, 0.18)' },
  { bg: 'rgba(99, 102, 241, 0.12)',  border: '#4f46e5', text: '#4338ca', activeBg: 'rgba(224, 231, 255, 0.92)', ring: 'rgba(79, 70, 229, 0.18)' },
];

const slideVariants = {
  enter: (dir) => ({
    x: dir > 0 ? 34 : -34,
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: { type: 'spring', stiffness: 340, damping: 30, mass: 0.85 },
  },
  exit: (dir) => ({
    x: dir > 0 ? -34 : 34,
    opacity: 0,
    scale: 0.985,
    transition: { duration: 0.18, ease: 'easeIn' },
  }),
};

export default function OnboardingWizard({ onStepChange, redirectTarget = null }) {
  const { user, onboard } = useAuthStore();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);

  const [selectedRole, setSelectedRole] = useState(null);
  const [selectedCurriculum, setSelectedCurriculum] = useState(null);
  const [selectedClass, setSelectedClass] = useState(null);
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');

  const [curriculums, setCurriculums] = useState([]);
  const [loadingCurriculums, setLoadingCurriculums] = useState(true);
  const [classes, setClasses] = useState([]);
  const [loadingClasses, setLoadingClasses] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [launched, setLaunched] = useState(false);

  const autoAdvanceRef = useRef(null);
  const classesCacheRef = useRef(new Map());

  const firstName = user?.full_name?.trim()?.split(/\s+/)?.[0] || 'there';

  // Notify parent shell of current step badge
  useEffect(() => {
    const meta = STEPS.find((s) => s.id === step);
    onStepChange?.(launched ? 'Welcome aboard!' : meta?.badge || null);
  }, [step, launched, onStepChange]);

  // Clear pending auto-advance timer on unmount
  useEffect(() => {
    return () => {
      if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
    };
  }, []);

  // Pre-load available curricula immediately so Step 2 feels instantaneous
  useEffect(() => {
    let active = true;
    setLoadingCurriculums(true);
    studentApi
      .getAllCurriculums()
      .then(({ data }) => {
        if (!active) return;
        setCurriculums(data.data || []);
        setLoadingCurriculums(false);
      })
      .catch(() => {
        if (!active) return;
        toast.error('Failed to load available curriculums');
        setLoadingCurriculums(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load stages when a curriculum is selected (with in-memory cache for snappy Back/Next)
  const loadStagesForCurriculum = (curr) => {
    if (!curr) {
      setClasses([]);
      return;
    }
    if (classesCacheRef.current.has(curr.id)) {
      setClasses(classesCacheRef.current.get(curr.id));
      setLoadingClasses(false);
      return;
    }
    setLoadingClasses(true);
    studentApi
      .getCurriculumClasses(curr.id)
      .then(({ data }) => {
        const raw = data.data || [];
        const academicStages = raw.filter(
          (cls) => !cls.name?.toLowerCase().includes('teacher')
        );
        const list = academicStages.length > 0 ? academicStages : raw;
        classesCacheRef.current.set(curr.id, list);
        setClasses(list);
        setLoadingClasses(false);
      })
      .catch(() => {
        toast.error('Failed to load stages');
        setLoadingClasses(false);
      });
  };

  const goToStep = (targetStep) => {
    if (autoAdvanceRef.current) {
      clearTimeout(autoAdvanceRef.current);
      autoAdvanceRef.current = null;
    }
    setDirection(targetStep >= step ? 1 : -1);
    setStep(targetStep);
  };

  const scheduleAdvance = (nextStep) => {
    if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
    autoAdvanceRef.current = setTimeout(() => {
      setDirection(1);
      setStep(nextStep);
    }, 260);
  };

  const handleSelectRole = (role) => {
    setSelectedRole(role);
    scheduleAdvance(2);
  };

  const handleSelectCurriculum = (curr) => {
    const changed = selectedCurriculum?.id !== curr.id;
    setSelectedCurriculum(curr);
    if (changed) setSelectedClass(null);
    loadStagesForCurriculum(curr);
    scheduleAdvance(3);
  };

  const handleSelectStage = (cls) => {
    setSelectedClass(cls);
    scheduleAdvance(4);
  };

  const canJumpTo = (stepId) => {
    if (stepId === 1) return true;
    if (stepId === 2) return Boolean(selectedRole);
    if (stepId === 3) return Boolean(selectedRole && selectedCurriculum);
    if (stepId === 4) return Boolean(selectedRole && selectedCurriculum && selectedClass);
    return false;
  };

  const handleComplete = async ({ skipPhone = false } = {}) => {
    if (!selectedRole || !selectedCurriculum || !selectedClass) {
      toast.error('Please complete your role, curriculum, and stage first.');
      return;
    }

    let formattedPhone = null;
    if (!skipPhone && phoneNumber.trim()) {
      const digitsOnly = phoneNumber.replace(/\D/g, '');
      if (digitsOnly.length < 6 || digitsOnly.length > 15) {
        setPhoneError('Enter a valid phone number (6–15 digits) or tap Skip.');
        return;
      }
      formattedPhone = `${countryCode} ${digitsOnly}`;
    }

    setPhoneError('');
    setSubmitting(true);

    try {
      const updatedUser = await onboard({
        role: selectedRole,
        curriculum_id: selectedCurriculum.id,
        class_id: selectedClass.id,
        phone: formattedPhone,
      });

      setLaunched(true);
      toast.success(`All set, ${firstName}! Welcome to Mentara Learning!`);

      const storedTarget =
        redirectTarget ||
        sessionStorage.getItem('mentara_post_auth_redirect') ||
        localStorage.getItem('mentara_post_auth_redirect');

      setTimeout(() => {
        if (storedTarget) {
          try {
            sessionStorage.removeItem('mentara_post_auth_redirect');
            localStorage.removeItem('mentara_post_auth_redirect');
          } catch {
            // ignore
          }
          navigate(storedTarget, { replace: true });
          return;
        }
        const finalRole = updatedUser?.role || selectedRole;
        navigate(
          finalRole === 'admin'
            ? '/admin'
            : finalRole === 'teacher'
            ? '/courses'
            : '/student/dashboard',
          { replace: true }
        );
      }, 650);
    } catch (err) {
      toast.error(err.message || 'Could not save your setup. Please try again.');
      setSubmitting(false);
    }
  };

  const progressPct = launched ? 100 : (step / STEPS.length) * 100;

  return (
    <>
      <style>{`
        .onb-wiz-wrap {
          width: 100%;
          display: flex;
          flex-direction: column;
        }

        .onb-greeting-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          align-self: flex-start;
          padding: 6px 13px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.78);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(186, 230, 253, 0.9);
          box-shadow: 0 4px 14px rgba(2, 132, 199, 0.08);
          font-size: 0.78rem;
          font-weight: 700;
          color: #0369a1;
          margin-bottom: 1.05rem;
        }

        .onb-progress-track {
          position: relative;
          width: 100%;
          height: 7px;
          border-radius: 999px;
          background: rgba(148, 163, 184, 0.22);
          overflow: hidden;
          margin-bottom: 0.85rem;
        }

        .onb-progress-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #0ea5e9 0%, #6366f1 55%, #8b5cf6 100%);
          box-shadow: 0 0 12px rgba(14, 165, 233, 0.4);
        }

        .onb-stepper-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          margin-bottom: 1.5rem;
        }

        .onb-step-chip {
          flex: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 6px 8px;
          border-radius: 10px;
          font-size: 0.72rem;
          font-weight: 700;
          border: 1px solid transparent;
          background: rgba(255, 255, 255, 0.5);
          color: #64748b;
          transition: all 0.22s ease;
          cursor: default;
          white-space: nowrap;
        }

        .onb-step-chip.clickable {
          cursor: pointer;
        }

        .onb-step-chip.clickable:hover {
          background: rgba(255, 255, 255, 0.9);
          color: #0f172a;
        }

        .onb-step-chip.active {
          background: #ffffff;
          color: #0284c7;
          border-color: rgba(2, 132, 199, 0.35);
          box-shadow: 0 4px 12px rgba(2, 132, 199, 0.12);
        }

        .onb-step-chip.done {
          background: rgba(236, 253, 245, 0.85);
          color: #047857;
          border-color: rgba(16, 185, 129, 0.3);
        }

        .onb-step-num {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 0.66rem;
          font-weight: 800;
          background: rgba(148, 163, 184, 0.2);
          color: #475569;
          flex-shrink: 0;
        }

        .onb-step-chip.active .onb-step-num {
          background: linear-gradient(135deg, #0ea5e9, #6366f1);
          color: #ffffff;
        }

        .onb-step-chip.done .onb-step-num {
          background: #10b981;
          color: #ffffff;
        }

        .wiz-eyebrow {
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #0284c7;
          margin-bottom: 0.3rem;
        }

        .wiz-title {
          font-family: 'Outfit', sans-serif;
          font-size: 1.95rem;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: #0f172a;
          margin: 0 0 0.35rem 0;
          line-height: 1.15;
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
        }

        .wiz-sub {
          font-size: 0.9rem;
          color: #475569;
          margin: 0 0 1.4rem 0;
          line-height: 1.45;
        }

        /* Role cards */
        .wiz-role-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.95rem;
          margin-bottom: 1.35rem;
        }

        .wiz-role-card {
          position: relative;
          padding: 1.35rem 1.05rem;
          border-radius: 20px;
          background: rgba(255, 255, 255, 0.88);
          backdrop-filter: blur(14px);
          border: 1.8px solid rgba(255, 255, 255, 0.96);
          box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.9);
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 0.55rem;
          user-select: none;
          transition: border-color 0.22s ease, box-shadow 0.22s ease, background 0.22s ease;
        }

        .wiz-role-card:hover {
          background: #ffffff;
          border-color: #bae6fd;
          box-shadow: 0 14px 30px rgba(2, 132, 199, 0.12);
        }

        .wiz-role-card.selected-student {
          border-color: #0284c7;
          background: linear-gradient(160deg, rgba(224, 242, 254, 0.95), rgba(255, 255, 255, 0.96));
          box-shadow: 0 14px 32px rgba(2, 132, 199, 0.2), 0 0 0 3px rgba(2, 132, 199, 0.12);
        }

        .wiz-role-card.selected-teacher {
          border-color: #6366f1;
          background: linear-gradient(160deg, rgba(238, 242, 255, 0.96), rgba(255, 255, 255, 0.96));
          box-shadow: 0 14px 32px rgba(99, 102, 241, 0.2), 0 0 0 3px rgba(99, 102, 241, 0.12);
        }

        .wiz-role-icon {
          width: 54px;
          height: 54px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.22s ease;
        }

        .wiz-check-badge {
          position: absolute;
          top: 10px;
          right: 10px;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);
        }

        /* Curriculum list */
        .wiz-curr-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          margin-bottom: 1.35rem;
          max-height: 310px;
          overflow-y: auto;
          padding: 2px;
        }

        .wiz-curr-card {
          position: relative;
          display: flex;
          align-items: center;
          gap: 0.95rem;
          padding: 1.05rem 1.15rem;
          border-radius: 18px;
          background: rgba(255, 255, 255, 0.88);
          backdrop-filter: blur(12px);
          border: 1.8px solid rgba(255, 255, 255, 0.95);
          box-shadow: 0 6px 20px rgba(15, 23, 42, 0.055);
          cursor: pointer;
          transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
          text-align: left;
        }

        .wiz-curr-card:hover {
          background: #ffffff;
          border-color: #7dd3fc;
          box-shadow: 0 12px 26px rgba(2, 132, 199, 0.12);
        }

        .wiz-curr-card.selected {
          border-color: #0284c7;
          background: linear-gradient(135deg, rgba(224, 242, 254, 0.92), rgba(255, 255, 255, 0.96));
          box-shadow: 0 12px 28px rgba(2, 132, 199, 0.18), 0 0 0 3px rgba(2, 132, 199, 0.1);
        }

        /* Stage tiles grid */
        .wiz-stage-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.75rem;
          margin-bottom: 1.35rem;
          max-height: 310px;
          overflow-y: auto;
          padding: 2px;
        }

        .wiz-stage-card {
          position: relative;
          display: flex;
          align-items: center;
          gap: 0.8rem;
          padding: 0.95rem 1rem;
          border-radius: 16px;
          background: rgba(255, 255, 255, 0.88);
          backdrop-filter: blur(12px);
          border: 1.8px solid rgba(255, 255, 255, 0.95);
          box-shadow: 0 6px 18px rgba(15, 23, 42, 0.055);
          cursor: pointer;
          text-align: left;
          transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }

        .wiz-stage-card:hover {
          background: #ffffff;
          box-shadow: 0 10px 22px rgba(15, 23, 42, 0.09);
        }

        /* Summary chips on Step 4 */
        .wiz-summary-row {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-bottom: 1.2rem;
        }

        .wiz-summary-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 11px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.85);
          border: 1px solid rgba(148, 163, 184, 0.28);
          font-size: 0.76rem;
          font-weight: 700;
          color: #1e293b;
          cursor: pointer;
          transition: all 0.18s ease;
        }

        .wiz-summary-chip:hover {
          background: #ffffff;
          border-color: #0284c7;
          color: #0284c7;
          transform: translateY(-1px);
        }

        /* Phone input group */
        .wiz-phone-card {
          padding: 1.15rem;
          border-radius: 20px;
          background: rgba(255, 255, 255, 0.88);
          backdrop-filter: blur(14px);
          border: 1.5px solid rgba(255, 255, 255, 0.96);
          box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
          margin-bottom: 1.25rem;
        }

        .wiz-phone-row {
          display: flex;
          gap: 0.6rem;
          align-items: stretch;
        }

        .wiz-country-select {
          background: #f8fafc;
          border: 1.5px solid #cbd5e1;
          border-radius: 13px;
          padding: 0 0.7rem;
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-size: 0.86rem;
          font-weight: 700;
          color: #0f172a;
          outline: none;
          cursor: pointer;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .wiz-country-select:focus {
          border-color: #0284c7;
          box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.14);
        }

        .wiz-phone-input {
          flex: 1;
          min-width: 0;
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          border-radius: 13px;
          padding: 0.82rem 1rem;
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-size: 0.98rem;
          font-weight: 600;
          letter-spacing: 0.02em;
          color: #0f172a;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .wiz-phone-input:focus {
          border-color: #0284c7;
          box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.15);
        }

        .wiz-phone-input::placeholder {
          color: #94a3b8;
          font-weight: 500;
        }

        /* Action footer */
        .wiz-nav-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          margin-top: 0.25rem;
        }

        .wiz-back-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 0.72rem 1.05rem;
          border-radius: 13px;
          background: rgba(255, 255, 255, 0.78);
          border: 1.5px solid rgba(148, 163, 184, 0.3);
          color: #334155;
          font-size: 0.86rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.18s ease;
        }

        .wiz-back-btn:hover {
          background: #ffffff;
          color: #0f172a;
          border-color: #94a3b8;
        }

        .wiz-primary-btn {
          flex: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 0.88rem 1.35rem;
          border-radius: 14px;
          border: none;
          background: linear-gradient(135deg, #0284c7 0%, #4f46e5 55%, #7c3aed 100%);
          color: #ffffff;
          font-family: 'Outfit', sans-serif;
          font-size: 0.98rem;
          font-weight: 700;
          letter-spacing: 0.01em;
          cursor: pointer;
          box-shadow: 0 10px 26px rgba(37, 99, 235, 0.28);
          transition: transform 0.18s ease, box-shadow 0.2s ease, opacity 0.2s ease;
        }

        .wiz-primary-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 14px 32px rgba(79, 70, 229, 0.36);
        }

        .wiz-primary-btn:disabled {
          opacity: 0.48;
          cursor: not-allowed;
          box-shadow: none;
        }

        .wiz-skip-btn {
          width: 100%;
          margin-top: 0.65rem;
          padding: 0.65rem;
          border: none;
          background: transparent;
          color: #475569;
          font-size: 0.84rem;
          font-weight: 600;
          cursor: pointer;
          border-radius: 10px;
          transition: color 0.18s ease, background 0.18s ease;
        }

        .wiz-skip-btn:hover:not(:disabled) {
          color: #0284c7;
          background: rgba(255, 255, 255, 0.65);
        }

        /* Shimmer skeleton */
        @keyframes wiz-shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .wiz-skeleton {
          height: 70px;
          border-radius: 16px;
          background: linear-gradient(90deg, rgba(255,255,255,0.55) 25%, rgba(255,255,255,0.92) 50%, rgba(255,255,255,0.55) 75%);
          background-size: 200% 100%;
          animation: wiz-shimmer 1.4s infinite linear;
        }

        @media (max-width: 480px) {
          .wiz-title {
            font-size: 1.6rem;
          }
          .wiz-role-grid {
            gap: 0.7rem;
          }
          .wiz-role-card {
            padding: 1.1rem 0.75rem;
          }
          .wiz-stage-grid {
            grid-template-columns: 1fr;
          }
          .onb-step-chip span.step-text {
            display: none;
          }
        }
      `}</style>

      <div className="onb-wiz-wrap">
        {/* Personalized Greeting Pill */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="onb-greeting-pill"
        >
          <Sparkles size={14} />
          <span>Hey {firstName}, let&apos;s personalise your Mentara space</span>
        </motion.div>

        {/* Liquid Animated Progress Bar */}
        <div className="onb-progress-track">
          <motion.div
            className="onb-progress-fill"
            initial={{ width: '0%' }}
            animate={{ width: `${progressPct}%` }}
            transition={{ type: 'spring', stiffness: 210, damping: 26 }}
          />
        </div>

        {/* Interactive 4-Step Breadcrumb Pills */}
        <div className="onb-stepper-row">
          {STEPS.map((s) => {
            const isActive = !launched && step === s.id;
            const isDone = launched || step > s.id;
            const clickable = !launched && canJumpTo(s.id) && s.id !== step;
            return (
              <button
                key={s.id}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && goToStep(s.id)}
                className={`onb-step-chip ${isActive ? 'active' : isDone ? 'done' : ''} ${clickable ? 'clickable' : ''}`}
              >
                <span className="onb-step-num">
                  {isDone ? <Check size={11} strokeWidth={3} /> : s.id}
                </span>
                <span className="step-text">{s.short}</span>
              </button>
            );
          })}
        </div>

        {/* Step Content Area */}
        <AnimatePresence mode="wait" custom={direction}>
          {launched ? (
            <motion.div
              key="launched"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              style={{
                padding: '2.25rem 1.5rem',
                borderRadius: '24px',
                background: 'rgba(255, 255, 255, 0.9)',
                border: '1.5px solid rgba(16, 185, 129, 0.35)',
                boxShadow: '0 16px 40px rgba(16, 185, 129, 0.14)',
                textAlign: 'center',
              }}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.08 }}
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: '50%',
                  margin: '0 auto 1rem',
                  background: 'linear-gradient(135deg, #10b981, #0ea5e9)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  boxShadow: '0 10px 28px rgba(16, 185, 129, 0.35)',
                }}
              >
                <Check size={34} strokeWidth={3} />
              </motion.div>
              <h2
                style={{
                  fontFamily: "'Outfit', sans-serif",
                  fontSize: '1.7rem',
                  fontWeight: 800,
                  color: '#0f172a',
                  margin: '0 0 0.4rem',
                }}
              >
                You&apos;re all set, {firstName}!
              </h2>
              <p style={{ fontSize: '0.92rem', color: '#475569', margin: 0 }}>
                Launching your personalised {selectedRole === 'teacher' ? 'Teacher Workspace' : 'Student Dashboard'}…
              </p>
            </motion.div>
          ) : step === 1 ? (
            /* ── STEP 1: STUDENT OR TEACHER ── */
            <motion.div
              key="step-1"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
            >
              <div className="wiz-eyebrow">Step 1 of 4 · Your Role</div>
              <h1 className="wiz-title">How will you use Mentara?</h1>
              <p className="wiz-sub">
                Pick your role so we can craft the right dashboard, tools, and interactive labs for you.
              </p>

              <div className="wiz-role-grid">
                <motion.button
                  type="button"
                  whileHover={{ y: -4, scale: 1.015 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleSelectRole('student')}
                  className={`wiz-role-card ${selectedRole === 'student' ? 'selected-student' : ''}`}
                >
                  {selectedRole === 'student' && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="wiz-check-badge"
                      style={{ background: '#0284c7' }}
                    >
                      <Check size={14} strokeWidth={3} />
                    </motion.span>
                  )}
                  <div
                    className="wiz-role-icon"
                    style={{
                      background:
                        selectedRole === 'student'
                          ? 'linear-gradient(135deg, #0ea5e9, #0284c7)'
                          : 'rgba(14, 165, 233, 0.12)',
                      color: selectedRole === 'student' ? '#ffffff' : '#0284c7',
                    }}
                  >
                    <BookOpen size={25} />
                  </div>
                  <div style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 800, fontSize: '1.08rem', color: '#0f172a' }}>
                    I am a Student
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4 }}>
                    3D science labs, worksheets, streaks &amp; practice exams
                  </div>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -4, scale: 1.015 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleSelectRole('teacher')}
                  className={`wiz-role-card ${selectedRole === 'teacher' ? 'selected-teacher' : ''}`}
                >
                  {selectedRole === 'teacher' && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="wiz-check-badge"
                      style={{ background: '#6366f1' }}
                    >
                      <Check size={14} strokeWidth={3} />
                    </motion.span>
                  )}
                  <div
                    className="wiz-role-icon"
                    style={{
                      background:
                        selectedRole === 'teacher'
                          ? 'linear-gradient(135deg, #6366f1, #7c3aed)'
                          : 'rgba(99, 102, 241, 0.12)',
                      color: selectedRole === 'teacher' ? '#ffffff' : '#6366f1',
                    }}
                  >
                    <GraduationCap size={26} />
                  </div>
                  <div style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 800, fontSize: '1.08rem', color: '#0f172a' }}>
                    I am a Teacher
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4 }}>
                    Classrooms, interactive whiteboard, AI quizzes &amp; syllabus
                  </div>
                </motion.button>
              </div>

              {selectedRole && (
                <div className="wiz-nav-row">
                  <button
                    type="button"
                    className="wiz-primary-btn"
                    onClick={() => goToStep(2)}
                  >
                    <span>Continue to Curriculum</span>
                    <ArrowRight size={17} />
                  </button>
                </div>
              )}
            </motion.div>
          ) : step === 2 ? (
            /* ── STEP 2: AVAILABLE CURRICULUM ── */
            <motion.div
              key="step-2"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
            >
              <div className="wiz-eyebrow">Step 2 of 4 · Available Curriculum</div>
              <h1 className="wiz-title">Choose your curriculum</h1>
              <p className="wiz-sub">
                {selectedRole === 'teacher'
                  ? 'Select the curriculum programme you teach.'
                  : 'Select the curriculum that matches your school programme.'}
              </p>

              <div className="wiz-curr-list">
                {loadingCurriculums ? (
                  <>
                    <div className="wiz-skeleton" />
                    <div className="wiz-skeleton" />
                  </>
                ) : curriculums.length === 0 ? (
                  <div
                    style={{
                      padding: '1.5rem',
                      borderRadius: '16px',
                      background: 'rgba(255,255,255,0.75)',
                      textAlign: 'center',
                      color: '#64748b',
                      fontSize: '0.88rem',
                    }}
                  >
                    No active curriculums found yet. Please contact support.
                  </div>
                ) : (
                  curriculums.map((curr, idx) => {
                    const isSelected = selectedCurriculum?.id === curr.id;
                    const palette = STAGE_PALETTES[idx % STAGE_PALETTES.length];
                    return (
                      <motion.button
                        key={curr.id}
                        type="button"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        whileHover={{ y: -2, scale: 1.01 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => handleSelectCurriculum(curr)}
                        className={`wiz-curr-card ${isSelected ? 'selected' : ''}`}
                      >
                        <div
                          style={{
                            width: 46,
                            height: 46,
                            borderRadius: 14,
                            background: isSelected
                              ? 'linear-gradient(135deg, #0ea5e9, #4f46e5)'
                              : palette.bg,
                            color: isSelected ? '#ffffff' : palette.text,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <GraduationCap size={22} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontFamily: "'Outfit', sans-serif",
                              fontWeight: 800,
                              fontSize: '1.02rem',
                              color: '#0f172a',
                              marginBottom: '2px',
                            }}
                          >
                            {curr.name}
                          </div>
                          <div
                            style={{
                              fontSize: '0.79rem',
                              color: '#64748b',
                              lineHeight: 1.38,
                            }}
                          >
                            {curr.description || 'Interactive lessons, 3D simulations, notes & smart exams.'}
                          </div>
                        </div>
                        {isSelected ? (
                          <span
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: '50%',
                              background: '#0284c7',
                              color: '#fff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <Check size={15} strokeWidth={3} />
                          </span>
                        ) : (
                          <ChevronRight size={18} style={{ color: '#94a3b8', flexShrink: 0 }} />
                        )}
                      </motion.button>
                    );
                  })
                )}
              </div>

              <div className="wiz-nav-row">
                <button type="button" className="wiz-back-btn" onClick={() => goToStep(1)}>
                  <ArrowLeft size={16} />
                  <span>Back</span>
                </button>
                {selectedCurriculum && (
                  <button
                    type="button"
                    className="wiz-primary-btn"
                    onClick={() => goToStep(3)}
                  >
                    <span>Choose Stage</span>
                    <ArrowRight size={17} />
                  </button>
                )}
              </div>
            </motion.div>
          ) : step === 3 ? (
            /* ── STEP 3: CHOOSE STAGE ── */
            <motion.div
              key="step-3"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
            >
              <div className="wiz-eyebrow">Step 3 of 4 · Select Stage</div>
              <h1 className="wiz-title">Pick your stage</h1>
              <p className="wiz-sub">
                <span style={{ color: '#0284c7', fontWeight: 700 }}>
                  {selectedCurriculum?.name}
                </span>{' '}
                ·{' '}
                {selectedRole === 'teacher'
                  ? 'Choose your primary teaching stage.'
                  : 'Choose the stage matching your current year group.'}
              </p>

              <div className="wiz-stage-grid">
                {loadingClasses ? (
                  <>
                    <div className="wiz-skeleton" />
                    <div className="wiz-skeleton" />
                    <div className="wiz-skeleton" />
                    <div className="wiz-skeleton" />
                  </>
                ) : classes.length === 0 ? (
                  <div
                    style={{
                      gridColumn: '1 / -1',
                      padding: '1.5rem',
                      borderRadius: '16px',
                      background: 'rgba(255,255,255,0.75)',
                      textAlign: 'center',
                      color: '#64748b',
                      fontSize: '0.88rem',
                    }}
                  >
                    No stages available for this curriculum yet.
                  </div>
                ) : (
                  classes.map((cls, idx) => {
                    const palette = STAGE_PALETTES[idx % STAGE_PALETTES.length];
                    const isSelected = selectedClass?.id === cls.id;
                    return (
                      <motion.button
                        key={cls.id}
                        type="button"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.04 }}
                        whileHover={{ y: -2, scale: 1.015 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => handleSelectStage(cls)}
                        className="wiz-stage-card"
                        style={
                          isSelected
                            ? {
                                borderColor: palette.border,
                                background: palette.activeBg,
                                boxShadow: `0 10px 24px ${palette.ring}, 0 0 0 3px ${palette.ring}`,
                              }
                            : undefined
                        }
                      >
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 12,
                            background: isSelected ? palette.border : palette.bg,
                            color: isSelected ? '#ffffff' : palette.text,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontFamily: "'Outfit', sans-serif",
                            fontWeight: 850,
                            fontSize: '1.05rem',
                            flexShrink: 0,
                          }}
                        >
                          {isSelected ? <Check size={19} strokeWidth={3} /> : idx + 1}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontFamily: "'Outfit', sans-serif",
                              fontWeight: 800,
                              fontSize: '0.96rem',
                              color: '#0f172a',
                              lineHeight: 1.2,
                            }}
                          >
                            {cls.name}
                          </div>
                          {cls.description && (
                            <div
                              style={{
                                fontSize: '0.72rem',
                                color: '#64748b',
                                marginTop: '2px',
                                lineHeight: 1.3,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {cls.description}
                            </div>
                          )}
                        </div>
                      </motion.button>
                    );
                  })
                )}
              </div>

              <div className="wiz-nav-row">
                <button type="button" className="wiz-back-btn" onClick={() => goToStep(2)}>
                  <ArrowLeft size={16} />
                  <span>Back</span>
                </button>
                {selectedClass && (
                  <button
                    type="button"
                    className="wiz-primary-btn"
                    onClick={() => goToStep(4)}
                  >
                    <span>Final Step</span>
                    <ArrowRight size={17} />
                  </button>
                )}
              </div>
            </motion.div>
          ) : (
            /* ── STEP 4: OPTIONAL PHONE NUMBER & ENTER DASHBOARD ── */
            <motion.div
              key="step-4"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
            >
              <div className="wiz-eyebrow">Step 4 of 4 · Almost Ready</div>
              <h1 className="wiz-title">
                <span>Add your phone number</span>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    background: 'rgba(16, 185, 129, 0.14)',
                    color: '#047857',
                    border: '1px solid rgba(16, 185, 129, 0.28)',
                  }}
                >
                  Optional
                </span>
              </h1>
              <p className="wiz-sub">
                Stay updated on new mock tests and milestones — or skip this and jump straight in.
              </p>

              {/* Clickable summary chips so user sees their personalised profile coming together */}
              <div className="wiz-summary-row">
                <button
                  type="button"
                  className="wiz-summary-chip"
                  onClick={() => goToStep(1)}
                  title="Change role"
                >
                  {selectedRole === 'teacher' ? (
                    <GraduationCap size={14} style={{ color: '#6366f1' }} />
                  ) : (
                    <BookOpen size={14} style={{ color: '#0284c7' }} />
                  )}
                  <span>{selectedRole === 'teacher' ? 'Teacher' : 'Student'}</span>
                </button>
                <button
                  type="button"
                  className="wiz-summary-chip"
                  onClick={() => goToStep(2)}
                  title="Change curriculum"
                >
                  <Sparkles size={13} style={{ color: '#0284c7' }} />
                  <span>{selectedCurriculum?.name}</span>
                </button>
                <button
                  type="button"
                  className="wiz-summary-chip"
                  onClick={() => goToStep(3)}
                  title="Change stage"
                >
                  <Layers size={13} style={{ color: '#7c3aed' }} />
                  <span>{selectedClass?.name}</span>
                </button>
              </div>

              <div className="wiz-phone-card">
                <label
                  htmlFor="mentara-onb-phone"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#334155',
                    marginBottom: '0.6rem',
                  }}
                >
                  <Phone size={14} style={{ color: '#0284c7' }} />
                  <span>Phone Number (optional)</span>
                </label>

                <div className="wiz-phone-row">
                  <select
                    aria-label="Country dial code"
                    className="wiz-country-select"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>

                  <input
                    id="mentara-onb-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    className="wiz-phone-input"
                    placeholder="e.g. 98765 43210"
                    value={phoneNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^\d\s-]/g, '').slice(0, 18);
                      setPhoneNumber(val);
                      if (phoneError) setPhoneError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !submitting) {
                        e.preventDefault();
                        handleComplete({ skipPhone: !phoneNumber.trim() });
                      }
                    }}
                  />
                </div>

                {phoneError ? (
                  <p style={{ margin: '0.5rem 0 0', fontSize: '0.76rem', color: '#e11d48', fontWeight: 600 }}>
                    {phoneError}
                  </p>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginTop: '0.6rem',
                      fontSize: '0.74rem',
                      color: '#64748b',
                    }}
                  >
                    <ShieldCheck size={14} style={{ color: '#10b981', flexShrink: 0 }} />
                    <span>Private &amp; never shared. You can edit this anytime in Profile.</span>
                  </div>
                )}
              </div>

              <div className="wiz-nav-row">
                <button
                  type="button"
                  className="wiz-back-btn"
                  disabled={submitting}
                  onClick={() => goToStep(3)}
                >
                  <ArrowLeft size={16} />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  className="wiz-primary-btn"
                  disabled={submitting}
                  onClick={() => handleComplete({ skipPhone: !phoneNumber.trim() })}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Setting up dashboard…</span>
                    </>
                  ) : (
                    <>
                      <span>Enter My Dashboard</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                className="wiz-skip-btn"
                disabled={submitting}
                onClick={() => handleComplete({ skipPhone: true })}
              >
                Skip phone number &amp; continue to dashboard →
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
