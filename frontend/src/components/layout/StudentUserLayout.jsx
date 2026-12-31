import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutGrid, UserCircle2, LogOut, Sparkles, Sun, Moon, Award, Users,
  ClipboardCheck, BookMarked, Compass, Crown, PanelLeft, PanelLeftClose
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import NotificationBell from '@/components/shared/NotificationBell';
import VoiceTutor from '@/components/shared/VoiceTutor';
import { TeacherWhiteboard } from '@/components/layout/StudentLayout';

const STUDENT_NAV = [
  { to: '/student/dashboard',    icon: LayoutGrid,  label: 'Dashboard'    },
  { to: '/student/classrooms',   icon: Users,       label: 'Classrooms'   },
  { to: '/student/certificates', icon: Award,       label: 'Certificates' },
  { to: '/student/profile',      icon: UserCircle2, label: 'Profile'      },
];

const TEACHER_NAV_PRIMARY = [
  { to: '/courses',            icon: LayoutGrid,     label: 'Dashboard'       },
  { to: '/classrooms',         icon: Users,          label: 'Classrooms'      },
  { to: '/exams',              icon: ClipboardCheck, label: 'Exams & Quizzes' },
  { to: '/questions',          icon: BookMarked,     label: 'Question Bank'   },
];

const TEACHER_NAV_TOOLS = [
  { to: '/question-generator', icon: Sparkles,       label: 'AI Generator'    },
  { to: '/explore',            icon: Compass,        label: 'Explore'         },
  { to: '/profile',            icon: UserCircle2,    label: 'Profile'         },
];

const TEACHER_MOBILE_NAV = [
  { to: '/courses',    icon: LayoutGrid,     label: 'Dashboard'  },
  { to: '/classrooms', icon: Users,          label: 'Classrooms' },
  { to: '/exams',      icon: ClipboardCheck, label: 'Exams'      },
  { to: '/questions',  icon: BookMarked,     label: 'Bank'       },
  { to: '/profile',    icon: UserCircle2,    label: 'Profile'    },
];

