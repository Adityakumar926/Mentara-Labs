import { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import useAuthStore from '@/store/authStore';

// Layouts
import AdminLayout       from '@/components/layout/AdminLayout';
import StudentLayout     from '@/components/layout/StudentLayout';
import StudentUserLayout from '@/components/layout/StudentUserLayout';
import AuthLayout        from '@/components/layout/AuthLayout';

// Guards
import ProtectedRoute from '@/components/shared/ProtectedRoute';

// Landing (Eager root landing for instant loading, subpages lazy)
import LandingPage from '@/features/landing/LandingPage';
const PrivacyPolicyPage             = lazy(() => import('@/features/landing/PrivacyPolicyPage'));
const TermsOfServicePage            = lazy(() => import('@/features/landing/TermsOfServicePage'));
const PaymentSuccess                = lazy(() => import('@/features/payment/PaymentSuccess'));
const PublicCertificateVerification = lazy(() => import('@/features/landing/PublicCertificateVerification'));

// Auth (Lazy)
const LoginPage      = lazy(() => import('@/features/auth/LoginPage'));
const RegisterPage   = lazy(() => import('@/features/auth/RegisterPage'));
const OnboardingPage = lazy(() => import('@/features/auth/OnboardingPage'));

// Admin (Lazy)
const AdminDashboard        = lazy(() => import('@/features/admin/dashboard/DashboardPage'));
const CurriculumPage        = lazy(() => import('@/features/admin/curriculum/CurriculumPage'));
const CurriculumDetail      = lazy(() => import('@/features/admin/curriculum/CurriculumDetail'));
const QuestionsPage         = lazy(() => import('@/features/admin/questions/QuestionsPage'));
import QuestionGeneratorPage from '@/features/admin/question_generator/QuestionGeneratorPage';
const ExamsAdminPage        = lazy(() => import('@/features/admin/exams/ExamsPage'));
const ExamDetail            = lazy(() => import('@/features/admin/exams/ExamDetail'));
const StudentsPage          = lazy(() => import('@/features/admin/students/StudentsPage'));
const SettingsPage          = lazy(() => import('@/features/admin/settings/SettingsPage'));
const CertificatesPage      = lazy(() => import('@/features/admin/certificates/CertificatesPage'));
const MaterialsPage         = lazy(() => import('@/features/admin/curriculum/MaterialsPage'));
const EmailMarketingPage    = lazy(() => import('@/features/admin/email/EmailMarketingPage'));
const FeedbackAdminPage     = lazy(() => import('@/features/admin/feedback/FeedbackPage'));

// Student (Lazy)
const StudentDashboardPage    = lazy(() => import('@/features/student/dashboard/StudentDashboardPage'));
const ProfilePage             = lazy(() => import('@/features/student/profile/ProfilePage'));
const PremiumPage             = lazy(() => import('@/features/student/premium/PremiumPage'));
const StudentCertificatesPage = lazy(() => import('@/features/student/certificates/CertificatesPage'));
const StudentClassroomsPage   = lazy(() => import('@/features/student/classrooms/StudentClassroomsPage'));
const StudentClassroomView   = lazy(() => import('@/features/student/classrooms/StudentClassroomView'));
const ClassroomJoinPage       = lazy(() => import('@/features/student/classrooms/ClassroomJoinPage'));
const LearningCompassPage     = lazy(() => import('@/features/learning-compass/LearningCompassPage'));
const CheckpointTestPage      = lazy(() => import('@/features/checkpoint-test/CheckpointTestPage'));

// Teacher (Lazy)
const SubjectsListPage     = lazy(() => import('@/features/teacher/courses/SubjectsListPage'));
const CoursesPage          = lazy(() => import('@/features/teacher/courses/CoursesPage'));
const TopicsPage           = lazy(() => import('@/features/teacher/courses/TopicsPage'));
const SubjectPage          = lazy(() => import('@/features/teacher/courses/SubjectPage'));
const ExamsStudentPage     = lazy(() => import('@/features/teacher/exams/ExamsPage'));
const ExamTakePage         = lazy(() => import('@/features/teacher/exams/ExamTakePage'));
const ResultPage           = lazy(() => import('@/features/teacher/exams/ResultPage'));
const ExplorePage          = lazy(() => import('@/features/teacher/courses/Explore'));
const StudentQuestionsPage = lazy(() => import('@/features/teacher/questions/QuestionsPage'));
const ClassroomsPage       = lazy(() => import('@/features/teacher/classrooms/ClassroomsPage'));
const ClassroomDetail      = lazy(() => import('@/features/teacher/classrooms/ClassroomDetail'));
import IbdpCurriculumPortal from '@/features/ibdp/IbdpCurriculumPortal';

function PageLoader() {
  if (typeof window !== 'undefined' && window.location.pathname.toLowerCase().startsWith('/ibdp')) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#FFFFFF',
      }}>
        <div style={{
          width: 28,
          height: 28,
          border: '3px solid #E2E8F0',
          borderTopColor: '#2563EB',
          borderRadius: '50%',
          animation: 'mentara-spin 0.8s linear infinite',
        }} />
        <style>{`@keyframes mentara-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      background: 'linear-gradient(135deg, #edf6fd 0%, #cce7f9 32%, #b5ddf7 68%, #9dd4f4 100%)',
      fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
      position: 'relative',
      overflow: 'hidden',
      color: '#072740',
    }}>
      {/* Ambient glow */}
      <div style={{
        position: 'absolute',
        width: '480px',
        height: '480px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(181,221,247,0.3) 50%, transparent 70%)',
        filter: 'blur(60px)',
        pointerEvents: 'none',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
      }} />

      <div style={{
        position: 'relative',
        zIndex: 2,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1.25rem',
        textAlign: 'center',
      }}>
        {/* Glowing Logo with Orbital Ring */}
        <div style={{
          position: 'relative',
          width: '80px',
          height: '80px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            position: 'absolute',
            inset: '-6px',
            borderRadius: '50%',
            border: '2px solid transparent',
            borderTopColor: '#0284c7',
            borderRightColor: '#7c3aed',
            borderBottomColor: 'rgba(2,132,199,0.2)',
            animation: 'mentara-spin 1.2s cubic-bezier(0.5, 0.1, 0.5, 0.9) infinite',
          }} />
          <div style={{
            position: 'absolute',
            inset: '-14px',
            borderRadius: '50%',
            border: '1px solid rgba(2, 132, 199, 0.2)',
            animation: 'mentara-pulse 2s ease-in-out infinite',
          }} />
          <img
            src="/mentara-new.png"
            alt="Mentara Learning"
            style={{
              width: '54px',
              height: '54px',
              objectFit: 'contain',
              filter: 'drop-shadow(0 4px 16px rgba(2, 132, 199, 0.25))',
            }}
          />
        </div>

        {/* Text & Status */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{
            fontFamily: "'Outfit', 'Space Grotesk', sans-serif",
            fontSize: '1.35rem',
            fontWeight: 800,
            letterSpacing: '-0.02em',
            color: '#072740',
          }}>
            Mentara Learning
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              background: '#0284c7',
              boxShadow: '0 0 8px #0284c7',
              animation: 'mentara-pulse 1.4s ease-in-out infinite',
            }} />
            <span style={{
              fontSize: '0.8rem',
              fontWeight: 600,
              color: '#1e4f6d',
              letterSpacing: '0.02em',
            }}>
              Loading interactive lab...
            </span>
          </div>
        </div>

        {/* Shimmer loading bar */}
        <div style={{
          width: '140px',
          height: '3.5px',
          background: 'rgba(2, 132, 199, 0.15)',
          borderRadius: '999px',
          overflow: 'hidden',
          position: 'relative',
          marginTop: '0.25rem',
        }}>
          <div style={{
            position: 'absolute',
            height: '100%',
            width: '45%',
            background: 'linear-gradient(90deg, #7c3aed, #0284c7)',
            borderRadius: '999px',
            animation: 'mentara-bar 1.5s ease-in-out infinite',
          }} />
        </div>
      </div>

      <style>{`
        @keyframes mentara-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        @keyframes mentara-pulse { 0%, 100% { opacity: 0.4; transform: scale(0.95); } 50% { opacity: 1; transform: scale(1.1); } }
        @keyframes mentara-bar {
          0% { left: -45%; }
          50% { left: 55%; width: 55%; }
          100% { left: 100%; width: 45%; }
        }
      `}</style>
    </div>
  );
}

export default function App() {
  const fetchMe = useAuthStore((s) => s.fetchMe);

  useEffect(() => {
    if (localStorage.getItem('accessToken')) {
      fetchMe();
    }
    const theme = localStorage.getItem('student_theme') || 'dark';
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
  }, [fetchMe]);

  return (
    <Suspense fallback={<PageLoader />}>
      <AnimatePresence mode="wait">
        <Routes>

          {/* ── Landing ───────────────────────────────────────────────────── */}
          <Route path="/"        element={<LandingPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms"   element={<TermsOfServicePage />} />
          <Route path="/discover-thinking-style" element={<LearningCompassPage />} />
          <Route path="/checkpoint-test" element={<CheckpointTestPage />} />

          {/* ── Confidential IBDP Curriculum Portal ───────────────────────── */}
          <Route path="/ibdp"            element={<Navigate to="/ibdp/curriculam" replace />} />
          <Route path="/ibdp/curriculam" element={<IbdpCurriculumPortal />} />
          <Route path="/ibdp/curriculum" element={<IbdpCurriculumPortal />} />

          {/* ── Auth ──────────────────────────────────────────────────────── */}
          <Route element={<AuthLayout />}>
            <Route path="/login"    element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* ── Admin ─────────────────────────────────────────────────────── */}
          <Route element={<ProtectedRoute role="admin" />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin"                element={<AdminDashboard />} />
              <Route path="/admin/curriculum"     element={<CurriculumPage />} />
              <Route path="/admin/curriculum/:id" element={<CurriculumDetail />} />
              <Route path="/admin/materials"      element={<MaterialsPage />} />
              <Route path="/admin/questions"          element={<QuestionsPage />} />
              <Route path="/admin/question-generator" element={<QuestionGeneratorPage />} />
              <Route path="/admin/exams"              element={<ExamsAdminPage />} />
              <Route path="/admin/exams/:id"      element={<ExamDetail />} />
              <Route path="/admin/students"        element={<StudentsPage />} />
              <Route path="/admin/email-marketing" element={<EmailMarketingPage />} />
              <Route path="/admin/feedback"        element={<FeedbackAdminPage />} />
              <Route path="/admin/settings"        element={<SettingsPage />} />
              <Route path="/admin/certificates"   element={<CertificatesPage />} />
            </Route>
          </Route>

          {/* ── Onboarding (no layout) ───────────────────────────────── */}
          <Route element={<ProtectedRoute role={['student', 'teacher']} />}>
            <Route path="/onboarding" element={<OnboardingPage />} />
          </Route>

          {/* ── Teacher Dashboard & Learning (Unified Student/Teacher Dashboard + Teacher Extras) ── */}
          <Route element={<ProtectedRoute role="teacher" />}>
            <Route element={<StudentUserLayout />}>
              <Route path="/courses"                                           element={<StudentDashboardPage />} />
              <Route path="/courses/:id"                                       element={<CurriculumDetail />} />
              <Route path="/materials"                                         element={<Navigate to="/explore" replace />} />
              <Route path="/subjects/:subjectId"                               element={<TopicsPage />} />
              <Route path="/topics/:topicId"                                   element={<SubjectPage />} />
              <Route path="/courses/subjects/:subjectId"                       element={<TopicsPage />} />
              <Route path="/courses/topics/:topicId"                           element={<SubjectPage />} />
              <Route path="/courses/:curriculumId/subjects"                    element={<SubjectsListPage />} />
              <Route path="/courses/:curriculumId/subjects/:subjectId"         element={<TopicsPage />} />
              <Route path="/courses/:curriculumId/subjects/:subjectId/topics/:topicId" element={<SubjectPage />} />
              <Route path="/classrooms"                                         element={<ClassroomsPage />} />
              <Route path="/classrooms/:id"                                     element={<ClassroomDetail />} />
              <Route path="/questions"                                         element={<StudentQuestionsPage />} />
              <Route path="/question-generator"                                element={<QuestionGeneratorPage isSimpleMode={true} />} />
              <Route path="/exams"                                             element={<ExamsStudentPage />} />
              <Route path="/explore"                                           element={<ExplorePage />} />
              <Route path="/profile"                                           element={<ProfilePage />} />
              <Route path="/premium"                                           element={<PremiumPage />} />
            </Route>
          </Route>

          {/* ── Student Dashboard & Learning ────────────────────────────────── */}
          <Route element={<ProtectedRoute role="student" />}>
            <Route element={<StudentUserLayout />}>
              <Route path="/student/dashboard"          element={<StudentDashboardPage />} />
              <Route path="/student/classrooms"         element={<StudentClassroomsPage />} />
              <Route path="/student/classrooms/:id"     element={<StudentClassroomView />} />
              <Route path="/student/question-generator" element={<QuestionGeneratorPage isSimpleMode={true} />} />
              <Route path="/student/profile"            element={<ProfilePage />} />
              <Route path="/student/premium"            element={<PremiumPage />} />
              <Route path="/student/certificates"       element={<StudentCertificatesPage />} />
            </Route>
          </Route>

          {/* ── Unified Classroom Join Landing Page ── */}
          <Route path="/classroom/join/:inviteCode" element={<ClassroomJoinPage />} />

          {/* ── Shared Student/Teacher/Admin Exam Attempt & Results (Layout-Free) ── */}
          <Route element={<ProtectedRoute role={['student', 'teacher', 'admin']} />}>
            <Route path="/exams/:id/take"          element={<ExamTakePage />} />
            <Route path="/exams/:id/result"        element={<ResultPage />} />
            <Route path="/student/learning-compass" element={<LearningCompassPage />} />
            <Route path="/student/learning-compass" element={<LearningCompassPage />} />
          </Route>

          {/* ── Public Certificate Verification ── */}
          <Route path="/certificate/:certificateId" element={<PublicCertificateVerification />} />

          {/* ── Payment ───────────────────────────────────────────────────── */}
          <Route path="/payment/success" element={<PaymentSuccess />} />

          {/* ── Fallback ──────────────────────────────────────────────────── */}
          <Route path="*" element={<Navigate to="/login" replace />} />

        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}