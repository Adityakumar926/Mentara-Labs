import { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import {
  BookOpen, ChevronRight, Play, Eye, FileText, Sparkles, Image,
  Activity, GraduationCap, Video, CheckCircle, ArrowLeft, Clock,
  Trophy, Palette, Gamepad2, Map, Star, ArrowRight, Crown, Lock, Check,
  Search, SlidersHorizontal, PenTool, Users, HelpCircle, Wand2, Layers, X
} from 'lucide-react';
import { PageWrapper, Skeleton, Modal } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { studentApi } from '@/api/services';
import useAuthStore from '@/store/authStore';
import useIsLightTheme from '@/hooks/useIsLightTheme';
import toast from 'react-hot-toast';
import SEOHead from '@/components/shared/SEOHead';
import FeedbackWidget from '@/components/shared/FeedbackWidget';

const MuxPlayer = lazy(() => import('@mux/mux-player-react'));
const PdfViewerModal = lazy(() => import('@/components/shared/PdfViewerModal'));
const WorksheetCanvas = lazy(() => import('@/components/shared/WorksheetCanvas'));

const CSS = `
  
  .sd-root {
    --navy:     #080C16;
    --navy2:    #0E1424;
    --violet:   #8B5CF6;
    --violet-l: #A78BFA;
    --cyan:     #06B6D4;
    --cream:    #F4F6FC;
    --muted:    #94A3B8;
    --card-bg:  rgba(255, 255, 255, 0.03);
    --card-bdr: rgba(255, 255, 255, 0.08);

    font-family: 'Quicksand', sans-serif;
    color: var(--cream);
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
  }

  html.light .sd-root {
    --navy:     #F1F5F9;
    --navy2:    #FFFFFF;
    --violet:   #4F46E5;
    --violet-l: #4F46E5;
    --cyan:     #0284C7;
    --cream:    #0F172A;
    --muted:    #475569;
    --card-bg:  #FFFFFF;
    --card-bdr: #E2E8F0;
  }

  /* Hero Welcome Banner */
  .sd-hero-banner {
    position: relative;
    background: linear-gradient(125deg, #0E1424 0%, #111A36 55%, #171538 100%);
    border: 1px solid rgba(99, 102, 241, 0.22);
    border-radius: 26px;
    padding: 1.7rem 2.2rem;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.75rem;
    box-shadow: 0 12px 34px rgba(0, 0, 0, 0.28);
  }
  .sd-hero-banner::after {
    content: '';
    position: absolute;
    top: -60px;
    right: -40px;
    width: 280px;
    height: 280px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(99, 102, 241, 0.16) 0%, rgba(6, 182, 212, 0.06) 50%, transparent 72%);
    pointer-events: none;
  }

  html.light .sd-hero-banner {
    background: linear-gradient(125deg, #FFFFFF 0%, #F5F7FF 48%, #EEF2FF 82%, #F0F9FF 100%);
    border: 1.5px solid #E0E7FF;
    box-shadow: 0 10px 28px rgba(99, 102, 241, 0.07);
  }
  html.light .sd-hero-banner::after {
    background: radial-gradient(circle, rgba(99, 102, 241, 0.09) 0%, rgba(14, 165, 233, 0.05) 55%, transparent 72%);
  }

  .sd-hero-title {
    font-family: 'Outfit', sans-serif;
    font-size: clamp(1.85rem, 3vw, 2.3rem);
    font-weight: 900;
    letter-spacing: -0.025em;
    margin: 0;
    color: var(--cream);
    line-height: 1.15;
  }

  html.light .sd-hero-title {
    color: #1E1B4B;
  }

  .sd-hero-sub {
    font-size: 0.92rem;
    color: var(--muted);
    font-weight: 600;
    margin: 0.45rem 0 0;
    max-width: 540px;
    line-height: 1.55;
  }

  html.light .sd-hero-sub {
    color: #475569;
    font-weight: 600;
  }

  .sd-hero-btn {
    margin-top: 1.25rem;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1.6rem;
    border-radius: 50px;
    background: linear-gradient(135deg, #8B5CF6 0%, #6366F1 100%);
    color: #FFFFFF;
    font-weight: 800;
    font-size: 0.95rem;
    border: none;
    cursor: pointer;
    box-shadow: 0 8px 24px rgba(139, 92, 246, 0.4);
    transition: all 0.25s ease;
  }

  .sd-hero-btn:hover {
    transform: translateY(-2px) scale(1.04);
    box-shadow: 0 12px 30px rgba(139, 92, 246, 0.55);
  }

  /* Today's Quest Widget Card */
  .sd-quest-card {
    background: var(--navy2);
    border: 2px solid var(--card-bdr);
    border-radius: 24px;
    padding: 1.35rem 1.5rem;
    width: 270px;
    flex-shrink: 0;
    box-shadow: 0 10px 30px rgba(0,0,0,0.15);
  }

  html.light .sd-quest-card {
    background: #FFFFFF;
    border-color: rgba(255,255,255,0.8);
    box-shadow: 0 10px 30px rgba(0,0,0,0.06);
  }

  .sd-quest-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.9rem;
    font-weight: 800;
    color: var(--cream);
    margin-bottom: 0.75rem;
  }

  html.light .sd-quest-header {
    color: #1E1B4B;
  }

  .sd-quest-task {
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--muted);
    line-height: 1.4;
  }

  html.light .sd-quest-task {
    color: #475569;
  }

  .sd-quest-bar {
    height: 8px;
    background: rgba(255,255,255,0.1);
    border-radius: 50px;
    overflow: hidden;
    margin: 0.85rem 0 0.6rem;
  }

  html.light .sd-quest-bar {
    background: #E2E8F0;
  }

  .sd-quest-fill {
    height: 100%;
    background: linear-gradient(90deg, #10B981, #34D399);
    border-radius: 50px;
  }

  .sd-quest-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.78rem;
    font-weight: 800;
  }

  /* Dynamic 3D Subject Cards Grid */
  .sd-section-title {
    font-family: 'Outfit', sans-serif;
    font-size: 1.5rem;
    font-weight: 800;
    color: var(--cream);
    display: flex;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 1.25rem;
  }

  .sd-grid-3 {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 1.35rem;
  }

  .sd-zone-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
    gap: 1.25rem;
  }

  .sd-zone-card {
    position: relative;
    background: var(--navy2);
    border: 1.5px solid var(--card-bdr);
    border-radius: 22px;
    padding: 1.35rem 1.45rem;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 1rem;
    overflow: hidden;
    transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.22s ease, box-shadow 0.22s ease;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16);
  }
  .sd-zone-card:hover {
    transform: translateY(-4px);
    border-color: rgba(139, 92, 246, 0.42);
    box-shadow: 0 16px 34px rgba(0, 0, 0, 0.28);
  }
  html.light .sd-zone-card {
    background: #FFFFFF;
    border: 1.5px solid #E2E8F0;
    box-shadow: 0 5px 18px rgba(15, 23, 42, 0.045);
  }
  html.light .sd-zone-card:hover {
    border-color: #C7D2FE;
    background: #FAFBFF;
    box-shadow: 0 14px 30px rgba(79, 70, 229, 0.1);
  }
  .sd-zone-desc {
    font-size: 0.84rem;
    color: var(--muted);
    font-weight: 500;
    line-height: 1.58;
    margin: 0;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .sd-zone-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding-top: 0.85rem;
    border-top: 1px solid var(--card-bdr);
  }
  html.light .sd-zone-footer {
    border-top-color: #F1F5F9;
  }
  .sd-zone-cta {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.46rem 0.95rem;
    border-radius: 999px;
    font-size: 0.78rem;
    font-weight: 800;
    color: #FFFFFF;
    border: none;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
    transition: transform 0.18s ease, filter 0.18s ease;
  }
  .sd-zone-card:hover .sd-zone-cta {
    transform: translateX(2px);
    filter: brightness(1.06);
  }

  .sd-subject-card {
    background: var(--navy2);
    border: 2px solid var(--card-bdr);
    border-radius: 28px;
    padding: 1.6rem;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
    box-shadow: 0 6px 20px rgba(0,0,0,0.06);
    min-height: 170px;
  }

  .sd-subject-card:hover {
    transform: translateY(-6px) scale(1.02);
    box-shadow: 0 16px 35px rgba(139, 92, 246, 0.2);
  }

  html.light .sd-subject-card {
    background: #FFFFFF;
    border: 1.5px solid #E2E8F0;
    box-shadow: 0 6px 22px rgba(15, 23, 42, 0.05);
  }

  html.light .sd-subject-card:hover {
    border-color: #C7D2FE;
    box-shadow: 0 16px 34px rgba(79, 70, 229, 0.12);
  }

  .sd-subject-card.active {
    background: linear-gradient(135deg, rgba(139, 92, 246, 0.15) 0%, rgba(6, 182, 212, 0.1) 100%);
    border-color: var(--violet);
    box-shadow: 0 16px 35px rgba(139, 92, 246, 0.25);
  }

  .sd-subject-icon {
    width: 80px;
    height: 80px;
    border-radius: 22px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 2.2rem;
    flex-shrink: 0;
    transition: transform 0.3s ease;
  }

  .sd-subject-card:hover .sd-subject-icon {
    transform: scale(1.04);
  }

  .sd-subj-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.65rem 1.2rem;
    border-radius: 50px;
    font-size: 0.85rem;
    font-weight: 800;
    color: #fff;
    border: none;
    cursor: pointer;
    width: fit-content;
    margin-top: 1rem;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    transition: transform 0.2s ease;
  }

  /* Topic Sidebar & Resource Panel */
  .sd-dashboard-layout {
    display: grid;
    grid-template-columns: 280px 1fr;
    gap: 1.5rem;
    align-items: start;
  }

  @media (max-width: 920px) {
    .sd-dashboard-layout { grid-template-columns: 1fr; }
  }

  .sd-topic-item {
    background: var(--card-bg);
    border: 1.5px solid var(--card-bdr);
    border-radius: 18px;
    padding: 0.9rem 1.1rem;
    cursor: pointer;
    transition: all 0.25s ease;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.6rem;
  }

  .sd-topic-item:hover {
    background: rgba(255, 255, 255, 0.05);
    border-color: var(--violet);
    transform: translateX(3px);
  }

  .sd-topic-item.active {
    border-color: var(--violet);
    background: linear-gradient(90deg, rgba(139, 92, 246, 0.18) 0%, transparent 100%);
    box-shadow: 0 4px 15px rgba(139, 92, 246, 0.15);
  }

  .sd-arena-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.85rem;
    padding-bottom: 1.1rem;
    margin-bottom: 1.15rem;
    border-bottom: 1px solid var(--card-bdr);
  }
  html.light .sd-arena-header {
    border-bottom-color: #F1F5F9;
  }

  .sd-tabs-bar {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 4px;
    background: rgba(255, 255, 255, 0.035);
    border: 1px solid rgba(255, 255, 255, 0.07);
    border-radius: 14px;
    align-items: center;
    max-width: 100%;
  }

  html.light .sd-tabs-bar {
    background: #F1F5F9;
    border: 1px solid #E2E8F0;
  }

  .sd-tab-btn {
    flex: 0 0 auto;
    padding: 0.5rem 0.95rem;
    border-radius: 10px;
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--muted);
    background: transparent;
    border: 1px solid transparent;
    cursor: pointer;
    transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    white-space: nowrap;
  }

  .sd-tab-btn:hover {
    color: var(--cream);
    background: rgba(255, 255, 255, 0.055);
  }

  html.light .sd-tab-btn {
    color: #475569;
  }

  html.light .sd-tab-btn:hover {
    color: #0F172A;
    background: rgba(255, 255, 255, 0.7);
  }

  .sd-tab-btn.active {
    color: #F8FAFC;
    background: linear-gradient(135deg, rgba(99, 102, 241, 0.28) 0%, rgba(14, 165, 233, 0.2) 100%);
    border-color: rgba(129, 140, 248, 0.38);
    box-shadow: 0 2px 10px rgba(99, 102, 241, 0.22);
    font-weight: 800;
  }

  html.light .sd-tab-btn.active,
  html.light .sd-tab-btn.active:hover {
    color: #3730A3;
    background: #FFFFFF;
    border-color: #C7D2FE;
    box-shadow: 0 2px 8px rgba(79, 70, 229, 0.12);
  }

  .sd-resource-card {
    background: var(--card-bg);
    border: 1.5px solid var(--card-bdr);
    border-radius: 18px;
    padding: 1rem 1.25rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    transition: all 0.22s ease;
    margin-bottom: 0.75rem;
  }
  .sd-resource-card:last-child {
    margin-bottom: 0;
  }

  .sd-resource-card:hover {
    border-color: rgba(139, 92, 246, 0.35);
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(139, 92, 246, 0.12);
  }

  html.light .sd-resource-card {
    background: #FFFFFF;
    border-color: #E2E8F0;
    box-shadow: 0 3px 12px rgba(15, 23, 42, 0.03);
  }

  html.light .sd-resource-card:hover {
    background: #FAFBFF;
    border-color: #C7D2FE;
    box-shadow: 0 10px 26px rgba(79, 70, 229, 0.09);
  }

  .sd-res-icon-wrapper {
    width: 48px;
    height: 48px;
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    font-size: 1.4rem;
  }

  /* Bottom Superstar Banner */
  .sd-superstar-banner {
    background: linear-gradient(135deg, rgba(245,158,11,0.14) 0%, rgba(139,92,246,0.15) 50%, rgba(6,182,212,0.14) 100%);
    border: 2px solid rgba(245,158,11,0.3);
    border-radius: 28px;
    padding: 1.4rem 2rem;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 1.75rem;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  }

  html.light .sd-superstar-banner {
    background: linear-gradient(125deg, #FFFBEB 0%, #FFFFFF 52%, #EEF2FF 100%);
    border: 1.5px solid #FDE68A;
    box-shadow: 0 10px 28px rgba(245, 158, 11, 0.1);
  }

  .sd-resource-card.highlighted-voice-item {
    border-color: #00D4FF !important;
    box-shadow: 0 0 20px rgba(0, 212, 255, 0.45) !important;
    background: rgba(0, 212, 255, 0.08) !important;
    transform: scale(1.02);
    transition: all 0.3s ease;
    animation: voiceHighlightPulse 1.5s infinite alternate;
  }
  @keyframes voiceHighlightPulse {
    from {
      box-shadow: 0 0 10px rgba(0, 212, 255, 0.2);
    }
    to {
      box-shadow: 0 0 22px rgba(0, 212, 255, 0.6);
    }
  }

  /* Teacher Filter System Bar — Single-Row Segmented Control */
  .sd-teacher-toolbar {
    background: var(--navy2);
    border: 1px solid var(--card-bdr);
    border-radius: 18px;
    padding: 0.55rem 0.7rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.14);
  }
  html.light .sd-teacher-toolbar {
    background: #FFFFFF;
    border: 1px solid #E2E8F0;
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
  }
  .sd-stage-controls {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
    min-width: 0;
  }
  .sd-stage-segment {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 3px;
    padding: 4px;
    border-radius: 13px;
    background: rgba(255, 255, 255, 0.035);
    border: 1px solid rgba(255, 255, 255, 0.06);
  }
  html.light .sd-stage-segment {
    background: #F1F5F9;
    border-color: #E2E8F0;
  }
  .sd-seg-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.42rem 0.85rem;
    border-radius: 9px;
    font-size: 0.8rem;
    font-weight: 700;
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    transition: background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
    white-space: nowrap;
  }
  .sd-seg-btn:hover {
    color: var(--cream);
    background: rgba(255, 255, 255, 0.05);
  }
  html.light .sd-seg-btn {
    color: #475569;
  }
  html.light .sd-seg-btn:hover {
    color: #0F172A;
    background: rgba(255, 255, 255, 0.65);
  }
  .sd-seg-btn.active {
    background: linear-gradient(135deg, rgba(99, 102, 241, 0.24) 0%, rgba(14, 165, 233, 0.18) 100%);
    border-color: rgba(129, 140, 248, 0.35);
    color: #F8FAFC;
    box-shadow: 0 2px 10px rgba(99, 102, 241, 0.2);
  }
  html.light .sd-seg-btn.active {
    background: #FFFFFF;
    border-color: #C7D2FE;
    color: #3730A3;
    box-shadow: 0 2px 8px rgba(79, 70, 229, 0.12);
  }
  .sd-seg-divider {
    width: 1px;
    height: 18px;
    background: var(--card-bdr);
    margin: 0 2px;
    flex-shrink: 0;
  }
  .sd-seg-btn.zone.active {
    background: linear-gradient(135deg, rgba(245, 158, 11, 0.22) 0%, rgba(236, 72, 153, 0.18) 100%);
    border-color: rgba(251, 191, 36, 0.38);
    color: #FDE68A;
    box-shadow: 0 2px 10px rgba(245, 158, 11, 0.18);
  }
  html.light .sd-seg-btn.zone.active {
    background: #FFFBEB;
    border-color: #FDE68A;
    color: #B45309;
    box-shadow: 0 2px 8px rgba(245, 158, 11, 0.12);
  }
  .sd-tf-right {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex: 1 1 220px;
    justify-content: flex-end;
    min-width: 0;
  }
  .sd-tf-search-wrap {
    position: relative;
    flex: 1;
    min-width: 180px;
    max-width: 280px;
  }
  .sd-tf-search {
    width: 100%;
    height: 38px;
    padding: 0 2rem 0 2.2rem;
    border-radius: 11px;
    background: rgba(255, 255, 255, 0.035);
    border: 1px solid var(--card-bdr);
    color: var(--cream);
    font-family: inherit;
    font-size: 0.82rem;
    font-weight: 600;
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
  }
  html.light .sd-tf-search {
    background: #F8FAFC;
    border-color: #E2E8F0;
    color: #0F172A;
  }
  .sd-tf-search::placeholder { color: var(--muted); font-weight: 500; }
  html.light .sd-tf-search::placeholder { color: #64748B; }
  .sd-tf-search:focus {
    border-color: var(--violet);
    box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.16);
  }
  html.light .sd-tf-search:focus {
    background: #FFFFFF;
    border-color: #6366F1;
    box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.12);
  }
  .sd-tf-select {
    height: 38px;
    padding: 0 0.8rem;
    border-radius: 11px;
    background: rgba(255, 255, 255, 0.035);
    border: 1px solid var(--card-bdr);
    color: var(--cream);
    font-family: inherit;
    font-size: 0.8rem;
    font-weight: 700;
    outline: none;
    cursor: pointer;
  }
  html.light .sd-tf-select { background: #F8FAFC; border-color: #E2E8F0; color: #0F172A; }
  .sd-tf-select option { background: #0E1424; color: #F4F6FC; }
  html.light .sd-tf-select option { background: #FFFFFF; color: #0F172A; }

  .sd-teacher-quickbar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.55rem;
    margin-top: 1.1rem;
  }
  .sd-tq-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.54rem 1.05rem;
    border-radius: 999px;
    font-size: 0.8rem;
    font-weight: 800;
    border: 1.5px solid rgba(139, 92, 246, 0.35);
    background: rgba(139, 92, 246, 0.14);
    color: var(--cream);
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .sd-tq-btn:hover {
    transform: translateY(-2px);
    background: linear-gradient(135deg, #8B5CF6 0%, #06B6D4 100%);
    border-color: transparent;
    color: #FFFFFF;
    box-shadow: 0 8px 20px rgba(139, 92, 246, 0.35);
  }
  html.light .sd-tq-btn {
    background: #FFFFFF;
    border: 1.5px solid #E0E7FF;
    color: #1E293B;
    box-shadow: 0 2px 8px rgba(79, 70, 229, 0.06);
  }
  html.light .sd-tq-btn svg {
    color: #4F46E5;
  }
  html.light .sd-tq-btn:hover {
    background: linear-gradient(135deg, #4F46E5 0%, #0EA5E9 100%);
    border-color: transparent;
    color: #FFFFFF;
    box-shadow: 0 8px 20px rgba(79, 70, 229, 0.25);
  }
  html.light .sd-tq-btn:hover svg {
    color: #FFFFFF;
  }

  /* ── MODERN FULL-PAGE DRILL-DOWN NAVIGATION & CARDS ── */
  .sd-drill-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
    border-radius: 20px;
    background: var(--navy2);
    border: 1.5px solid var(--card-bdr);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
  }
  html.light .sd-drill-topbar {
    background: #FFFFFF;
    border-color: #E2E8F0;
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
  }
  .sd-back-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.5rem 1.05rem;
    border-radius: 999px;
    background: linear-gradient(135deg, rgba(139, 92, 246, 0.16) 0%, rgba(6, 182, 212, 0.14) 100%);
    border: 1.5px solid rgba(139, 92, 246, 0.35);
    color: var(--cream);
    font-family: 'Outfit', sans-serif;
    font-size: 0.84rem;
    font-weight: 800;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  html.light .sd-back-pill {
    background: #EEF2FF;
    border-color: #C7D2FE;
    color: #3730A3;
  }
  .sd-back-pill:hover {
    background: linear-gradient(135deg, #8B5CF6 0%, #06B6D4 100%);
    border-color: transparent;
    color: #FFFFFF;
    transform: translateX(-2px);
    box-shadow: 0 6px 18px rgba(139, 92, 246, 0.32);
  }
  html.light .sd-back-pill:hover {
    background: linear-gradient(135deg, #4F46E5 0%, #0EA5E9 100%);
    border-color: transparent;
    color: #FFFFFF;
    box-shadow: 0 6px 16px rgba(79, 70, 229, 0.26);
  }
  .sd-breadcrumbs {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.35rem;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--muted);
  }
  .sd-crumb-btn {
    background: transparent;
    border: none;
    padding: 0.25rem 0.55rem;
    border-radius: 8px;
    color: var(--muted);
    font-family: inherit;
    font-size: 0.8rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .sd-crumb-btn:hover {
    color: var(--cream);
    background: var(--card-bg);
  }
  html.light .sd-crumb-btn:hover {
    color: #0F172A;
    background: #F1F5F9;
  }
  .sd-crumb-current {
    color: var(--cream);
    font-weight: 800;
    padding: 0.25rem 0.7rem;
    border-radius: 999px;
    background: rgba(139, 92, 246, 0.14);
    border: 1px solid rgba(139, 92, 246, 0.28);
  }
  html.light .sd-crumb-current {
    background: #EEF2FF;
    border-color: #C7D2FE;
    color: #3730A3;
  }

  /* Focus Banner for Subject / Strand / Topic full-page screens */
  .sd-focus-banner {
    position: relative;
    background: var(--navy2);
    border: 2px solid var(--card-bdr);
    border-radius: 28px;
    padding: 1.75rem 2rem;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.5rem;
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.14);
  }
  html.light .sd-focus-banner {
    background: #FFFFFF;
    border-width: 1.5px;
    box-shadow: 0 10px 30px rgba(15, 23, 42, 0.05);
  }
  .sd-focus-title {
    font-family: 'Outfit', sans-serif;
    font-size: clamp(1.55rem, 2.8vw, 2.2rem);
    font-weight: 900;
    letter-spacing: -0.025em;
    color: var(--cream);
    margin: 0.35rem 0 0.4rem;
    line-height: 1.15;
  }
  html.light .sd-focus-title {
    color: #1E1B4B;
  }
  .sd-focus-sub {
    font-size: 0.92rem;
    color: var(--muted);
    font-weight: 600;
    margin: 0;
    max-width: 620px;
    line-height: 1.5;
  }

  /* Modern Full-Page Selection Cards Grid (Strands & Sub-strands) */
  .sd-drill-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
    gap: 1.15rem;
  }
  .sd-drill-card {
    position: relative;
    background: var(--navy2);
    border: 2px solid var(--card-bdr);
    border-radius: 24px;
    padding: 1.35rem 1.45rem;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 0.95rem;
    min-height: 132px;
    transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.08);
    text-align: left;
    overflow: hidden;
  }
  html.light .sd-drill-card {
    background: #FFFFFF;
    border: 1.5px solid #E2E8F0;
    box-shadow: 0 5px 18px rgba(15, 23, 42, 0.045);
  }
  .sd-drill-card:hover {
    border-color: var(--violet);
    transform: translateY(-4px);
    box-shadow: 0 16px 34px rgba(139, 92, 246, 0.2);
  }
  html.light .sd-drill-card:hover {
    border-color: #818CF8;
    background: #FAFBFF;
    box-shadow: 0 14px 30px rgba(79, 70, 229, 0.12);
  }
  .sd-drill-num {
    width: 40px;
    height: 40px;
    border-radius: 14px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-family: 'Outfit', sans-serif;
    font-size: 0.95rem;
    font-weight: 900;
    flex-shrink: 0;
  }
  .sd-drill-card-title {
    font-family: 'Outfit', sans-serif;
    font-size: 1.12rem;
    font-weight: 800;
    color: var(--cream);
    line-height: 1.3;
    margin: 0;
  }
  .sd-drill-card-desc {
    font-size: 0.8rem;
    color: var(--muted);
    font-weight: 600;
    line-height: 1.45;
    margin: 0.35rem 0 0;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .sd-drill-card-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--card-bdr);
  }
  html.light .sd-drill-card-footer {
    border-top-color: #F1F5F9;
  }

  /* Mobile Responsiveness for Student Dashboard */
  @media (max-width: 767px) {
    .sd-root {
      gap: 1.25rem;
    }
    .sd-hero-banner {
      flex-direction: column;
      align-items: stretch;
      padding: 1.25rem 1rem;
      border-radius: 24px;
      gap: 1.25rem;
    }
    .sd-hero-title {
      font-size: 1.6rem;
      word-break: break-word;
      overflow-wrap: anywhere;
    }
    .sd-hero-sub {
      font-size: 0.85rem;
      max-width: 100%;
    }
    .sd-hero-banner > div:last-child {
      width: 150px !important;
      height: 150px !important;
      margin: 0 auto;
    }
    .sd-quest-card {
      width: 100%;
      padding: 1rem;
      border-radius: 20px;
    }
    .sd-grid-3, .sd-zone-grid {
      grid-template-columns: 1fr;
      gap: 1rem;
    }
    .sd-subject-card {
      padding: 1.25rem;
      border-radius: 22px;
      min-height: auto;
    }
    .sd-superstar-banner {
      flex-direction: column;
      text-align: center;
      align-items: center;
      gap: 1rem;
      padding: 1.25rem 1rem;
      border-radius: 22px;
    }
    .sd-superstar-banner > div {
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 0.75rem;
    }
    .sd-superstar-banner > div > div:first-child {
      width: 90px !important;
      height: 90px !important;
      margin: 0 auto;
    }
    .sd-superstar-banner .sd-superstar-title {
      font-size: 1.3rem !important;
    }
    .sd-superstar-banner .sd-superstar-sub {
      font-size: 0.88rem !important;
    }
    .sd-tabs-bar {
      overflow-x: auto;
      flex-wrap: nowrap;
      padding: 0.25rem;
      -webkit-overflow-scrolling: touch;
    }
    .sd-tab-btn {
      min-width: 110px;
      padding: 0.5rem 0.85rem;
      font-size: 0.8rem;
    }
    .sd-resource-card {
      padding: 0.85rem 1rem;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.75rem;
    }
    .sd-resource-card > div:last-child {
      width: 100%;
      display: flex;
      justify-content: flex-end;
    }
  }
`;

const getSubjectStyle = (name, isLight = false) => {
  const n = (name || '').toLowerCase();
  if (n.includes('science')) {
    return isLight
      ? { iconBg: '#ECFDF5', lightBanner: 'linear-gradient(125deg, #ECFDF5 0%, #FFFFFF 65%)', borderLight: '#A7F3D0', color: '#047857', avatar: '🧪', btnBg: 'linear-gradient(135deg, #10B981, #059669)', bar: 'linear-gradient(90deg, #10B981, #34D399)' }
      : { iconBg: 'rgba(16, 185, 129, 0.18)', color: '#10B981', avatar: '🧪', btnBg: '#10B981', bar: '#10B981' };
  }
  if (n.includes('math') || n.includes('arithmetic')) {
    return isLight
      ? { iconBg: '#FFFBEB', lightBanner: 'linear-gradient(125deg, #FFFBEB 0%, #FFFFFF 65%)', borderLight: '#FDE68A', color: '#B45309', avatar: '🧮', btnBg: 'linear-gradient(135deg, #F59E0B, #EA580C)', bar: 'linear-gradient(90deg, #F59E0B, #FBBF24)' }
      : { iconBg: 'rgba(245, 158, 11, 0.18)', color: '#F59E0B', avatar: '🧮', btnBg: '#F59E0B', bar: '#F59E0B' };
  }
  if (n.includes('global') || n.includes('perspective')) {
    return isLight
      ? { iconBg: '#F5F3FF', lightBanner: 'linear-gradient(125deg, #F5F3FF 0%, #FFFFFF 65%)', borderLight: '#DDD6FE', color: '#6D28D9', avatar: '🌍', btnBg: 'linear-gradient(135deg, #7C3AED, #A855F7)', bar: 'linear-gradient(90deg, #7C3AED, #A855F7)' }
      : { iconBg: 'rgba(139, 92, 246, 0.18)', color: '#C084FC', avatar: '🌍', btnBg: '#A855F7', bar: '#A855F7' };
  }
  if (n.includes('active')) {
    return isLight
      ? { iconBg: '#FFFBEB', lightBanner: 'linear-gradient(125deg, #FFFBEB 0%, #FFFFFF 65%)', borderLight: '#FDE68A', color: '#B45309', avatar: '⚡', btnBg: 'linear-gradient(135deg, #F59E0B, #D97706)', bar: '#F59E0B' }
      : { iconBg: 'rgba(245, 158, 11, 0.18)', color: '#F59E0B', avatar: '⚡', btnBg: '#F59E0B', bar: '#F59E0B' };
  }
  if (n.includes('assessment')) {
    return isLight
      ? { iconBg: '#FEF2F2', lightBanner: 'linear-gradient(125deg, #FEF2F2 0%, #FFFFFF 65%)', borderLight: '#FECACA', color: '#DC2626', avatar: '🎯', btnBg: 'linear-gradient(135deg, #EF4444, #DC2626)', bar: '#EF4444' }
      : { iconBg: 'rgba(239, 68, 68, 0.18)', color: '#F87171', avatar: '🎯', btnBg: '#EF4444', bar: '#EF4444' };
  }
  if (n.includes('language')) {
    return isLight
      ? { iconBg: '#FDF2F8', lightBanner: 'linear-gradient(125deg, #FDF2F8 0%, #FFFFFF 65%)', borderLight: '#FBCFE8', color: '#BE185D', avatar: '🗣️', btnBg: 'linear-gradient(135deg, #EC4899, #DB2777)', bar: '#EC4899' }
      : { iconBg: 'rgba(236, 72, 153, 0.18)', color: '#F472B6', avatar: '🗣️', btnBg: '#EC4899', bar: '#EC4899' };
  }
  if (n.includes('differentiation')) {
    return isLight
      ? { iconBg: '#ECFEFF', lightBanner: 'linear-gradient(125deg, #ECFEFF 0%, #FFFFFF 65%)', borderLight: '#A5F3FC', color: '#0E7490', avatar: '🧩', btnBg: 'linear-gradient(135deg, #06B6D4, #0284C7)', bar: '#06B6D4' }
      : { iconBg: 'rgba(6, 182, 212, 0.18)', color: '#22D3EE', avatar: '🧩', btnBg: '#06B6D4', bar: '#06B6D4' };
  }
  if (n.includes('question')) {
    return isLight
      ? { iconBg: '#EEF2FF', lightBanner: 'linear-gradient(125deg, #EEF2FF 0%, #FFFFFF 65%)', borderLight: '#C7D2FE', color: '#4338CA', avatar: '❓', btnBg: 'linear-gradient(135deg, #6366F1, #4F46E5)', bar: '#6366F1' }
      : { iconBg: 'rgba(99, 102, 241, 0.18)', color: '#818CF8', avatar: '❓', btnBg: '#6366F1', bar: '#6366F1' };
  }
  if (n.includes('metacognition')) {
    return isLight
      ? { iconBg: '#FAF5FF', lightBanner: 'linear-gradient(125deg, #FAF5FF 0%, #FFFFFF 65%)', borderLight: '#E9D5FF', color: '#7E22CE', avatar: '🧠', btnBg: 'linear-gradient(135deg, #9333EA, #7C3AED)', bar: '#9333EA' }
      : { iconBg: 'rgba(168, 85, 247, 0.18)', color: '#C084FC', avatar: '🧠', btnBg: '#9333EA', bar: '#9333EA' };
  }
  if (n.includes('life') || n.includes('awareness')) {
    return isLight
      ? { iconBg: '#ECFDF5', lightBanner: 'linear-gradient(125deg, #ECFDF5 0%, #FFFFFF 65%)', borderLight: '#A7F3D0', color: '#047857', avatar: '🚀', btnBg: 'linear-gradient(135deg, #10B981, #059669)', bar: '#10B981' }
      : { iconBg: 'rgba(16, 185, 129, 0.18)', color: '#34D399', avatar: '🚀', btnBg: '#10B981', bar: '#10B981' };
  }
  return isLight
    ? { iconBg: '#EEF2FF', lightBanner: 'linear-gradient(125deg, #EEF2FF 0%, #FFFFFF 65%)', borderLight: '#C7D2FE', color: '#4F46E5', avatar: '📖', btnBg: 'linear-gradient(135deg, #6366F1, #7C3AED)', bar: 'linear-gradient(90deg, #6366F1, #8B5CF6)' }
    : { iconBg: 'rgba(139, 92, 246, 0.18)', color: '#A78BFA', avatar: '📖', btnBg: '#8B5CF6', bar: '#8B5CF6' };
};

function SafeLottie({ src, style, fallbackIcon, lazy = false }) {
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isVisible, setIsVisible] = useState(!lazy);
  const containerRef = useRef(null);

  // Reset error/retry state whenever animation source changes
  useEffect(() => {
    setHasError(false);
    setRetryCount(0);
  }, [src]);

  useEffect(() => {
    if (!lazy) {
      setIsVisible(true);
      return;
    }
    if (isVisible) return;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setIsVisible(true);
      return;
    }

    const scrollRoot = document.querySelector('.sl-main') || null;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { root: scrollRoot, rootMargin: '250px' }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    // Safety fallback so a remount during AnimatePresence can never stay stuck on emoji
    const fallbackTimer = setTimeout(() => {
      setIsVisible(true);
      observer.disconnect();
    }, 600);

    return () => {
      clearTimeout(fallbackTimer);
      observer.disconnect();
    };
  }, [lazy, isVisible]);

  const handleLottieError = () => {
    if (retryCount < 2) {
      setTimeout(() => {
        setRetryCount((c) => c + 1);
      }, 300);
    } else {
      setHasError(true);
    }
  };

  if (hasError || !src) {
    return (
      <div ref={containerRef} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', ...style }}>
        {fallbackIcon || <GraduationCap size={40} color="var(--violet-l)" />}
      </div>
    );
  }

  return (
    <div ref={containerRef} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', ...style }}>
      {isVisible ? (
        <DotLottieReact
          key={`${src}-${retryCount}`}
          src={src}
          loop
          autoplay
          style={{ width: '100%', height: '100%', ...style }}
          onError={handleLottieError}
        />
      ) : (
        fallbackIcon || <GraduationCap size={40} color="var(--violet-l)" />
      )}
    </div>
  );
}