const CSS = `
  .sl-root {
    display: flex;
    height: 100vh;
    overflow: hidden;
    background: #080C16;
    font-family: 'Inter', 'Quicksand', sans-serif;
    --color-navy: #080C16;
    --color-surface: #0B101E;
    --color-surface-card: rgba(255, 255, 255, 0.03);
    --color-surface-border: rgba(255, 255, 255, 0.075);
    --color-surface-hover: rgba(255, 255, 255, 0.055);
    --local-navy: #080C16;
    --local-navy2: #0E1424;
    --local-card-bg: rgba(255, 255, 255, 0.04);
    --local-card-bdr: rgba(255, 255, 255, 0.08);
    --local-cream: #F4F6FC;
    --local-muted: #94A3B8;
    --local-lavender: #A5B4FC;
    --local-purple: #6366F1;
    --local-purple-l: #818CF8;
    --local-cyan: #38BDF8;
    --color-text-primary: #F4F6FC;
    --color-text-secondary: #CBD5E1;
    --color-text-muted: #94A3B8;
    --sb-active-bg: rgba(99, 102, 241, 0.14);
    --sb-active-bdr: rgba(129, 140, 248, 0.24);
    --sb-active-text: #F8FAFC;
    --sb-active-icon: #818CF8;
    --sb-accent-bar: linear-gradient(180deg, #818CF8 0%, #38BDF8 100%);
    --sb-section-text: rgba(148, 163, 184, 0.55);
    --sb-brand-bg: linear-gradient(135deg, rgba(99, 102, 241, 0.16) 0%, rgba(14, 165, 233, 0.12) 100%);
    --sb-brand-bdr: rgba(129, 140, 248, 0.22);
    --sb-utility-bg: rgba(255, 255, 255, 0.035);
    --sb-pro-bg: rgba(245, 158, 11, 0.08);
    --sb-pro-bdr: rgba(245, 158, 11, 0.2);
    --sb-pro-text: #FBBF24;
  }

  html.light .sl-root, .light .sl-root {
    background: #F1F5F9;
    --color-navy: #F1F5F9;
    --color-surface: #FFFFFF;
    --color-surface-card: #FFFFFF;
    --color-surface-border: #E2E8F0;
    --color-surface-hover: #F1F5F9;
    --local-navy: #F1F5F9;
    --local-navy2: #FFFFFF;
    --local-card-bg: #F8FAFC;
    --local-card-bdr: #E2E8F0;
    --local-cream: #0F172A;
    --local-muted: #64748B;
    --local-lavender: #4F46E5;
    --local-purple: #4F46E5;
    --local-purple-l: #6366F1;
    --local-cyan: #0284C7;
    --color-text-primary: #0F172A;
    --color-text-secondary: #334155;
    --color-text-muted: #64748B;
    --sb-active-bg: #EEF2FF;
    --sb-active-bdr: #C7D2FE;
    --sb-active-text: #3730A3;
    --sb-active-icon: #4F46E5;
    --sb-accent-bar: linear-gradient(180deg, #4F46E5 0%, #0EA5E9 100%);
    --sb-section-text: #94A3B8;
    --sb-brand-bg: linear-gradient(135deg, #EEF2FF 0%, #F0F9FF 100%);
    --sb-brand-bdr: #C7D2FE;
    --sb-utility-bg: #F8FAFC;
    --sb-pro-bg: #FFFBEB;
    --sb-pro-bdr: #FDE68A;
    --sb-pro-text: #B45309;
  }

  /* ── SIDEBAR SHELL & PRECISION RAIL GEOMETRY ── */
  .sl-aside-wrapper {
    width: 68px;
    flex-shrink: 0;
    position: relative;
    z-index: 50;
    height: 100vh;
    transition: width 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .sl-aside-wrapper.is-pinned {
    width: 248px;
  }

  .sl-aside {
    width: 68px;
    height: 100vh;
    background: var(--color-surface);
    border-right: 1px solid var(--color-surface-border);
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    transition: width 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.24s ease;
    overflow: hidden;
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    z-index: 50;
  }

  .sl-aside-wrapper.is-pinned .sl-aside {
    width: 248px;
    box-shadow: none;
  }

  .sl-aside-wrapper:not(.is-pinned) .sl-aside:hover {
    width: 248px;
    box-shadow: 16px 0 42px rgba(0, 0, 0, 0.52);
  }

  html.light .sl-aside-wrapper:not(.is-pinned) .sl-aside:hover {
    box-shadow: 16px 0 40px rgba(15, 23, 42, 0.11);
  }

  /* Expanded state helper: either pinned OR hovered */
  .sl-aside-wrapper:not(.is-pinned) .sl-aside:not(:hover) .sl-hide-collapsed {
    opacity: 0;
    pointer-events: none;
    transform: translateX(-4px);
  }

  .sl-hide-collapsed {
    transition: opacity 0.16s ease, transform 0.18s ease;
  }

  /* ── BRAND HEADER (60px) ── */
  .sl-logo {
    height: 62px;
    padding: 0 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    border-bottom: 1px solid var(--color-surface-border);
    flex-shrink: 0;
    overflow: hidden;
  }

  .sl-logo-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    cursor: pointer;
    text-decoration: none;
  }

  .sl-logo-mark {
    width: 44px;
    height: 38px;
    background: transparent;
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    padding: 2px;
    transition: transform 0.2s ease;
  }
  .sl-logo-left:hover .sl-logo-mark {
    transform: scale(1.03);
  }

  .sl-logo-text-group {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .sl-logo-text {
    font-family: 'Outfit', sans-serif;
    font-weight: 800;
    font-size: 0.98rem;
    color: var(--local-cream);
    letter-spacing: -0.025em;
    line-height: 1.15;
    white-space: nowrap;
  }

  .sl-logo-subtext {
    font-size: 0.65rem;
    font-weight: 700;
    color: var(--local-cyan);
    letter-spacing: 0.03em;
    white-space: nowrap;
  }

  .sl-pin-btn {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--local-muted);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease, opacity 0.16s ease;
  }
  .sl-pin-btn:hover {
    background: var(--color-surface-hover);
    border-color: var(--color-surface-border);
    color: var(--local-cream);
  }

  /* ── MAIN NAVIGATION AREA ── */
  .sl-nav {
    padding: 12px 12px 8px;
    display: flex;
    flex-direction: column;
    gap: 3px;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    scrollbar-width: thin;
    scrollbar-color: transparent transparent;
  }
  .sl-nav:hover {
    scrollbar-color: var(--color-surface-border) transparent;
  }
  .sl-nav::-webkit-scrollbar { width: 4px; }
  .sl-nav::-webkit-scrollbar-track { background: transparent; }
  .sl-nav::-webkit-scrollbar-thumb { background: transparent; border-radius: 99px; }
  .sl-nav:hover::-webkit-scrollbar-thumb { background: var(--color-surface-border); }

  .sl-nav-section-label {
    font-size: 0.62rem;
    font-weight: 800;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--sb-section-text);
    padding: 10px 10px 4px;
    white-space: nowrap;
    user-select: none;
    position: relative;
  }

  .sl-nav-divider {
    height: 1px;
    background: var(--color-surface-border);
    margin: 7px 6px;
    flex-shrink: 0;
  }

  .sl-aside-wrapper:not(.is-pinned) .sl-aside:not(:hover) .sl-nav-section-label {
    height: 1px;
    padding: 0;
    margin: 8px 8px;
    background: var(--color-surface-border);
    color: transparent;
    overflow: hidden;
  }

  .sl-nav-item {
    position: relative;
    display: flex;
    align-items: center;
    height: 38px;
    padding: 0;
    border-radius: 11px;
    color: var(--local-muted);
    font-size: 0.84rem;
    font-weight: 600;
    text-decoration: none;
    transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease;
    border: 1px solid transparent;
    width: 100%;
    background: transparent;
    cursor: pointer;
    flex-shrink: 0;
    overflow: hidden;
  }

  .sl-nav-item:hover {
    color: var(--local-cream);
    background: var(--color-surface-hover);
  }

  .sl-nav-item.active {
    color: var(--sb-active-text);
    background: var(--sb-active-bg);
    border-color: var(--sb-active-bdr);
    font-weight: 700;
  }

  .sl-nav-item.active::before {
    content: '';
    position: absolute;
    left: 0;
    top: 7px;
    bottom: 7px;
    width: 3px;
    border-radius: 0 3px 3px 0;
    background: var(--sb-accent-bar);
  }

  .sl-icon-slot {
    width: 42px;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .sl-nav-icon {
    flex-shrink: 0;
    transition: color 0.16s ease, transform 0.16s ease;
  }

  .sl-nav-item:hover .sl-nav-icon {
    color: var(--local-cream);
  }

  .sl-nav-item.active .sl-nav-icon {
    color: var(--sb-active-icon);
  }

  .sl-nav-label {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    padding-right: 10px;
    letter-spacing: -0.005em;
  }

  /* ── COMPACT BOTTOM DOCK (ZERO OVERFLOW / ZERO CLIPPING) ── */
  .sl-bottom-dock {
    padding: 8px 12px 10px;
    border-top: 1px solid var(--color-surface-border);
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex-shrink: 0;
    background: var(--color-surface);
  }

  /* Utility Row: Theme Toggle + Notifications cleanly aligned */
  .sl-utility-row {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 36px;
  }

  .sl-theme-btn {
    flex: 1;
    height: 36px;
    min-width: 44px;
    padding: 0;
    border-radius: 10px;
    background: var(--sb-utility-bg);
    border: 1px solid var(--color-surface-border);
    color: var(--local-muted);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    font-size: 0.78rem;
    font-weight: 600;
    transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease;
    overflow: hidden;
  }
  .sl-theme-btn:hover {
    background: var(--color-surface-hover);
    color: var(--local-cream);
  }
  .sl-theme-icon-slot {
    width: 42px;
    height: 34px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .sl-theme-text {
    white-space: nowrap;
    padding-right: 10px;
  }

  .sl-notif-wrap {
    flex-shrink: 0;
    transition: opacity 0.16s ease, width 0.2s ease;
  }
  .sl-aside-wrapper:not(.is-pinned) .sl-aside:not(:hover) .sl-notif-wrap {
    display: none;
  }

  /* Compact Membership / Upgrade Row (34px) */
  .sl-pro-badge {
    height: 34px;
    border-radius: 10px;
    background: var(--sb-pro-bg);
    border: 1px solid var(--sb-pro-bdr);
    display: flex;
    align-items: center;
    overflow: hidden;
    flex-shrink: 0;
  }
  .sl-pro-text {
    font-size: 0.76rem;
    font-weight: 700;
    color: var(--sb-pro-text);
    white-space: nowrap;
    padding-right: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex: 1;
    gap: 6px;
  }
  .sl-pro-pill {
    font-size: 0.6rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    padding: 2px 6px;
    border-radius: 999px;
    background: rgba(245, 158, 11, 0.16);
    color: var(--sb-pro-text);
  }

  .sl-upgrade {
    height: 36px;
    border-radius: 10px;
    background: linear-gradient(135deg, rgba(99, 102, 241, 0.14) 0%, rgba(14, 165, 233, 0.12) 100%);
    border: 1px solid var(--sb-active-bdr);
    display: flex;
    align-items: center;
    cursor: pointer;
    transition: background 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
    width: 100%;
    padding: 0;
    overflow: hidden;
    flex-shrink: 0;
  }
  .sl-upgrade:hover {
    border-color: var(--local-purple-l);
    transform: translateY(-1px);
  }
  .sl-upgrade-title {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--local-cream);
    white-space: nowrap;
  }

  /* User Profile Footer */
  .sl-user-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 5px 4px;
    margin-top: 2px;
    border-radius: 11px;
    transition: background 0.16s ease;
    min-width: 0;
  }
  .sl-user-row:hover {
    background: var(--color-surface-hover);
  }
  .sl-user-trigger {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1;
    min-width: 0;
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    text-align: left;
  }
  .sl-avatar {
    width: 34px;
    height: 34px;
    margin-left: 1px;
    border-radius: 10px;
    background: linear-gradient(135deg, #6366F1, #0EA5E9);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Outfit', sans-serif;
    font-weight: 800;
    font-size: 0.85rem;
    color: #FFFFFF;
    border: 1.5px solid var(--color-surface-border);
    overflow: hidden;
    flex-shrink: 0;
  }
  .sl-avatar img { width: 100%; height: 100%; object-fit: cover; }
  .sl-user-details { flex: 1; min-width: 0; }
  .sl-user-name {
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--local-cream);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.25;
  }
  .sl-user-email {
    font-size: 0.67rem;
    color: var(--local-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.25;
  }
  .sl-logout {
    background: transparent;
    border: 1px solid transparent;
    color: var(--local-muted);
    cursor: pointer;
    width: 30px;
    height: 30px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: color 0.16s, background 0.16s, border-color 0.16s;
  }
  .sl-logout:hover {
    color: #EF4444;
    background: rgba(239, 68, 68, 0.1);
    border-color: rgba(239, 68, 68, 0.22);
  }
  .sl-aside-wrapper:not(.is-pinned) .sl-aside:not(:hover) .sl-logout {
    display: none;
  }

  /* Main Area */
  .sl-main {
    flex: 1;
    height: 100%;
    overflow-y: auto;
    position: relative;
    min-width: 0;
  }

  /* Mobile Responsive Layout */
  @media (max-width: 767px) {
    .sl-root {
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
    }
    .sl-aside-wrapper {
      display: none;
    }
    .sl-mobile-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 58px;
      padding: 0 1rem;
      background: var(--color-surface);
      border-bottom: 1px solid var(--color-surface-border);
      flex-shrink: 0;
      z-index: 40;
    }
    .sl-mobile-bottom-nav {
      display: flex;
      align-items: center;
      justify-content: space-around;
      height: 62px;
      padding: 0 0.4rem;
      background: var(--color-surface);
      border-top: 1px solid var(--color-surface-border);
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 40;
      backdrop-filter: blur(12px);
    }
    .sl-mobile-nav-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 3px;
      color: var(--local-muted);
      font-size: 0.66rem;
      font-weight: 600;
      text-decoration: none;
      padding: 0.35rem 0.65rem;
      border-radius: 12px;
      min-height: 46px;
      min-width: 52px;
      transition: color 0.18s ease, background 0.18s ease;
    }
    .sl-mobile-nav-item.active {
      color: var(--sb-active-icon);
      background: var(--sb-active-bg);
      font-weight: 700;
    }
    .sl-main {
      padding-bottom: 4.5rem;
    }
  }

  @media (min-width: 768px) {
    .sl-mobile-header { display: none; }
    .sl-mobile-bottom-nav { display: none; }
  }
`;

export default function StudentUserLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const [theme, setTheme] = useState(() => localStorage.getItem('student_theme') || 'dark');
  const [isPinned, setIsPinned] = useState(() => localStorage.getItem('sidebar_pinned') === 'true');

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light');
      localStorage.setItem('theme', 'light');
    } else {
      document.documentElement.classList.remove('light');
      localStorage.setItem('theme', 'dark');
    }
  }, [theme]);

  const togglePin = () => {
    setIsPinned((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar_pinned', String(next));
      return next;
    });
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('student_theme', nextTheme);
    localStorage.setItem('theme', nextTheme);
    if (nextTheme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
  };

  useEffect(() => {
    const preventImageSave = (e) => {
      if (e.target.tagName === 'IMG') e.preventDefault();
    };
    const preventImageDrag = (e) => {
      if (e.target.tagName === 'IMG') e.preventDefault();
    };

    document.addEventListener('contextmenu', preventImageSave);
    document.addEventListener('dragstart', preventImageDrag);

    return () => {
      document.removeEventListener('contextmenu', preventImageSave);
      document.removeEventListener('dragstart', preventImageDrag);
    };
  }, []);

  const isTeacher = user?.role === 'teacher';
  const mobileNav = isTeacher ? TEACHER_MOBILE_NAV : STUDENT_NAV;
  const homeRoute = isTeacher ? '/courses' : '/student/dashboard';
  const profileRoute = isTeacher ? '/profile' : '/student/profile';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleUpgradeClick = () => {
    navigate(isTeacher ? '/premium' : '/student/premium');
  };

  const initial = user?.full_name?.[0]?.toUpperCase() ?? (isTeacher ? 'T' : 'S');

  const renderNavItem = ({ to, icon: Icon, label }) => (
    <NavLink
      key={to}
      to={to}
      end={to === '/courses' || to === '/student/dashboard'}
      className={({ isActive }) => `sl-nav-item${isActive ? ' active' : ''}`}
      title={label}
    >
      <span className="sl-icon-slot">
        <Icon size={18} strokeWidth={1.9} className="sl-nav-icon" />
      </span>
      <span className="sl-nav-label sl-hide-collapsed">{label}</span>
    </NavLink>
  );

  return (
    <>
      <style>{CSS}</style>
      <div className="sl-root">

        {/* ── Top Mobile Header (Mobile only) ── */}
        <header className="sl-mobile-header">
          <div className="flex items-center gap-2.5" onClick={() => navigate(homeRoute)} role="button" tabIndex={0}>
            <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
              <img src="/mentara-new.png" alt="Mentara Learning Logo" width="32" height="32" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="font-['Outfit'] font-extrabold text-sm text-[var(--local-cream)] leading-tight">Mentara Learning</span>
              <span className="text-[10px] font-bold text-[var(--local-cyan)] leading-tight">
                {isTeacher ? 'Teacher Workspace' : 'Cambridge Primary'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-[var(--sb-utility-bg)] border border-[var(--color-surface-border)] text-[var(--local-muted)] hover:text-[var(--local-cream)] transition-colors"
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? <Moon size={16} strokeWidth={1.9} /> : <Sun size={16} strokeWidth={1.9} />}
            </button>

            <NotificationBell variant="desktop" />

            <button
              type="button"
              onClick={() => navigate(profileRoute)}
              className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-500 flex items-center justify-center text-white font-extrabold text-xs border border-white/15 overflow-hidden"
              aria-label="Open Profile"
            >
              {user?.avatar_url ? <img src={user.avatar_url} alt="User Avatar" width="36" height="36" className="w-full h-full object-cover" /> : initial}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--local-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors"
              title="Log out"
              aria-label="Log out"
            >
              <LogOut size={16} strokeWidth={1.9} />
            </button>
          </div>
        </header>

        {/* ── Modern Precision Sidebar (Desktop only) ── */}
        <div className={`sl-aside-wrapper${isPinned ? ' is-pinned' : ''}`}>
          <aside className="sl-aside" aria-label="Sidebar Navigation">
            {/* Brand Header + Pin Toggle */}
            <div className="sl-logo">
              <div className="sl-logo-left" onClick={() => navigate(homeRoute)} role="button" tabIndex={0}>
                <div className="sl-logo-mark">
                  <img src="/mentara-new.png" alt="Mentara Learning" width="34" height="34" style={{ width: '34px', height: '34px', objectFit: 'contain' }} />
                </div>
                <div className="sl-logo-text-group sl-hide-collapsed">
                  <span className="sl-logo-text">Mentara Learning</span>
                  <span className="sl-logo-subtext">
                    {isTeacher ? 'Teacher Workspace' : 'Cambridge Primary'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="sl-pin-btn sl-hide-collapsed"
                onClick={togglePin}
                title={isPinned ? 'Collapse sidebar to rail' : 'Pin sidebar open'}
                aria-label={isPinned ? 'Collapse sidebar' : 'Pin sidebar'}
              >
                {isPinned ? <PanelLeftClose size={15} strokeWidth={1.9} /> : <PanelLeft size={15} strokeWidth={1.9} />}
              </button>
            </div>

            {/* Organized Scrollable Navigation */}
            <nav className="sl-nav" aria-label="Main Navigation">
              {isTeacher ? (
                <>
                  <div className="sl-nav-section-label">Workspace</div>
                  {TEACHER_NAV_PRIMARY.map(renderNavItem)}

                  <div className="sl-nav-section-label">Tools &amp; Studio</div>
                  {TEACHER_NAV_TOOLS.map(renderNavItem)}
                  <TeacherWhiteboard compact />
                </>
              ) : (
                <>
                  <div className="sl-nav-section-label">Learning</div>
                  {STUDENT_NAV.map(renderNavItem)}
                </>
              )}
            </nav>

            {/* Compact, Aligned Bottom Dock */}
            <div className="sl-bottom-dock">
              {/* Theme Switch + Notifications */}
              <div className="sl-utility-row">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="sl-theme-btn"
                  title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                  aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                >
                  <span className="sl-theme-icon-slot">
                    {theme === 'light' ? <Moon size={16} strokeWidth={1.9} /> : <Sun size={16} strokeWidth={1.9} />}
                  </span>
                  <span className="sl-theme-text sl-hide-collapsed">
                    {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
                  </span>
                </button>
                <div className="sl-notif-wrap">
                  <NotificationBell variant="desktop" />
                </div>
              </div>

              {/* Compact Membership Status / Upgrade CTA */}
              {user?.is_premium ? (
                <div className="sl-pro-badge" title="Premium Member">
                  <span className="sl-icon-slot" style={{ height: 32 }}>
                    <Crown size={15} strokeWidth={2} style={{ color: '#F59E0B' }} />
                  </span>
                  <span className="sl-pro-text sl-hide-collapsed">
                    <span>Premium</span>
                    <span className="sl-pro-pill">Active</span>
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  className="sl-upgrade"
                  onClick={handleUpgradeClick}
                  title="Upgrade to Pro"
                  aria-label="Upgrade to VIP Premium"
                >
                  <span className="sl-icon-slot" style={{ height: 34 }}>
                    <Crown size={16} strokeWidth={2} style={{ color: 'var(--local-purple-l)' }} />
                  </span>
                  <span className="sl-upgrade-title sl-hide-collapsed">Upgrade to Pro</span>
                </button>
              )}

              {/* User Account Row */}
              <div className="sl-user-row">
                <button
                  type="button"
                  className="sl-user-trigger"
                  onClick={() => navigate(profileRoute)}
                  title={user?.full_name || 'Account Profile'}
                >
                  <div className="sl-avatar">
                    {user?.avatar_url ? (
                      <img src={user.avatar_url} alt="User Avatar" width="34" height="34" />
                    ) : (
                      initial
                    )}
                  </div>
                  <div className="sl-user-details sl-hide-collapsed">
                    <div className="sl-user-name">{user?.full_name}</div>
                    <div className="sl-user-email">{user?.email}</div>
                  </div>
                </button>
                <button
                  type="button"
                  className="sl-logout sl-hide-collapsed"
                  onClick={handleLogout}
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut size={15} strokeWidth={1.9} />
                </button>
              </div>
            </div>
          </aside>
        </div>

        {/* ── Main Dashboard Content Area ── */}
        <main className="sl-main">
          <Outlet />
        </main>

        {/* ── Bottom Mobile Navigation Bar (Mobile only) ── */}
        <nav className="sl-mobile-bottom-nav">
          {mobileNav.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/courses' || to === '/student/dashboard'}
              className={({ isActive }) => `sl-mobile-nav-item${isActive ? ' active' : ''}`}
            >
              <Icon size={19} strokeWidth={1.9} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Floating Voice Tutor */}
        <VoiceTutor />
      </div>
    </>
  );
}