const renderEmptyState = (type, isLight = false) => {
  const meta = {
    notes: { icon: '📖', title: 'Study Storybook Arena', sub: 'Illustrated reading books and video adventures will appear here.' },
    simulators: { icon: '🎮', title: '3D Simulation Lab', sub: 'Interactive 3D simulators and games are currently being calibrated.' },
    worksheets: { icon: '🎨', title: 'Coloring Sheet Canvas', sub: 'Interactive coloring sheets and printable worksheets will appear here.' },
    exams: { icon: '🏆', title: 'Checkpoint Quest Arena', sub: 'Fun mini-checkpoints and challenge quests are coming soon for this lesson.' },
  }[type] || { icon: '✨', title: 'Content Arena', sub: 'Check back soon for new learning resources.' };

  return (
    <div style={{
      textAlign: 'center',
      padding: '3rem 1.5rem',
      borderRadius: '20px',
      background: isLight ? '#F8FAFC' : 'rgba(255, 255, 255, 0.015)',
      border: isLight ? '1.5px dashed #CBD5E1' : '1px dashed rgba(255, 255, 255, 0.08)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.75rem'
    }}>
      <div style={{
        width: '56px',
        height: '56px',
        borderRadius: '18px',
        background: isLight ? '#EEF2FF' : 'linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(139, 92, 246, 0.15) 100%)',
        border: isLight ? '1px solid #C7D2FE' : 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '1.75rem',
        boxShadow: isLight ? '0 4px 12px rgba(79, 70, 229, 0.08)' : '0 4px 15px rgba(99, 102, 241, 0.15)'
      }}>
        {meta.icon}
      </div>
      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--cream)', fontFamily: 'Outfit, sans-serif' }}>
        {meta.title}
      </div>
      <p style={{ fontSize: '0.85rem', color: 'var(--muted)', fontWeight: 600, maxWidth: '360px', margin: 0, lineHeight: 1.45 }}>
        {meta.sub}
      </p>
    </div>
  );
};

export default function StudentDashboardPage() {
  const navigate = useNavigate();
  const isLight = useIsLightTheme();
  const { user } = useAuthStore();
  const isTeacher = user?.role === 'teacher';
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [activeTab, setActiveTab] = useState('exams');
  const [pendingVoiceAction, setPendingVoiceAction] = useState(null);
  const [highlightedItemId, setHighlightedItemId] = useState(null);

  // Teacher-only filter state (Curriculum + Stage/Zone + Live Search)
  const [teacherCurrFilter, setTeacherCurrFilter] = useState('ALL');
  const [teacherStageFilter, setTeacherStageFilter] = useState('INIT');
  const [teacherSearch, setTeacherSearch] = useState('');

  const [pdfUrl, setPdfUrl] = useState(null);
  const [videoToken, setVideoToken] = useState(null);
  const [selectedVideoContent, setSelectedVideoContent] = useState(null);
  const [activeSimulation, setActiveSimulation] = useState(null);
  const [voiceLauncherItem, setVoiceLauncherItem] = useState(null);
  const [premiumModalContent, setPremiumModalContent] = useState(null);
  const [attemptedExamIds, setAttemptedExamIds] = useState(new Set());

  useEffect(() => {
    studentApi.getAllResults()
      .then((res) => {
        const list = res?.data?.data ?? res?.data ?? res ?? [];
        if (Array.isArray(list)) {
          const ids = new Set(list.map((r) => r.exam_id).filter(Boolean));
          setAttemptedExamIds(ids);
        }
      })
      .catch(() => {});
  }, []);

  const { data: profileRes } = useApi(studentApi.getProfile);
  const profile = profileRes?.data ?? profileRes;
  const rawStage = profile?.class_name || user?.class_name || user?.stage || profile?.stage;
  const stageName = typeof rawStage === 'object' && rawStage !== null ? (rawStage.name || rawStage.title || '') : String(rawStage || '');

  const curriculumId = user?.curriculum_id;

  // Teacher full hierarchy fetch (for dynamic Curriculum & Stage/Zone filter system)
  const { data: teacherHierarchyRes, loading: loadingTeacherHierarchy } = useApi(
    () => (isTeacher ? studentApi.getHierarchy() : null),
    null,
    [isTeacher]
  );

  const teacherCurriculums = useMemo(() => {
    const raw = teacherHierarchyRes?.data ?? teacherHierarchyRes;
    return Array.isArray(raw) ? raw : [];
  }, [teacherHierarchyRes]);

  const teacherStages = useMemo(() => {
    if (!isTeacher) return [];
    const filteredCurrs = teacherCurrFilter === 'ALL'
      ? teacherCurriculums
      : teacherCurriculums.filter((c) => c.id === teacherCurrFilter);
    const list = filteredCurrs.flatMap((c) =>
      (c.classes || []).map((cls) => ({
        ...cls,
        curriculum_id: cls.curriculum_id || c.id,
        curriculum_name: cls.curriculum_name || c.name,
      }))
    );
    return [...list].sort((a, b) => {
      const aIsZone = a.name?.toLowerCase().includes('teacher') || a.name?.toLowerCase().includes('zone');
      const bIsZone = b.name?.toLowerCase().includes('teacher') || b.name?.toLowerCase().includes('zone');
      if (aIsZone && !bIsZone) return 1;
      if (!aIsZone && bIsZone) return -1;
      return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
    });
  }, [isTeacher, teacherCurriculums, teacherCurrFilter]);

  // Default teacher stage filter to their enrolled stage (or first academic stage) once hierarchy loads
  useEffect(() => {
    if (!isTeacher || teacherStages.length === 0) return;
    if (teacherStageFilter === 'INIT') {
      const enrolled = user?.class_id && teacherStages.find((s) => s.id === user.class_id);
      if (enrolled) {
        setTeacherStageFilter(enrolled.id);
      } else {
        const firstAcademic = teacherStages.find(
          (s) => !s.name?.toLowerCase().includes('teacher') && !s.name?.toLowerCase().includes('zone')
        );
        setTeacherStageFilter(firstAcademic ? firstAcademic.id : teacherStages[0].id);
      }
    } else if (teacherStageFilter !== 'ALL' && !teacherStages.some((s) => s.id === teacherStageFilter)) {
      setTeacherStageFilter(teacherStages[0].id);
    }
  }, [isTeacher, teacherStages, teacherStageFilter, user?.class_id]);

  const activeTeacherStageObj = useMemo(
    () => teacherStages.find((s) => s.id === teacherStageFilter) || null,
    [teacherStages, teacherStageFilter]
  );

  const { data: subjectsRes, loading: loadingStudentSubjects } = useApi(
    async () => {
      if (isTeacher) return { data: [] };
      let cid = curriculumId;
      if (!cid) {
        try {
          const currsRes = await studentApi.getCurriculums();
          const currs = currsRes?.data?.data ?? currsRes?.data ?? currsRes ?? [];
          if (Array.isArray(currs) && currs.length > 0) cid = currs[0].id;
        } catch (e) {}
      }

      let list = [];
      try {
        const res = await studentApi.getCurriculumSubjects(cid || 'all');
        list = res?.data?.data ?? res?.data ?? res ?? [];
      } catch (e) {}

      if (!Array.isArray(list) || list.length === 0) {
        try {
          const hRes = await studentApi.getHierarchy();
          const hData = hRes?.data?.data ?? hRes?.data ?? hRes ?? [];
          if (Array.isArray(hData) && hData.length > 0) {
            const allSubs = [];
            hData.forEach(curr => {
              const classes = curr.classes || curr.coalesce || curr.json_agg || curr.stages || [];
              if (Array.isArray(classes)) {
                classes.forEach(cls => {
                  if (Array.isArray(cls.subjects)) {
                    cls.subjects.forEach(s => {
                      if (s && s.id && !allSubs.some(existing => existing.id === s.id)) {
                        allSubs.push(s);
                      }
                    });
                  }
                });
              }
              if (Array.isArray(curr.subjects)) {
                curr.subjects.forEach(s => {
                  if (s && s.id && !allSubs.some(existing => existing.id === s.id)) {
                    allSubs.push(s);
                  }
                });
              }
            });
            list = allSubs;
          }
        } catch (e) {}
      }

      return { data: Array.isArray(list) ? list : [] };
    },
    [],
    [curriculumId, isTeacher]
  );

  const loadingSubjects = isTeacher ? loadingTeacherHierarchy : loadingStudentSubjects;
  const rawSubjects = Array.isArray(subjectsRes?.data) ? subjectsRes.data : (Array.isArray(subjectsRes) ? subjectsRes : []);
  const allowedStudentSubjects = ['english', 'mathematics', 'maths', 'math', 'science', 'global perspectives', 'global'];

  const studentStageLower = (stageName || user?.stage || profile?.stage || '').toString().toLowerCase().trim();

  const subjects = useMemo(() => {
    if (isTeacher) {
      const q = teacherSearch.trim().toLowerCase();
      const targetStages =
        teacherStageFilter === 'ALL' || teacherStageFilter === 'INIT'
          ? teacherStages
          : teacherStages.filter((st) => st.id === teacherStageFilter);

      const collected = [];
      targetStages.forEach((st) => {
        (st.subjects || []).forEach((sub) => {
          if (!sub || !sub.id) return;
          if (q) {
            const matchName = (sub.name || '').toLowerCase().includes(q);
            const matchDesc = (sub.description || '').toLowerCase().includes(q);
            const matchStage = (st.name || '').toLowerCase().includes(q);
            const matchTopic = (sub.topics || []).some(
              (t) =>
                (t.name || '').toLowerCase().includes(q) ||
                (t.subtopics || []).some((subT) => (subT.name || '').toLowerCase().includes(q))
            );
            if (!matchName && !matchDesc && !matchStage && !matchTopic) return;
          }
          collected.push({
            ...sub,
            class_id: st.id,
            class_name: st.name,
            curriculum_name: st.curriculum_name,
          });
        });
      });
      return collected;
    }

    const list = [];
    rawSubjects.forEach((s) => {
      if (!s || !s.name) return;
      const lowerName = s.name.trim().toLowerCase();
      const isAllowed = allowedStudentSubjects.some((t) => lowerName.includes(t));
      if (!isAllowed || s.destination === 'teacher') return;

      const existingIdx = list.findIndex((existing) => existing.name.trim().toLowerCase() === lowerName);
      if (existingIdx === -1) {
        list.push(s);
      } else {
        const cName = (s.class_name || '').toString().toLowerCase().trim();
        if (studentStageLower && cName && (cName.includes(studentStageLower) || studentStageLower.includes(cName))) {
          list[existingIdx] = s;
        }
      }
    });
    return list;
  }, [isTeacher, teacherStages, teacherStageFilter, teacherSearch, rawSubjects, studentStageLower]);

  // Reset selected subject when teacher changes Curriculum or Stage filter
  const handleTeacherStageChange = (stageId) => {
    setTeacherStageFilter(stageId);
    setSelectedSubject(null);
    setSelectedStrand(null);
    setSelectedTopic(null);
  };

  const handleTeacherCurrChange = (currId) => {
    setTeacherCurrFilter(currId);
    setTeacherStageFilter('INIT');
    setSelectedSubject(null);
    setSelectedStrand(null);
    setSelectedTopic(null);
  };




  useEffect(() => {
    const handleVoiceAction = (action) => {
      if (!action) return;
      toast.success(`Voice Command Captured: ${action.matchedItem || 'No item'} in ${action.subject || 'No subject'}`);
      if (action.tab) {
        setActiveTab(action.tab);
      }
      if (action.matchedItem) {
        setPendingVoiceAction(action);
      }
      if (action.subject && subjects.length > 0) {
        const found = subjects.find(s => 
          s.name.toLowerCase().includes(action.subject.toLowerCase()) || 
          action.subject.toLowerCase().includes(s.name.toLowerCase())
        );
        if (found) {
          setSelectedSubject(found);
        }
      }
    };

    const pending = sessionStorage.getItem('pending_voice_action');
    if (pending) {
      try {
        const action = JSON.parse(pending);
        handleVoiceAction(action);
      } catch (e) {}
      sessionStorage.removeItem('pending_voice_action');
    }

    const onCustomEvent = (e) => handleVoiceAction(e.detail);
    window.addEventListener('VOICE_TUTOR_ACTION', onCustomEvent);
    return () => window.removeEventListener('VOICE_TUTOR_ACTION', onCustomEvent);
  }, [subjects]);

  const [selectedStrand, setSelectedStrand] = useState(null);
  const [allTopics, setAllTopics] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loadingTopics, setLoadingTopics] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    if (!selectedSubject) {
      setAllTopics([]);
      setTopics([]);
      setSelectedStrand(null);
      setSelectedTopic(null);
      setTopicContent(null);
      return;
    }

    // Immediately flush state to guarantee complete isolation between subjects
    setAllTopics([]);
    setTopics([]);
    setSelectedStrand(null);
    setSelectedTopic(null);
    setTopicContent(null);
    setLoadingTopics(true);

    studentApi.getSubjectTopics(selectedSubject.id)
      .then(res => {
        if (!isCurrent) return; // Discard stale out-of-order response
        const list = res.data?.data ?? res.data ?? res ?? [];
        setAllTopics(list);
        const roots = list.filter(t => !t.parent_topic_id);
        setTopics(roots);
        setLoadingTopics(false);
      })
      .catch(() => {
        if (!isCurrent) return;
        toast.error('Failed to load topics');
        setLoadingTopics(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [selectedSubject]);

  useEffect(() => {
    if (!pendingVoiceAction || allTopics.length === 0) return;

    const pending = pendingVoiceAction;
    if (pending && pending.subject && pending.topic) {
      const isSubMatch = selectedSubject && (
        selectedSubject.name.toLowerCase().includes(pending.subject.toLowerCase()) ||
        pending.subject.toLowerCase().includes(selectedSubject.name.toLowerCase())
      );

      if (isSubMatch) {
        const cleanPendingTopic = pending.topic.toLowerCase().replace(/[^\w\s]/g, '').trim();
        const targetTopic = allTopics.find(t => {
          const cleanName = t.name.toLowerCase().replace(/[^\w\s]/g, '').trim();
          return cleanName.includes(cleanPendingTopic) || cleanPendingTopic.includes(cleanName);
        });
        if (targetTopic) {
          const parentStrand = targetTopic.parent_topic_id
            ? allTopics.find(t => t.id === targetTopic.parent_topic_id) || targetTopic
            : targetTopic;
          setSelectedStrand(parentStrand);
          setSelectedTopic(targetTopic);
        }
      }
    }
  }, [pendingVoiceAction, allTopics, selectedSubject]);

  const [topicContent, setTopicContent] = useState(null);
  const [loadingContents, setLoadingContents] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    if (!selectedTopic) {
      setTopicContent(null);
      return;
    }

    // Synchronously reset content for the newly selected topic
    setTopicContent(null);
    setLoadingContents(true);

    studentApi.getTopicContent(selectedTopic.id)
      .then(res => {
        if (!isCurrent) return; // Discard stale out-of-order response
        const data = res.data?.data ?? res.data ?? res;
        setTopicContent(data);
        setLoadingContents(false);
      })
      .catch(() => {
        if (!isCurrent) return;
        toast.error('Failed to load learning resources');
        setLoadingContents(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [selectedTopic]);

  const items = Array.isArray(topicContent?.items) ? topicContent.items : (Array.isArray(topicContent) ? topicContent : []);
  const exams = Array.isArray(topicContent?.exams) ? topicContent.exams : [];

  const safeItems = useMemo(() => {
    if (!Array.isArray(items)) return [];
    const seen = new Set();
    return items.filter(c => c && c.id && !seen.has(c.id) && seen.add(c.id));
  }, [items]);

  const safeExams = useMemo(() => {
    if (!Array.isArray(exams)) return [];
    const seen = new Set();
    return exams.filter(e => e && e.id && !seen.has(e.id) && seen.add(e.id));
  }, [exams]);

  const [selectedNoteTitle, setSelectedNoteTitle] = useState('Cambridge Primary Story Book');

  const handleOpenNote = async (content) => {
    const toastId = toast.loading('Loading study story book...');
    try {
      let url = content?.file_url || content?.url;
      if (!url && content?.id) {
        const res = await studentApi.getNoteUrl(content.id);
        url = res.data?.url || res.data?.data || (typeof res.data === 'string' ? res.data : null);
      }
      if (typeof url === 'object' && url !== null) {
        url = url.url || url.file_url || url.data;
      }
      if (url && typeof url === 'string') {
        setSelectedNoteTitle(content.title || 'Cambridge Primary Story Book');
        setPdfUrl(url);
        toast.success('Story book loaded!', { id: toastId });
      } else {
        toast.error('Could not load PDF document', { id: toastId });
      }
    } catch (e) {
      toast.error('Failed to view story book', { id: toastId });
    }
  };

  const handleOpenVideo = async (content) => {
    const toastId = toast.loading('Preparing video player...');
    try {
      const res = await studentApi.getVideoToken(content.id);
      const token = res.data?.data ?? res.data ?? res;
      setVideoToken(token);
      setSelectedVideoContent(content);
      toast.success('Video loaded!', { id: toastId });
    } catch (e) {
      toast.error('Failed to fetch video', { id: toastId });
    }
  };

  const handleOpenAnimation = async (content) => {
    const animId = content?.animation_id || content?.id;
    const targetUrl = content?.sim_url || content?.preview_url || content?.animation_url || content?.url || content?.file_url;

    if (!animId && !targetUrl && !content?.html_content) {
      toast.error('Simulation ID is missing.');
      return;
    }

    // Synchronously open a new tab in the click event tick to bypass popup blockers
    const animWindow = window.open('', '_blank');
    if (animWindow) {
      animWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head><title>Loading 3D Simulation...</title></head>
          <body style="margin:0;background:#0A0E1A;color:#00D4FF;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;flex-direction:column;gap:1rem;">
            <div style="width:42px;height:42px;border:4px solid rgba(0,212,255,0.2);border-top-color:#00D4FF;border-radius:50%;animation:spin 0.9s linear infinite;"></div>
            <div style="font-weight:700;font-size:1.1rem;letter-spacing:0.02em;">Loading Interactive 3D Simulation...</div>
            <style>@keyframes spin { to { transform: rotate(360deg); } }</style>
          </body>
        </html>
      `);
    }

    try {
      let animData = content?.html_content ? content : null;
      if (!animData && animId) {
        try {
          const animRes = await studentApi.getAnimation(animId);
          animData = animRes.data?.data ?? animRes.data ?? animRes;
        } catch (err) {}
      }

      const htmlContent = animData?.html_content || content?.html_content;

      if (htmlContent && animWindow) {
        animWindow.document.open();
        animWindow.document.write(htmlContent);
        animWindow.document.close();
        toast.success('Simulation ready!');
      } else {
        const finalUrl = animData?.sim_url || animData?.preview_url || animData?.animation_url || animData?.url || animData?.file_url || targetUrl;
        if (finalUrl) {
          if (animWindow) {
            animWindow.location.href = finalUrl;
          } else {
            window.open(finalUrl, '_blank');
          }
          toast.success('Simulation ready!');
        } else {
          if (animWindow) animWindow.close();
          toast.error('Simulation content not available.');
        }
      }

      if (content?.id) {
        try {
          await studentApi.trackResource({ contentId: content.id, completed: true });
        } catch (e) {}
      }
    } catch (e) {
      if (animWindow) animWindow.close();
      toast.error('Failed to open simulation.');
    }
  };

  const [activeWorksheetModal, setActiveWorksheetModal] = useState(null);

  const handleOpenWorksheet = async (content) => {
    try {
      const res = await studentApi.getWorksheetUrl(content.id);
      const wsUrl = res.data?.url || res.data;
      if (wsUrl) {
        setActiveWorksheetModal({
          id: content.id,
          title: content.title || 'Interactive Worksheet',
          imageUrl: wsUrl
        });

        // Set GOGO AI Voice Tutor active worksheet context
        const ctx = {
          questionNumber: 1,
          totalQuestions: 1,
          questionText: content.title || 'Worksheet Task',
          options: [],
          imageUrl: wsUrl,
          extractedText: null
        };
        window.activeExamContext = ctx;
        window.dispatchEvent(new CustomEvent('active-exam-question-changed', { detail: ctx }));
      } else {
        toast.error('Worksheet URL unavailable.');
      }
    } catch (e) {
      console.error('Failed to open worksheet:', e);
      const msg = e.response?.data?.message || 'Failed to open worksheet';
      toast.error(msg);
    }
  };

  useEffect(() => {
    if (pendingVoiceAction && (safeItems.length > 0 || safeExams.length > 0)) {
      const pending = pendingVoiceAction;
      const match = safeItems.find(item => 
        item && item.title && (
          item.title.toLowerCase().includes((pending.matchedItem || '').toLowerCase()) ||
          (pending.matchedItem || '').toLowerCase().includes(item.title.toLowerCase())
        )
      );
      
      if (match) {
        setPendingVoiceAction(null);
        if (match.content_type === 'worksheet' || match.content_type === 'animation') {
          setHighlightedItemId(match.id);
          setTimeout(() => {
            const el = document.getElementById(`resource-card-${match.id}`);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }, 300);
          setTimeout(() => {
            setHighlightedItemId(prev => prev === match.id ? null : prev);
          }, 6000);
        } else if (match.content_type === 'video') {
          handleOpenVideo(match);
        } else if (match.content_type === 'note') {
          handleOpenNote(match);
        }
      } else {
        const examMatch = safeExams.find(exam => 
          exam && exam.title && (
            exam.title.toLowerCase().includes((pending.matchedItem || '').toLowerCase()) ||
            (pending.matchedItem || '').toLowerCase().includes(exam.title.toLowerCase())
          )
        );
        if (examMatch) {
          setPendingVoiceAction(null);
          setHighlightedItemId(examMatch.id);
          setTimeout(() => {
            const el = document.getElementById(`resource-card-${examMatch.id}`);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }, 300);
          setTimeout(() => {
            setHighlightedItemId(prev => prev === examMatch.id ? null : prev);
          }, 6000);
        }
      }
    }
  }, [pendingVoiceAction, topicContent, safeItems, safeExams]);

  const openWorksheetInNewTab = (imageUrl, contentId, wsWindow) => {
    if (!imageUrl) return;
    const PALETTE_COLORS = [
      '#1a1a1a','#EF4444','#F97316','#EAB308',
      '#22C55E','#3B82F6','#8B5CF6','#EC4899','#ffffff',
    ];
    const swatchesHtml = PALETTE_COLORS.map((c, i) =>
      `<button class="swatch${i === 0 ? ' active' : ''}" data-color="${c}" style="background:${c};${c === '#ffffff' ? 'border:2px solid rgba(255,255,255,0.3)' : ''}" title="${c}"></button>`
    ).join('');
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Worksheet</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0A0E1A; font-family: Inter, sans-serif; color: #F5F0E8; display: flex; flex-direction: column; height: 100vh; overflow: hidden; }
  #toolbar { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; padding: 0.55rem 0.85rem; background: rgba(245,158,11,0.05); border-bottom: 1px solid rgba(245,158,11,0.15); flex-shrink: 0; }
  .sep { width: 1px; height: 22px; background: rgba(255,255,255,0.1); margin: 0 0.1rem; }
  button.tool { width: 32px; height: 32px; border-radius: 9px; border: 1px solid transparent; background: rgba(255,255,255,0.04); color: rgba(245,240,232,0.5); cursor: pointer; font-size: 16px; display: flex; align-items: center; justify-content: center; transition: background 0.15s, color 0.15s; }
  button.tool:hover { background: rgba(255,255,255,0.09); color: #F5F0E8; }
  button.tool.active { background: rgba(245,158,11,0.15); border-color: rgba(245,158,11,0.4); color: #FCD34D; }
  button.tool.danger:hover { background: rgba(239,68,68,0.12); color: #F87171; border-color: rgba(239,68,68,0.3); }
  .size-label { font-size: 0.62rem; color: rgba(245,240,232,0.45); font-weight: 600; white-space: nowrap; }
  #sizeRange { -webkit-appearance: none; appearance: none; width: 90px; height: 4px; border-radius: 2px; background: rgba(255,255,255,0.1); outline: none; cursor: pointer; }
  #sizeRange::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%; background: #FCD34D; cursor: pointer; box-shadow: 0 0 6px rgba(252,211,77,0.5); }
  .swatch { width: 22px; height: 22px; border-radius: 6px; cursor: pointer; border: 2px solid transparent; transition: transform 0.15s, border-color 0.15s; flex-shrink: 0; }
  .swatch:hover { transform: scale(1.15); }
  .swatch.active { border-color: #fff; transform: scale(1.1); }
  #canvas-area { flex: 1; overflow: auto; display: flex; justify-content: center; align-items: flex-start; background: #1a1a2e; cursor: crosshair; padding: 2rem 0; }
  #canvas-area.eraser { cursor: cell; }
  #sizer { position: relative; display: inline-block; line-height: 0; }
  #wsImg { display: block; max-width: 85vw; max-height: 85vh; width: auto; height: auto; user-select: none; pointer-events: none; }
  #overlay { position: absolute; top: 0; left: 0; width: 100%; height: 100%; touch-action: none; }
  #submitted-overlay { position: absolute; inset: 0; background: rgba(10,14,26,0.92); backdrop-filter: blur(8px); display: none; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 2rem; border-radius: 12px; opacity: 0; transition: opacity 0.3s; z-index: 20; }
  #submitted-overlay.show { display: flex; opacity: 1; }
  .sub-icon { font-size: 2.8rem; margin-bottom: 0.6rem; }
  .sub-title { font-size: 1.25rem; font-weight: 700; color: #34D399; margin-bottom: 0.35rem; }
  .sub-desc { font-size: 0.8rem; color: rgba(245,240,232,0.6); max-width: 320px; line-height: 1.45; margin-bottom: 1.5rem; }
  .sub-btns { display: flex; gap: 0.75rem; }
  .sub-btn { padding: 0.55rem 1.1rem; border-radius: 9px; font-weight: 700; font-size: 0.8rem; color: #fff; border: none; cursor: pointer; transition: transform 0.15s; }
  .sub-btn:hover { transform: translateY(-1px); }
  #submit-bar { display: flex; align-items: center; justify-content: space-between; padding: 0.65rem 1rem; background: rgba(10,14,26,0.95); border-top: 1px solid rgba(255,255,255,0.08); flex-shrink: 0; }
  #submit-bar .hint { font-size: 0.72rem; color: rgba(245,240,232,0.4); }
  #submitBtn { background: linear-gradient(135deg, #10B981, #059669); border: none; border-radius: 9px; padding: 0.5rem 1.3rem; font-weight: 700; font-size: 0.82rem; color: #fff; cursor: pointer; transition: transform 0.15s, opacity 0.15s; box-shadow: 0 4px 14px rgba(16,185,129,0.3); }
  #submitBtn:disabled { opacity: 0.4; cursor: not-allowed; box-shadow: none; }
  #submitBtn:not(:disabled):hover { transform: translateY(-1px); }
</style>
</head>
<body>
<div id="toolbar">
  <button class="tool active" id="btnPen" title="Pen">&#9999;&#65039;</button>
  <button class="tool" id="btnEraser" title="Eraser">&#9003;</button>
  <div class="sep"></div>
  <span class="size-label">Size: <span id="sizeVal">3</span>px</span>
  <input type="range" id="sizeRange" min="1" max="30" value="3" />
  <div class="sep"></div>
  <div id="swatches" style="display:flex;align-items:center;flex-wrap:wrap;gap:0.28rem">${swatchesHtml}</div>
  <div class="sep"></div>
  <button class="tool danger" id="btnClear" title="Clear">&#8635;</button>
</div>
<div id="canvas-area">
  <div id="sizer">
    <img id="wsImg" src="${imageUrl}" alt="Worksheet" crossorigin="anonymous" />
    <canvas id="overlay"></canvas>
    <div id="submitted-overlay">
      <div class="sub-icon">&#9989;</div>
      <p class="sub-title">Worksheet submitted!</p>
      <p class="sub-desc">Great work. Your drawing is for practice only.</p>
      <div class="sub-btns">
        <button class="sub-btn" id="btnRetry" style="background:linear-gradient(135deg,#7C3AED,#5B21B6)">&#8617; Try again</button>
        <button class="sub-btn" id="btnClose" style="background:rgba(255,255,255,0.08)">&#10005; Close</button>
      </div>
    </div>
  </div>
</div>
<div id="submit-bar">
  <p class="hint">Draw on the worksheet, then click Submit.</p>
  <button id="submitBtn" disabled>&#10003; Submit</button>
</div>
<script>
  const img = document.getElementById('wsImg');
  const overlay = document.getElementById('overlay');
  const ctx = overlay.getContext('2d');
  const subOver = document.getElementById('submitted-overlay');
  const submitBtn = document.getElementById('submitBtn');
  let tool = 'pen', color = '#1a1a1a', size = 3, drawing = false, last = null;

  function syncCanvas() { overlay.width = img.offsetWidth; overlay.height = img.offsetHeight; }
  img.onload = () => { syncCanvas(); submitBtn.disabled = false; };
  if (img.complete && img.naturalWidth) { syncCanvas(); submitBtn.disabled = false; }
  new ResizeObserver(syncCanvas).observe(img);

  document.getElementById('btnPen').onclick = () => {
    tool = 'pen';
    document.getElementById('btnPen').classList.add('active');
    document.getElementById('btnEraser').classList.remove('active');
    document.getElementById('swatches').style.display = 'flex';
  };
  document.getElementById('btnEraser').onclick = () => {
    tool = 'eraser';
    document.getElementById('btnEraser').classList.add('active');
    document.getElementById('btnPen').classList.remove('active');
    document.getElementById('swatches').style.display = 'none';
  };
  document.getElementById('btnClear').onclick = () => ctx.clearRect(0, 0, overlay.width, overlay.height);
  document.getElementById('sizeRange').oninput = (e) => { size = +e.target.value; document.getElementById('sizeVal').textContent = size; };

  document.querySelectorAll('.swatch').forEach(btn => {
    btn.onclick = () => {
      color = btn.dataset.color;
      document.querySelectorAll('.swatch').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    };
  });

  function getPos(e) {
    const rect = overlay.getBoundingClientRect();
    const src = e.touches ? e.touches[0] : e;
    return { x: src.clientX - rect.left, y: src.clientY - rect.top };
  }
  function start(e) { e.preventDefault(); drawing = true; last = getPos(e); }
  function move(e) {
    if (!drawing) return; e.preventDefault();
    const pos = getPos(e);
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(pos.x, pos.y);
    ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = tool === 'eraser' ? 'rgba(0,0,0,1)' : color;
    ctx.stroke(); last = pos;
  }
  function stop() { drawing = false; last = null; }
  overlay.addEventListener('mousedown', start); overlay.addEventListener('mousemove', move);
  overlay.addEventListener('mouseup', stop); overlay.addEventListener('mouseleave', stop);
  overlay.addEventListener('touchstart', start, { passive: false });
  overlay.addEventListener('touchmove', move, { passive: false });
  overlay.addEventListener('touchend', stop);

  submitBtn.onclick = () => {
    subOver.classList.add('show');
    if (window.opener && typeof window.opener.onWorksheetSubmit === 'function') {
      window.opener.onWorksheetSubmit('${contentId}');
    }
  };
  document.getElementById('btnRetry').onclick = () => { subOver.classList.remove('show'); ctx.clearRect(0, 0, overlay.width, overlay.height); };
  document.getElementById('btnClose').onclick = () => window.close();
</script>
</body>
</html>`;
    if (!wsWindow) return;
    wsWindow.document.open();
    wsWindow.document.write(html);
    wsWindow.document.close();
  };

  const rawFullName = user?.full_name || profile?.full_name;
  const firstName = typeof rawFullName === 'string' ? rawFullName.trim().split(' ')[0] : 'Learner';

  const isStudyAdvItem = (c) => {
    if (c.target_tab === 'notes' || c.target_tab === 'study_adventure') return true;
    if (c.html_content && typeof c.html_content === 'string') {
      const hc = c.html_content.toLowerCase();
      if (hc.includes('target_tab=notes') || hc.includes('target_tab:notes') || hc.includes('target_tab="notes"') || hc.includes('study_adventure')) {
        return true;
      }
    }
    return false;
  };

  const notesAndVideos = safeItems.filter(c => 
    c.content_type === 'note' || 
    c.content_type === 'video' ||
    ((c.content_type === 'animation' || c.content_type === 'simulator' || c.content_type === 'simulation' || Boolean(c.animation_id)) && isStudyAdvItem(c))
  );
  const simulators = safeItems.filter(c => 
    (c.content_type === 'animation' || c.content_type === 'simulator' || c.content_type === 'simulation' || Boolean(c.animation_id)) && 
    !isStudyAdvItem(c)
  );
  const worksheets = safeItems.filter(c => c.content_type === 'worksheet');

  // Only show resource tabs that actually contain material for this topic
  const availableTabs = useMemo(() => {
    return [
      { id: 'exams',      label: '🏆 Mock Quests',     count: safeExams.length },
      { id: 'worksheets', label: '🎨 Coloring Sheets', count: worksheets.length },
      { id: 'simulators', label: '🎮 Play Simulators', count: simulators.length },
      { id: 'notes',      label: '📖 Study Adventure', count: notesAndVideos.length },
    ].filter((t) => t.count > 0);
  }, [safeExams.length, worksheets.length, simulators.length, notesAndVideos.length]);

  // Automatically jump to the first tab that has content
  useEffect(() => {
    if (loadingContents || availableTabs.length === 0) return;
    if (!availableTabs.some((t) => t.id === activeTab)) {
      setActiveTab(availableTabs[0].id);
    }
  }, [loadingContents, availableTabs, activeTab]);

  // Scroll the dashboard viewport smoothly to top whenever the user drills into or back from a view
  useEffect(() => {
    const scroller = document.querySelector('.sl-main');
    if (scroller) {
      scroller.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedSubject?.id, selectedStrand?.id, selectedTopic?.id]);

  // Derived full-page view level:
  // 'subjects' -> 'strands' -> 'topics' -> 'content'
  const activeSubtopics = useMemo(() => {
    if (!selectedStrand) return [];
    return allTopics.filter((t) => t.parent_topic_id === selectedStrand.id);
  }, [selectedStrand, allTopics]);

  const viewLevel = !selectedSubject
    ? 'subjects'
    : !selectedStrand
    ? 'strands'
    : !selectedTopic
    ? 'topics'
    : 'content';

  const selectedSubStyle = selectedSubject ? getSubjectStyle(selectedSubject.name, isLight) : null;
  const selectedSubLottie = useMemo(() => {
    if (!selectedSubject?.name) return null;
    const s = selectedSubject.name.toLowerCase();
    if (s.includes('english')) return '/english_animation.json';
    if (s.includes('math') || s.includes('arithmetic')) return '/maths_animation.json';
    if (s.includes('science')) return '/Science_animation.json';
    if (s.includes('global') || s.includes('perspective')) return '/globe_animation.json';
    return null;
  }, [selectedSubject?.name]);

  const handleOpenSubject = (sub) => {
    setSelectedSubject(sub);
    setSelectedStrand(null);
    setSelectedTopic(null);
  };

  const handleOpenStrand = (root) => {
    const subs = allTopics.filter((t) => t.parent_topic_id === root.id);
    setSelectedStrand(root);
    // If a strand has no sub-strands, jump directly to its content arena (no extra wasted click)
    if (subs.length === 0) {
      setSelectedTopic(root);
    } else {
      setSelectedTopic(null);
    }
  };

  const handleBackFromContent = () => {
    // If this strand had no sub-strands (so selectedTopic === selectedStrand), go back to strands
    if (selectedStrand && selectedTopic && selectedTopic.id === selectedStrand.id) {
      setSelectedTopic(null);
      setSelectedStrand(null);
    } else {
      setSelectedTopic(null);
    }
  };

  return (
    <PageWrapper className="p-6">
      <SEOHead
        title={isTeacher ? 'Teacher Workspace Dashboard | Cambridge Primary | Mentara Learning' : 'Student Learning Dashboard | Cambridge Primary | Mentara Learning'}
        description="Interactive Cambridge Primary learning dashboard with Stage 1-5 questions, worksheets, 3D simulations and mock checkpoint assessments."
        canonical={isTeacher ? '/courses' : '/student/dashboard'}
      />
      <style>{CSS}</style>
      <div className="sd-root">
        <AnimatePresence mode="wait">

          {/* ════════════════════════════════════════════════════════════════
              VIEW 1: SUBJECTS HOME (Full Page)
          ════════════════════════════════════════════════════════════════ */}
          {viewLevel === 'subjects' && (
            <motion.div
              key="view-subjects"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1.65rem' }}
            >
              {/* 1. Animated Hero Welcome Banner */}
              <div className="sd-hero-banner">
                <div style={{ flex: 1, zIndex: 5 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.55rem', marginBottom: '0.7rem' }}>
                    <div
                      className="sd-badge-pill"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        padding: '0.32rem 0.85rem',
                        borderRadius: '999px',
                        background: isLight ? '#EEF2FF' : 'rgba(99, 102, 241, 0.14)',
                        border: isLight ? '1px solid #C7D2FE' : '1px solid rgba(129, 140, 248, 0.28)',
                        color: isLight ? '#4338CA' : '#A5B4FC',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em'
                      }}
                    >
                      <span
                        className="h-2 w-2 rounded-full animate-pulse"
                        style={{ background: isLight ? '#4F46E5' : '#38BDF8' }}
                      />
                      {isTeacher ? 'Teacher Workspace · Cambridge Primary' : 'Cambridge Primary Quest'}
                    </div>

                    {(isTeacher ? (activeTeacherStageObj?.name || (teacherStageFilter === 'ALL' ? 'All Stages' : stageName)) : stageName) && (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.32rem 0.85rem',
                          borderRadius: '999px',
                          background: isLight
                            ? '#E0F2FE'
                            : 'rgba(14, 165, 233, 0.14)',
                          border: isLight ? '1px solid #7DD3FC' : '1px solid rgba(56, 189, 248, 0.3)',
                          color: isLight ? '#0369A1' : '#38BDF8',
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          letterSpacing: '0.03em'
                        }}
                      >
                        <Sparkles size={12} style={{ color: isLight ? '#0284C7' : '#38BDF8' }} />
                        <span>{isTeacher ? (activeTeacherStageObj?.name || (teacherStageFilter === 'ALL' ? 'All Stages' : stageName)) : stageName}</span>
                      </div>
                    )}
                  </div>

                  <h1 className="sd-hero-title">
                    Hello, {firstName}! 👋
                  </h1>
                  <p className="sd-hero-sub">
                    {isTeacher
                      ? 'Switch across any Stage, explore interactive curriculum labs, and teach live with the Smart Board.'
                      : 'Pick a subject below to dive into focused lessons, 3D simulations, worksheets, and fun quests.'}
                  </p>

                  {isTeacher && (
                    <div className="sd-teacher-quickbar" style={{ marginTop: '0.95rem' }}>
                      <button
                        type="button"
                        className="sd-tq-btn"
                        onClick={() => window.dispatchEvent(new Event('open-explanation-board'))}
                      >
                        <PenTool size={14} />
                        <span>Launch Explanation Board</span>
                      </button>
                    </div>
                  )}
                </div>

                <div style={{ width: '175px', height: '175px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, position: 'relative', zIndex: 2 }}>
                  <SafeLottie
                    src="/header_card_animation.json"
                    style={{ width: '100%', height: '100%' }}
                    lazy={false}
                  />
                </div>
              </div>

              {/* 1.5 TEACHER-ONLY COMPACT SEGMENTED STAGE BAR */}
              {isTeacher && (
                <div className="sd-teacher-toolbar">
                  <div className="sd-stage-controls">
                    <div className="sd-stage-segment" role="tablist" aria-label="Select Stage">
                      {teacherStages.map((st, idx) => {
                        const isZone = st.name?.toLowerCase().includes('teacher') || st.name?.toLowerCase().includes('zone');
                        const prevIsZone = idx > 0 && (teacherStages[idx - 1].name?.toLowerCase().includes('teacher') || teacherStages[idx - 1].name?.toLowerCase().includes('zone'));
                        const isActive = teacherStageFilter === st.id;
                        return (
                          <div key={st.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            {isZone && idx > 0 && !prevIsZone && <span className="sd-seg-divider" aria-hidden="true" />}
                            <button
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              className={`sd-seg-btn ${isZone ? 'zone' : ''} ${isActive ? 'active' : ''}`}
                              onClick={() => handleTeacherStageChange(st.id)}
                            >
                              {isZone && <Sparkles size={13} />}
                              <span>{st.name}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="sd-tf-right">
                    {teacherCurriculums.length > 1 && (
                      <select
                        aria-label="Filter by curriculum"
                        className="sd-tf-select"
                        value={teacherCurrFilter}
                        onChange={(e) => handleTeacherCurrChange(e.target.value)}
                      >
                        <option value="ALL">All Curriculums</option>
                        {teacherCurriculums.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    )}

                    <div className="sd-tf-search-wrap">
                      <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        className="sd-tf-search"
                        placeholder="Search subjects or topics..."
                        value={teacherSearch}
                        onChange={(e) => setTeacherSearch(e.target.value)}
                      />
                      {teacherSearch && (
                        <button
                          type="button"
                          onClick={() => setTeacherSearch('')}
                          aria-label="Clear search"
                          style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', display: 'flex' }}
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 2. Subjects / Teacher's Zone Grid */}
              {(() => {
                const isTeacherZoneView = Boolean(
                  isTeacher &&
                  activeTeacherStageObj &&
                  (activeTeacherStageObj.name?.toLowerCase().includes('teacher') ||
                    activeTeacherStageObj.name?.toLowerCase().includes('zone'))
                );

                return (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.15rem' }}>
                      <div>
                        <h2 className="sd-section-title" style={{ margin: 0 }}>
                          <span>{isTeacherZoneView ? "Teacher's Zone" : 'Choose a Subject'}</span>
                          <Sparkles size={20} color="#F59E0B" />
                        </h2>
                        {isTeacherZoneView && (
                          <p style={{ fontSize: '0.84rem', color: 'var(--muted)', fontWeight: 600, margin: '0.25rem 0 0' }}>
                            Cambridge Primary teaching frameworks, pedagogy strategies, and classroom guides.
                          </p>
                        )}
                      </div>
                      {isTeacherZoneView && subjects.length > 0 && (
                        <span style={{
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          padding: '0.3rem 0.85rem',
                          borderRadius: '999px',
                          background: isLight ? '#FFFBEB' : 'rgba(245, 158, 11, 0.14)',
                          border: isLight ? '1px solid #FDE68A' : '1px solid rgba(251, 191, 36, 0.3)',
                          color: isLight ? '#B45309' : '#FBBF24',
                        }}>
                          {subjects.length} {subjects.length === 1 ? 'Guide' : 'Guides'}
                        </span>
                      )}
                    </div>

                    {loadingSubjects ? (
                      <div className={isTeacherZoneView ? 'sd-zone-grid' : 'sd-grid-3'}>
                        {Array(isTeacherZoneView ? 6 : 4).fill(0).map((_, i) => (
                          <Skeleton key={i} style={{ height: isTeacherZoneView ? 200 : 175, borderRadius: 24 }} />
                        ))}
                      </div>
                    ) : subjects.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '3rem', borderRadius: 24, background: 'var(--navy2)', border: '2px dashed var(--card-bdr)', color: 'var(--muted)', fontWeight: 700 }}>
                        No {isTeacherZoneView ? 'guides' : 'subjects'} found for this filter yet.
                      </div>
                    ) : isTeacherZoneView ? (
                      /* ── CLEAN, BREATHABLE TEACHER'S ZONE CARDS ── */
                      <div className="sd-zone-grid">
                        {subjects.map((sub, i) => {
                          if (!sub) return null;
                          const subTitle = sub.name || 'Guide';
                          const style = getSubjectStyle(subTitle, isLight);
                          const topicCount = Array.isArray(sub.topics) ? sub.topics.length : 0;

                          return (
                            <motion.div
                              key={sub.id || i}
                              className="sd-zone-card"
                              initial={{ opacity: 0, y: 12 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: Math.min(i * 0.04, 0.24), duration: 0.25 }}
                              whileTap={{ scale: 0.99 }}
                              onClick={() => handleOpenSubject(sub)}
                            >
                              {/* Subtle Top Accent Bar */}
                              <div style={{
                                position: 'absolute',
                                top: 0, left: 0, right: 0, height: 3,
                                background: style.bar || style.btnBg,
                              }} />

                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                                {/* Icon + Title Row */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                                  <div style={{
                                    width: 46,
                                    height: 46,
                                    borderRadius: 14,
                                    background: style.iconBg,
                                    border: `1px solid ${isLight ? (style.borderLight || '#E2E8F0') : `${style.color}38`}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1.35rem',
                                    flexShrink: 0,
                                  }}>
                                    {style.avatar}
                                  </div>
                                  <h3 style={{
                                    fontFamily: 'Outfit, sans-serif',
                                    fontSize: '1.08rem',
                                    fontWeight: 800,
                                    margin: 0,
                                    color: style.color,
                                    lineHeight: 1.25,
                                  }}>
                                    {subTitle}
                                  </h3>
                                </div>

                                {/* Full-width clamped description */}
                                <p className="sd-zone-desc">
                                  {sub.description || 'Explore structured teaching guides, classroom frameworks, and practical strategies.'}
                                </p>
                              </div>

                              {/* Clean Footer Row */}
                              <div className="sd-zone-footer">
                                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--muted)' }}>
                                  {topicCount > 0 ? `${topicCount} ${topicCount === 1 ? 'Module' : 'Modules'}` : 'Teaching Guide'}
                                </span>
                                <button
                                  type="button"
                                  className="sd-zone-cta"
                                  style={{ background: style.btnBg }}
                                  aria-label={`Explore ${subTitle}`}
                                >
                                  <span>Explore</span>
                                  <ArrowRight size={13} />
                                </button>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    ) : (
                      /* ── REGULAR SUBJECT CARDS (STAGE 1–5) ── */
                      <div className="sd-grid-3">
                        {subjects.map((sub, i) => {
                          if (!sub) return null;
                          const subTitle = sub.name || 'Subject';
                          const style = getSubjectStyle(subTitle, isLight);
                          const sName = subTitle.toLowerCase();

                          return (
                            <motion.div
                              key={sub.id || i}
                              className="sd-subject-card"
                              initial={{ opacity: 0, y: 14 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: Math.min(i * 0.05, 0.25), duration: 0.28 }}
                              whileTap={{ scale: 0.985 }}
                              onClick={() => handleOpenSubject(sub)}
                            >
                              {isLight && (
                                <div style={{
                                  position: 'absolute',
                                  top: 0,
                                  left: 0,
                                  right: 0,
                                  height: 4,
                                  background: style.bar || style.btnBg,
                                }} />
                              )}
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                                <div>
                                  <h3 style={{ fontSize: subTitle.length > 15 ? '1.15rem' : '1.3rem', fontWeight: 800, margin: 0, color: style.color, lineHeight: 1.2 }}>
                                    {subTitle}
                                  </h3>
                                  <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: '0.4rem', marginBottom: 0, fontWeight: 600, lineHeight: 1.45, maxWidth: '215px' }}>
                                    {sub.description || 'Explore strands, 3D labs, worksheets & challenge quests.'}
                                  </p>
                                </div>
                                {(() => {
                                  const isEnglish = sName.includes('english');
                                  const isMath = sName.includes('math') || sName.includes('arithmetic');
                                  const isScience = sName.includes('science');
                                  const isGlobal = sName.includes('global') || sName.includes('perspective');
                                  const isLottie = isEnglish || isMath || isScience || isGlobal;
                                  const lottieSrc = isEnglish
                                    ? '/english_animation.json'
                                    : isMath
                                    ? '/maths_animation.json'
                                    : isScience
                                    ? '/Science_animation.json'
                                    : isGlobal
                                    ? '/globe_animation.json'
                                    : null;

                                  return (
                                    <div
                                      className={`sd-subject-icon ${isLottie ? '' : 'shadow-inner'}`}
                                      style={{ background: isLottie ? 'transparent' : style.iconBg, overflow: 'hidden' }}
                                    >
                                      {isLottie ? (
                                        <SafeLottie
                                          src={lottieSrc}
                                          style={{ width: '85px', height: '85px' }}
                                          fallbackIcon={<span style={{ fontSize: '2.5rem' }}>{style.avatar}</span>}
                                          lazy={false}
                                        />
                                      ) : (
                                        style.avatar
                                      )}
                                    </div>
                                  );
                                })()}
                              </div>

                              <button
                                type="button"
                                className="sd-subj-btn"
                                style={{ background: style.btnBg, whiteSpace: 'nowrap' }}
                                aria-label={`Open ${subTitle}`}
                              >
                                Open {
                                  sName.includes('global') || sName.includes('perspective')
                                    ? 'Global'
                                    : sName.includes('math')
                                    ? 'Maths'
                                    : subTitle.length > 16
                                    ? 'Module'
                                    : subTitle
                                } <ArrowRight size={14} />
                              </button>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Bottom Superstar Mascot Banner */}
              <div className="sd-superstar-banner">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                  <div style={{ width: '100px', height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <SafeLottie
                      src="/Cute Tiger_animation.json"
                      style={{ width: '100%', height: '100%' }}
                      fallbackIcon={<span style={{ fontSize: '2.75rem' }}>⭐</span>}
                      lazy={true}
                    />
                  </div>
                  <div>
                    <h2 className="sd-superstar-title" style={{ fontSize: '1.5rem', fontWeight: 900, letterSpacing: '-0.02em', color: 'var(--cream)', lineHeight: 1.25, margin: 0 }}>
                      {isTeacher ? 'Inspire every learner today! ⭐' : 'Keep going, superstar! ⭐'}
                    </h2>
                    <div className="sd-superstar-sub" style={{ fontSize: '0.96rem', color: 'var(--muted)', marginTop: '0.35rem', fontWeight: 700, lineHeight: 1.4 }}>
                      {isTeacher
                        ? 'Use the stage filter, 3D simulations, and Explanation Board to make every lesson unforgettable!'
                        : 'Every lesson brings you one step closer to your dreams!'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Dashboard Feedback Section */}
              <FeedbackWidget variant="dashboard" />
            </motion.div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              VIEW 2: SELECTED SUBJECT → STRANDS (Full Page)
          ════════════════════════════════════════════════════════════════ */}
          {viewLevel === 'strands' && selectedSubject && (
            <motion.div
              key={`view-strands-${selectedSubject.id}`}
              initial={{ opacity: 0, x: 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -28 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}
            >
              {/* Top Back & Breadcrumb Bar */}
              <div className="sd-drill-topbar">
                <button
                  type="button"
                  className="sd-back-pill"
                  onClick={() => { setSelectedSubject(null); setSelectedStrand(null); setSelectedTopic(null); }}
                >
                  <ArrowLeft size={16} />
                  <span>All Subjects</span>
                </button>

                <div className="sd-breadcrumbs" aria-label="Breadcrumb">
                  <button
                    type="button"
                    className="sd-crumb-btn"
                    onClick={() => { setSelectedSubject(null); setSelectedStrand(null); setSelectedTopic(null); }}
                  >
                    Subjects
                  </button>
                  <ChevronRight size={14} />
                  <span className="sd-crumb-current">{selectedSubject.name}</span>
                </div>
              </div>

              {/* Subject Focus Header */}
              <div
                className="sd-focus-banner"
                style={{
                  borderColor: isLight
                    ? (selectedSubStyle?.borderLight || '#C7D2FE')
                    : `${selectedSubStyle?.color || '#8B5CF6'}55`,
                  background: isLight
                    ? (selectedSubStyle?.lightBanner || 'linear-gradient(125deg, #EEF2FF 0%, #FFFFFF 65%)')
                    : `linear-gradient(135deg, ${selectedSubStyle?.iconBg || 'rgba(139,92,246,0.14)'} 0%, var(--navy2) 65%)`,
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{
                      fontSize: '0.72rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.07em',
                      padding: '0.3rem 0.85rem', borderRadius: '999px',
                      background: selectedSubStyle?.iconBg || (isLight ? '#EEF2FF' : 'rgba(139,92,246,0.18)'),
                      color: selectedSubStyle?.color || (isLight ? '#4338CA' : '#A78BFA'),
                      border: `1px solid ${isLight ? (selectedSubStyle?.borderLight || '#C7D2FE') : `${selectedSubStyle?.color || '#8B5CF6'}44`}`,
                    }}>
                      {selectedSubject.class_name || stageName || 'Subject'}
                    </span>
                    <span style={{
                      fontSize: '0.74rem', fontWeight: 800, padding: '0.3rem 0.85rem', borderRadius: '999px',
                      background: isLight ? '#F8FAFC' : 'var(--card-bg)',
                      border: isLight ? '1px solid #E2E8F0' : '1px solid var(--card-bdr)',
                      color: isLight ? '#334155' : 'var(--muted)',
                    }}>
                      {loadingTopics ? 'Loading strands…' : `${topics.length} ${topics.length === 1 ? 'Strand' : 'Strands'}`}
                    </span>
                  </div>
                  <h1 className="sd-focus-title">{selectedSubject.name}</h1>
                  <p className="sd-focus-sub">
                    {selectedSubject.description || 'Pick a strand below to explore its topics, simulations, coloring sheets, and quests.'}
                  </p>
                </div>

                <div style={{ width: '96px', height: '96px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, borderRadius: '24px', background: selectedSubLottie ? 'transparent' : selectedSubStyle?.iconBg }}>
                  {selectedSubLottie ? (
                    <SafeLottie
                      src={selectedSubLottie}
                      style={{ width: '96px', height: '96px' }}
                      fallbackIcon={<span style={{ fontSize: '2.8rem' }}>{selectedSubStyle?.avatar || '📚'}</span>}
                      lazy={false}
                    />
                  ) : (
                    <span style={{ fontSize: '2.8rem' }}>{selectedSubStyle?.avatar || '📚'}</span>
                  )}
                </div>
              </div>

              {/* Full-Page Strands Card Grid */}
              <div>
                <h2 className="sd-section-title" style={{ fontSize: '1.25rem', margin: '0 0 1rem' }}>
                  <Activity size={19} style={{ color: selectedSubStyle?.color || 'var(--cyan)' }} />
                  <span>Select a Strand</span>
                </h2>

                {loadingTopics ? (
                  <div className="sd-drill-grid">
                    {Array(6).fill(0).map((_, i) => (
                      <Skeleton key={i} style={{ height: 148, borderRadius: 24 }} />
                    ))}
                  </div>
                ) : topics.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3.5rem 1.5rem', borderRadius: 24, background: 'var(--navy2)', border: '2px dashed var(--card-bdr)', color: 'var(--muted)', fontWeight: 700 }}>
                    No strands added for {selectedSubject.name} yet.
                  </div>
                ) : (
                  <div className="sd-drill-grid">
                    {topics.map((root, idx) => {
                      const subCount = allTopics.filter((t) => t.parent_topic_id === root.id).length;
                      return (
                        <motion.button
                          key={root.id}
                          type="button"
                          className="sd-drill-card"
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: Math.min(idx * 0.04, 0.25), duration: 0.25 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleOpenStrand(root)}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9rem' }}>
                            <div
                              className="sd-drill-num"
                              style={{
                                background: selectedSubStyle?.iconBg || (isLight ? '#EEF2FF' : 'rgba(139, 92, 246, 0.16)'),
                                color: selectedSubStyle?.color || (isLight ? '#4338CA' : '#A78BFA'),
                                border: `1.5px solid ${isLight ? (selectedSubStyle?.borderLight || '#C7D2FE') : `${selectedSubStyle?.color || '#8B5CF6'}40`}`,
                              }}
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </div>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <h3 className="sd-drill-card-title">{root.name}</h3>
                              {root.description && (
                                <p className="sd-drill-card-desc">{root.description}</p>
                              )}
                            </div>
                          </div>

                          <div className="sd-drill-card-footer">
                            <span style={{
                              fontSize: '0.74rem', fontWeight: 800, padding: '0.26rem 0.78rem', borderRadius: '999px',
                              background: isLight ? '#EEF2FF' : 'rgba(139, 92, 246, 0.14)',
                              border: isLight ? '1px solid #C7D2FE' : '1px solid rgba(139, 92, 246, 0.28)',
                              color: isLight ? '#4338CA' : 'var(--violet-l)',
                            }}>
                              {subCount > 0 ? `${subCount} ${subCount === 1 ? 'Topic' : 'Topics'}` : 'Open Lessons'}
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.82rem', fontWeight: 800, color: selectedSubStyle?.color || (isLight ? '#4F46E5' : 'var(--cyan)') }}>
                              <span>Explore</span>
                              <ArrowRight size={14} />
                            </span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              VIEW 3: SELECTED STRAND → SUB-STRAND TOPICS (Full Page)
          ════════════════════════════════════════════════════════════════ */}
          {viewLevel === 'topics' && selectedSubject && selectedStrand && (
            <motion.div
              key={`view-topics-${selectedStrand.id}`}
              initial={{ opacity: 0, x: 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -28 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}
            >
              {/* Top Back & Breadcrumb Bar */}
              <div className="sd-drill-topbar">
                <button
                  type="button"
                  className="sd-back-pill"
                  onClick={() => { setSelectedStrand(null); setSelectedTopic(null); }}
                >
                  <ArrowLeft size={16} />
                  <span>Back to {selectedSubject.name}</span>
                </button>

                <div className="sd-breadcrumbs" aria-label="Breadcrumb">
                  <button
                    type="button"
                    className="sd-crumb-btn"
                    onClick={() => { setSelectedSubject(null); setSelectedStrand(null); setSelectedTopic(null); }}
                  >
                    Subjects
                  </button>
                  <ChevronRight size={14} />
                  <button
                    type="button"
                    className="sd-crumb-btn"
                    onClick={() => { setSelectedStrand(null); setSelectedTopic(null); }}
                  >
                    {selectedSubject.name}
                  </button>
                  <ChevronRight size={14} />
                  <span className="sd-crumb-current">{selectedStrand.name}</span>
                </div>
              </div>

              {/* Strand Focus Header */}
              <div
                className="sd-focus-banner"
                style={{
                  borderColor: isLight ? '#BAE6FD' : 'rgba(6, 182, 212, 0.35)',
                  background: isLight
                    ? 'linear-gradient(125deg, #F0F9FF 0%, #FFFFFF 65%)'
                    : 'linear-gradient(135deg, rgba(6, 182, 212, 0.14) 0%, var(--navy2) 65%)',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{
                      fontSize: '0.72rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.07em',
                      padding: '0.3rem 0.85rem', borderRadius: '999px',
                      background: selectedSubStyle?.iconBg || (isLight ? '#EEF2FF' : 'rgba(139,92,246,0.18)'),
                      color: selectedSubStyle?.color || (isLight ? '#4338CA' : '#A78BFA'),
                      border: `1px solid ${isLight ? (selectedSubStyle?.borderLight || '#C7D2FE') : `${selectedSubStyle?.color || '#8B5CF6'}44`}`,
                    }}>
                      {selectedSubject.name}
                    </span>
                    <span style={{
                      fontSize: '0.74rem', fontWeight: 800, padding: '0.3rem 0.85rem', borderRadius: '999px',
                      background: isLight ? '#E0F2FE' : 'rgba(6, 182, 212, 0.14)',
                      border: isLight ? '1px solid #BAE6FD' : '1px solid rgba(6, 182, 212, 0.3)',
                      color: isLight ? '#0369A1' : 'var(--cyan)',
                    }}>
                      {activeSubtopics.length} {activeSubtopics.length === 1 ? 'Sub-strand Topic' : 'Sub-strand Topics'}
                    </span>
                  </div>
                  <h1 className="sd-focus-title">{selectedStrand.name}</h1>
                  <p className="sd-focus-sub">
                    {selectedStrand.description || 'Choose a topic below to open its interactive mock quests, coloring sheets, 3D simulators, and study stories.'}
                  </p>
                </div>
              </div>

              {/* Full-Page Sub-strand Topics Grid */}
              <div>
                <h2 className="sd-section-title" style={{ fontSize: '1.25rem', margin: '0 0 1rem' }}>
                  <BookOpen size={19} style={{ color: 'var(--cyan)' }} />
                  <span>Select a Topic</span>
                </h2>

                <div className="sd-drill-grid">
                  {activeSubtopics.map((sub, sIdx) => (
                    <motion.button
                      key={sub.id}
                      type="button"
                      className="sd-drill-card"
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(sIdx * 0.04, 0.25), duration: 0.25 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedTopic(sub)}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9rem' }}>
                        <div
                          className="sd-drill-num"
                          style={{
                            background: isLight ? '#E0F2FE' : 'linear-gradient(135deg, rgba(6, 182, 212, 0.2), rgba(139, 92, 246, 0.2))',
                            color: isLight ? '#0369A1' : 'var(--cyan)',
                            border: isLight ? '1.5px solid #BAE6FD' : '1.5px solid rgba(6, 182, 212, 0.35)',
                          }}
                        >
                          <BookOpen size={18} />
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <h3 className="sd-drill-card-title">{sub.name}</h3>
                          {sub.description && (
                            <p className="sd-drill-card-desc">{sub.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="sd-drill-card-footer">
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)' }}>
                          Topic {sIdx + 1} of {activeSubtopics.length}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.82rem', fontWeight: 800, color: isLight ? '#0284C7' : 'var(--cyan)' }}>
                          <span>Open Arena</span>
                          <ArrowRight size={14} />
                        </span>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              VIEW 4: SELECTED TOPIC → INTERACTIVE LEARNING ARENA (Full Page)
          ════════════════════════════════════════════════════════════════ */}
          {viewLevel === 'content' && selectedSubject && selectedTopic && (
            <motion.div
              key={`view-content-${selectedTopic.id}`}
              initial={{ opacity: 0, x: 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -28 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}
            >
              {/* Top Back & Full Clickable Breadcrumb Bar */}
              <div className="sd-drill-topbar">
                <button
                  type="button"
                  className="sd-back-pill"
                  onClick={handleBackFromContent}
                >
                  <ArrowLeft size={16} />
                  <span>
                    {selectedStrand && selectedTopic.id === selectedStrand.id
                      ? `Back to ${selectedSubject.name}`
                      : `Back to ${selectedStrand?.name || 'Topics'}`}
                  </span>
                </button>

                <div className="sd-breadcrumbs" aria-label="Breadcrumb">
                  <button
                    type="button"
                    className="sd-crumb-btn"
                    onClick={() => { setSelectedSubject(null); setSelectedStrand(null); setSelectedTopic(null); }}
                  >
                    Subjects
                  </button>
                  <ChevronRight size={14} />
                  <button
                    type="button"
                    className="sd-crumb-btn"
                    onClick={() => { setSelectedStrand(null); setSelectedTopic(null); }}
                  >
                    {selectedSubject.name}
                  </button>
                  {selectedStrand && selectedTopic.id !== selectedStrand.id && (
                    <>
                      <ChevronRight size={14} />
                      <button
                        type="button"
                        className="sd-crumb-btn"
                        onClick={() => setSelectedTopic(null)}
                      >
                        {selectedStrand.name}
                      </button>
                    </>
                  )}
                  <ChevronRight size={14} />
                  <span className="sd-crumb-current">{selectedTopic.name}</span>
                </div>
              </div>

              {/* Topic Focus Header */}
              <div
                className="sd-focus-banner"
                style={{
                  borderColor: isLight ? '#DDD6FE' : 'rgba(139, 92, 246, 0.35)',
                  background: isLight
                    ? 'linear-gradient(125deg, #F5F3FF 0%, #FFFFFF 65%)'
                    : 'linear-gradient(135deg, rgba(139, 92, 246, 0.14) 0%, var(--navy2) 65%)',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{
                      fontSize: '0.72rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.07em',
                      padding: '0.3rem 0.85rem', borderRadius: '999px',
                      background: selectedSubStyle?.iconBg || (isLight ? '#EEF2FF' : 'rgba(139,92,246,0.18)'),
                      color: selectedSubStyle?.color || (isLight ? '#4338CA' : '#A78BFA'),
                      border: `1px solid ${isLight ? (selectedSubStyle?.borderLight || '#C7D2FE') : `${selectedSubStyle?.color || '#8B5CF6'}44`}`,
                    }}>
                      {selectedSubject.name}
                    </span>
                    {selectedStrand && selectedTopic.id !== selectedStrand.id && (
                      <span style={{
                        fontSize: '0.74rem', fontWeight: 800, padding: '0.3rem 0.85rem', borderRadius: '999px',
                        background: isLight ? '#E0F2FE' : 'rgba(6, 182, 212, 0.14)',
                        border: isLight ? '1px solid #BAE6FD' : '1px solid rgba(6, 182, 212, 0.3)',
                        color: isLight ? '#0369A1' : 'var(--cyan)',
                      }}>
                        {selectedStrand.name}
                      </span>
                    )}
                  </div>
                  <h1 className="sd-focus-title">{selectedTopic.name}</h1>
                  <p className="sd-focus-sub">
                    {selectedTopic.description || 'Interactive mock quests, coloring sheets, 3D simulators, and study adventure lessons.'}
                  </p>
                </div>
              </div>

              {/* Full-Page Interactive Content Arena */}
              <div style={{
                background: 'var(--navy2)',
                border: isLight ? '1.5px solid #E2E8F0' : '1.5px solid var(--card-bdr)',
                borderRadius: '24px',
                padding: '1.4rem 1.55rem',
                boxShadow: isLight ? '0 8px 26px rgba(15, 23, 42, 0.05)' : '0 10px 28px rgba(0, 0, 0, 0.2)'
              }}>
                {loadingContents ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <Skeleton style={{ height: 44, borderRadius: 14, maxWidth: 340 }} />
                    {Array(2).fill(0).map((_, i) => (
                      <Skeleton key={i} style={{ height: 72, borderRadius: 18 }} />
                    ))}
                  </div>
                ) : availableTabs.length === 0 ? (
                  renderEmptyState('default', isLight)
                ) : (
                  <>
                    {/* Compact Arena Header — Clean single-category header OR compact left-aligned segmented tabs */}
                    {(() => {
                      const totalAvailable = availableTabs.reduce((sum, tab) => sum + tab.count, 0);
                      return (
                        <div className="sd-arena-header">
                          {availableTabs.length === 1 ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                              <span style={{
                                fontFamily: 'Outfit, sans-serif',
                                fontSize: '1.05rem',
                                fontWeight: 800,
                                color: 'var(--cream)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.45rem'
                              }}>
                                {availableTabs[0].label}
                              </span>
                              <span style={{
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                padding: '0.2rem 0.65rem',
                                borderRadius: '999px',
                                background: isLight ? '#EEF2FF' : 'rgba(99, 102, 241, 0.16)',
                                border: isLight ? '1px solid #C7D2FE' : '1px solid rgba(129, 140, 248, 0.28)',
                                color: isLight ? '#4338CA' : '#A5B4FC',
                              }}>
                                {availableTabs[0].count} {availableTabs[0].count === 1 ? 'Item' : 'Items'}
                              </span>
                            </div>
                          ) : (
                            <div className="sd-tabs-bar" role="tablist" aria-label="Learning Resource Tabs">
                              {availableTabs.map((t) => (
                                <button
                                  key={t.id}
                                  role="tab"
                                  aria-selected={activeTab === t.id}
                                  aria-label={`${t.label} (${t.count} items)`}
                                  className={`sd-tab-btn ${activeTab === t.id ? 'active' : ''}`}
                                  onClick={() => setActiveTab(t.id)}
                                >
                                  <span>{t.label}</span>
                                  <span style={{
                                    fontSize: '0.7rem',
                                    fontWeight: 800,
                                    padding: '0.1rem 0.48rem',
                                    borderRadius: '999px',
                                    background: activeTab === t.id
                                      ? (isLight ? '#EEF2FF' : 'rgba(255,255,255,0.16)')
                                      : (isLight ? '#E2E8F0' : 'rgba(255,255,255,0.08)'),
                                    color: activeTab === t.id
                                      ? (isLight ? '#4338CA' : '#FFFFFF')
                                      : (isLight ? '#475569' : 'var(--muted)')
                                  }}>
                                    {t.count}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}

                          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--muted)' }}>
                            {totalAvailable} {totalAvailable === 1 ? 'resource' : 'resources'} available
                          </span>
                        </div>
                      );
                    })()}

                    {/* Resource Lists */}
                    <div>
                        {activeTab === 'notes' && (
                          notesAndVideos.length === 0 ? (
                            renderEmptyState('notes', isLight)
                          ) : (
                            notesAndVideos.map((c) => {
                              const isAnim = c.content_type === 'animation' || c.content_type === 'simulator' || c.content_type === 'simulation' || Boolean(c.animation_id);
                              return (
                                <div key={c.id} id={`resource-card-${c.id}`} className={`sd-resource-card ${highlightedItemId === c.id ? 'highlighted-voice-item' : ''}`}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                    <div className="sd-res-icon-wrapper" style={{
                                      background: isLight
                                        ? (isAnim ? '#E0F2FE' : (c.content_type === 'video' ? '#EEF2FF' : '#ECFEFF'))
                                        : (isAnim ? 'rgba(6, 182, 212, 0.18)' : (c.content_type === 'video' ? 'rgba(139, 92, 246, 0.15)' : 'rgba(6, 182, 212, 0.15)'))
                                    }}>
                                      {isAnim ? '✨' : (c.content_type === 'video' ? '🎥' : '📖')}
                                    </div>
                                    <div>
                                      <div style={{ fontSize: '0.92rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                        <span>{c.title}</span>
                                        {c.is_premium && (
                                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '50px', background: isLight ? '#FEF3C7' : 'rgba(245,158,11,0.18)', border: isLight ? '1px solid #F59E0B' : '1px solid rgba(245,158,11,0.4)', color: isLight ? '#B45309' : '#FCD34D', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.04em', boxShadow: isLight ? 'none' : '0 0 10px rgba(245,158,11,0.2)' }}>
                                            <Crown size={11} style={{ fill: '#F59E0B', color: '#F59E0B' }} />
                                            VIP Premium
                                          </span>
                                        )}
                                      </div>
                                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>
                                        {isAnim ? 'Interactive 3D Study Adventure' : (c.content_type === 'video' ? 'Watch Video Story' : 'Read Illustrated Story Book')}
                                      </div>
                                    </div>
                                  </div>
                                  <button
                                    className="sd-subj-btn"
                                    style={{
                                      background: c.is_premium && !user?.is_premium
                                        ? 'linear-gradient(135deg, #7C3AED 0%, #F59E0B 100%)'
                                        : (isAnim ? 'linear-gradient(135deg, #0284C7 0%, #3B82F6 100%)' : (c.content_type === 'video' ? 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' : 'linear-gradient(135deg, #0284C7 0%, #0EA5E9 100%)')),
                                      margin: 0
                                    }}
                                    onClick={() => {
                                      if (c.is_premium && !user?.is_premium) {
                                        setPremiumModalContent(c);
                                      } else if (isAnim) {
                                        handleOpenAnimation(c);
                                      } else if (c.content_type === 'video') {
                                        handleOpenVideo(c);
                                      } else {
                                        handleOpenNote(c);
                                      }
                                    }}
                                  >
                                    {c.is_premium && !user?.is_premium ? <Lock size={14} /> : (c.content_type === 'video' || isAnim ? <Play size={14} /> : <Eye size={14} />)}
                                    {c.is_premium && !user?.is_premium ? 'Unlock VIP' : (isAnim ? 'Launch Adventure' : (c.content_type === 'video' ? 'Watch Story' : 'Read Story'))}
                                  </button>
                                </div>
                              );
                            })
                          )
                        )}

                        {activeTab === 'simulators' && (
                          simulators.length === 0 ? (
                            renderEmptyState('simulators', isLight)
                          ) : (
                            simulators.map((c) => (
                              <div key={c.id} id={`resource-card-${c.id}`} className={`sd-resource-card ${highlightedItemId === c.id ? 'highlighted-voice-item' : ''}`}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                  <div className="sd-res-icon-wrapper" style={{ background: isLight ? '#ECFDF5' : 'rgba(16, 185, 129, 0.15)' }}>
                                    🎮
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.92rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                      <span>{c.title}</span>
                                      {c.is_premium && (
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '50px', background: isLight ? '#FEF3C7' : 'rgba(245,158,11,0.18)', border: isLight ? '1px solid #F59E0B' : '1px solid rgba(245,158,11,0.4)', color: isLight ? '#B45309' : '#FCD34D', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.04em', boxShadow: isLight ? 'none' : '0 0 10px rgba(245,158,11,0.2)' }}>
                                          <Crown size={11} style={{ fill: '#F59E0B', color: '#F59E0B' }} />
                                          VIP Premium
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>Playful 3D Simulation Game</div>
                                  </div>
                                </div>
                                <button 
                                  className="sd-subj-btn" 
                                  style={{ background: c.is_premium && !user?.is_premium ? 'linear-gradient(135deg, #7C3AED 0%, #F59E0B 100%)' : 'linear-gradient(135deg, #10B981 0%, #059669 100%)', margin: 0 }}
                                  onClick={() => {
                                    if (c.is_premium && !user?.is_premium) {
                                      setPremiumModalContent(c);
                                    } else {
                                      handleOpenAnimation(c);
                                    }
                                  }}
                                >
                                  {c.is_premium && !user?.is_premium ? <Lock size={14} /> : <Play size={14} />}
                                  {c.is_premium && !user?.is_premium ? 'Unlock VIP' : 'Play Game'}
                                </button>
                              </div>
                            ))
                          )
                        )}

                        {activeTab === 'worksheets' && (
                          worksheets.length === 0 ? (
                            renderEmptyState('worksheets', isLight)
                          ) : (
                            worksheets.map((c) => (
                              <div key={c.id} id={`resource-card-${c.id}`} className={`sd-resource-card ${highlightedItemId === c.id ? 'highlighted-voice-item' : ''}`}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                  <div className="sd-res-icon-wrapper" style={{ background: isLight ? '#FFFBEB' : 'rgba(245, 158, 11, 0.15)' }}>
                                    🎨
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.92rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                      <span>{c.title}</span>
                                      {c.is_premium && (
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '50px', background: isLight ? '#FEF3C7' : 'rgba(245,158,11,0.18)', border: isLight ? '1px solid #F59E0B' : '1px solid rgba(245,158,11,0.4)', color: isLight ? '#B45309' : '#FCD34D', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.04em', boxShadow: isLight ? 'none' : '0 0 10px rgba(245,158,11,0.2)' }}>
                                          <Crown size={11} style={{ fill: '#F59E0B', color: '#F59E0B' }} />
                                          VIP Premium
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>Drawable Coloring Sheet</div>
                                  </div>
                                </div>
                                <button 
                                  className="sd-subj-btn" 
                                  style={{ background: c.is_premium && !user?.is_premium ? 'linear-gradient(135deg, #7C3AED 0%, #F59E0B 100%)' : 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)', margin: 0 }}
                                  onClick={() => {
                                    if (c.is_premium && !user?.is_premium) {
                                      setPremiumModalContent(c);
                                    } else {
                                      handleOpenWorksheet(c);
                                    }
                                  }}
                                >
                                  {c.is_premium && !user?.is_premium ? <Lock size={14} /> : <Eye size={14} />}
                                  {c.is_premium && !user?.is_premium ? 'Unlock VIP' : 'Start Sketching'}
                                </button>
                              </div>
                            ))
                          )
                        )}

                        {activeTab === 'exams' && (
                          <div>
                            <div style={{
                              background: isLight
                                ? 'linear-gradient(135deg, #FFFBEB 0%, #F5F3FF 100%)'
                                : 'linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(124, 58, 237, 0.12) 100%)',
                              border: isLight ? '1px solid #FDE68A' : '1.5px solid rgba(245, 158, 11, 0.35)',
                              borderRadius: '18px',
                              padding: '0.85rem 1.15rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.75rem',
                              marginBottom: '1rem',
                              boxShadow: isLight ? '0 3px 12px rgba(245, 158, 11, 0.08)' : '0 4px 15px rgba(0,0,0,0.06)'
                            }}>
                              <div style={{ fontSize: '1.3rem', flexShrink: 0 }}>
                                📝
                              </div>
                              <div style={{ fontSize: '0.84rem', fontWeight: 600, color: isLight ? '#334155' : 'var(--cream)', lineHeight: 1.45, flex: 1 }}>
                                {isTeacher ? (
                                  <>
                                    <strong style={{ color: isLight ? '#B45309' : '#FBBF24', fontWeight: 800 }}>Teacher Mode:</strong> Preview any assessment quest below, or assign exams and track student progress from{' '}
                                    <button
                                      type="button"
                                      onClick={() => navigate('/classrooms')}
                                      style={{ background: 'none', border: 'none', color: isLight ? '#4F46E5' : '#38BDF8', fontWeight: 800, cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                                    >
                                      My Classrooms
                                    </button>.
                                  </>
                                ) : (
                                  <>
                                    <strong style={{ color: isLight ? '#B45309' : '#FBBF24', fontWeight: 800 }}>Note:</strong> No robots marking here! 🤖 Your answers go to your teacher, because reasoning matters just as much as the final answer.
                                  </>
                                )}
                              </div>
                            </div>

                            {exams.length === 0 ? (
                              renderEmptyState('exams', isLight)
                            ) : (
                              exams.map((e) => {
                              const isAttempted = attemptedExamIds.has(e.id);
                              const isLocked = e.is_premium && !user?.is_premium;

                              return (
                                <div key={e.id} id={`resource-card-${e.id}`} className={`sd-resource-card ${highlightedItemId === e.id ? 'highlighted-voice-item' : ''}`}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                    <div className="sd-res-icon-wrapper" style={{ background: isLight ? '#FEF2F2' : 'rgba(239, 68, 68, 0.15)' }}>
                                      🏆
                                    </div>
                                    <div>
                                      <div style={{ fontSize: '0.92rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                        <span>{e.title}</span>
                                        {e.is_premium && (
                                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '50px', background: isLight ? '#FEF3C7' : 'rgba(245,158,11,0.18)', border: isLight ? '1px solid #F59E0B' : '1px solid rgba(245,158,11,0.4)', color: isLight ? '#B45309' : '#FCD34D', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.04em', boxShadow: isLight ? 'none' : '0 0 10px rgba(245,158,11,0.2)' }}>
                                            <Crown size={11} style={{ fill: '#F59E0B', color: '#F59E0B' }} />
                                            VIP Premium
                                          </span>
                                        )}
                                        {isAttempted && (
                                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '50px', background: isLight ? '#ECFDF5' : 'rgba(16, 185, 129, 0.18)', border: isLight ? '1px solid #A7F3D0' : '1px solid rgba(16, 185, 129, 0.4)', color: isLight ? '#047857' : '#34D399', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                            <CheckCircle size={11} />
                                            Attempted
                                          </span>
                                        )}
                                      </div>
                                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>⏱️ {e.duration_minutes} Mins Challenge Quest</div>
                                    </div>
                                  </div>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    {isLocked ? (
                                      <button
                                        className="sd-subj-btn"
                                        style={{ background: 'linear-gradient(135deg, #7C3AED 0%, #F59E0B 100%)', margin: 0 }}
                                        onClick={() => setPremiumModalContent(e)}
                                      >
                                        <Lock size={14} />
                                        Unlock VIP
                                      </button>
                                    ) : isAttempted ? (
                                      <>
                                        <button
                                          className="sd-subj-btn"
                                          style={{ background: 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)', margin: 0, padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
                                          onClick={() => navigate(`/exams/${e.id}/result`)}
                                        >
                                          📑 Show My Answer
                                        </button>
                                        <button
                                          className="sd-subj-btn"
                                          style={{ background: 'linear-gradient(135deg, #7C3AED 0%, #8B5CF6 100%)', margin: 0, padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
                                          onClick={() => navigate(`/exams/${e.id}/take?retake=true`)}
                                        >
                                          🔄 Appear Again
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        className="sd-subj-btn"
                                        style={{ background: 'linear-gradient(135deg, #EF4444 0%, #F87171 100%)', margin: 0 }}
                                        onClick={() => navigate(`/exams/${e.id}/take`)}
                                      >
                                        <CheckCircle size={14} />
                                        Start Quest
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                        )}
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Custom Protected PDF Reader Modal */}
        <Suspense fallback={null}>
          {!!pdfUrl && (
            <PdfViewerModal
              open={!!pdfUrl}
              onClose={() => setPdfUrl(null)}
              pdfUrl={typeof pdfUrl === 'string' ? pdfUrl : (pdfUrl?.url || pdfUrl?.file_url)}
              title={selectedNoteTitle || 'Cambridge Primary Story Book'}
            />
          )}
        </Suspense>

        {/* Modal: Mux Video Player */}
        <Modal open={!!videoToken} onClose={() => setVideoToken(null)} title={selectedVideoContent?.title || 'Video Lesson'} size="md">
          <div style={{ width: '100%', aspectRatio: '16/9', overflow: 'hidden', borderRadius: '12px', background: '#000' }}>
            <Suspense fallback={<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94A3B8' }}>Loading video...</div>}>
              {videoToken && (
                <MuxPlayer
                  playbackId={videoToken}
                  metadataVideoTitle={selectedVideoContent?.title}
                  primaryColor="#7C3AED"
                  accentColor="#00D4FF"
                  style={{ width: '100%', height: '100%' }}
                />
              )}
            </Suspense>
          </div>
        </Modal>

        {/* Modal: Interactive 3D Simulation Player */}
        <Modal open={!!activeSimulation} onClose={() => setActiveSimulation(null)} title={activeSimulation?.title || 'Interactive 3D Simulation'} size="lg">
          <div style={{ height: '75vh', width: '100%', borderRadius: '14px', overflow: 'hidden', background: '#000', border: '1px solid rgba(255,255,255,0.08)' }}>
            {activeSimulation && (
              <iframe
                srcDoc={activeSimulation.html_content}
                title={activeSimulation.title || 'Interactive 3D Simulation'}
                style={{ border: 'none', width: '100%', height: '100%' }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            )}
          </div>
        </Modal>

        {/* Modal: Premium VIP Upgrade Request */}
        <Modal
          open={!!premiumModalContent}
          onClose={() => setPremiumModalContent(null)}
          title="Premium VIP Access Required"
          size="sm"
        >
          <div style={{ textAlign: 'center', padding: '1rem 0' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '20px', background: 'linear-gradient(135deg, rgba(245,158,11,0.2) 0%, rgba(124,58,237,0.2) 100%)', border: '2px solid rgba(245,158,11,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', boxShadow: '0 0 25px rgba(245,158,11,0.25)' }}>
              <Crown size={32} style={{ fill: '#F59E0B', color: '#F59E0B' }} />
            </div>

            <h3 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.25rem', fontWeight: 900, color: isLight ? '#0F172A' : '#FFF', marginBottom: '0.5rem' }}>
              Unlock "{premiumModalContent?.title}"
            </h3>

            <p style={{ fontSize: '0.88rem', color: isLight ? '#475569' : '#94A3B8', lineHeight: 1.5, marginBottom: '1.5rem', fontWeight: 600 }}>
              This interactive {premiumModalContent?.content_type || 'learning resource'} is exclusive to Mentara VIP Premium members. Upgrade your account to unlock all worksheets, mock papers, 3D labs, and AI Voice Tutor! 🚀
            </p>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button
                onClick={() => setPremiumModalContent(null)}
                style={{
                  padding: '0.65rem 1.2rem',
                  borderRadius: '12px',
                  background: isLight ? '#F8FAFC' : 'rgba(255,255,255,0.06)',
                  border: isLight ? '1px solid #CBD5E1' : '1px solid rgba(255,255,255,0.12)',
                  color: isLight ? '#334155' : '#94A3B8',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
              <button
                onClick={() => { setPremiumModalContent(null); navigate(isTeacher ? '/premium' : '/student/premium'); }}
                style={{ padding: '0.65rem 1.4rem', borderRadius: '12px', background: 'linear-gradient(135deg, #F59E0B 0%, #7C3AED 100%)', border: 'none', color: '#FFF', fontSize: '0.85rem', fontWeight: 900, cursor: 'pointer', boxShadow: '0 4px 15px rgba(245,158,11,0.3)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <Crown size={15} style={{ fill: '#FFF' }} /> Upgrade to VIP
              </button>
            </div>
          </div>
        </Modal>

        {/* Modal: Interactive Worksheet Drawing Canvas */}
        <Modal
          open={!!activeWorksheetModal}
          onClose={() => {
            setActiveWorksheetModal(null);
            window.activeExamContext = null;
            window.dispatchEvent(new CustomEvent('active-exam-question-changed', { detail: null }));
          }}
          title={activeWorksheetModal?.title || 'Interactive Worksheet'}
          size="full"
          hideHeader={true}
        >
          <Suspense fallback={<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: '#94A3B8' }}>Loading worksheet...</div>}>
            {activeWorksheetModal && (
              <WorksheetCanvas
                imageUrl={activeWorksheetModal.imageUrl}
                contentId={activeWorksheetModal.id}
                title={activeWorksheetModal.title}
                onSubmit={(cid) => {
                  studentApi.trackResource({ contentId: cid, completed: true })
                    .then(() => toast.success('Worksheet submitted successfully! 🎉'))
                    .catch(err => console.error('Failed to submit worksheet:', err));
                }}
                onClose={() => {
                  setActiveWorksheetModal(null);
                  window.activeExamContext = null;
                  window.dispatchEvent(new CustomEvent('active-exam-question-changed', { detail: null }));
                }}
              />
            )}
          </Suspense>
        </Modal>

      </div>
    </PageWrapper>
  );
}
