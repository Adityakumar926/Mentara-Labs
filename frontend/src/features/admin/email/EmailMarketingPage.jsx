import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Mail, Send, Sparkles, Calendar, Settings, Clock, Users, CheckCircle2,
  AlertCircle, RefreshCw, Eye, Plus, Trash2, Edit2, RotateCcw, ShieldCheck,
  Zap, Bell, BookOpen, Check, X, Wand2, Server, Lock, Unlock, ChevronRight,
  UserX, Layers, Palette
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageWrapper, Modal, Button, Input, ConfirmDialog } from '@/components/ui';
import { adminApi } from '@/api/services';
import clsx from 'clsx';
import toast from 'react-hot-toast';

const SMTP_PRESETS = [
  { id: 'gmail',     label: 'Gmail / Workspace', host: 'smtp.gmail.com',       port: '465', secure: 'true',  hint: 'Use a 16-character Google App Password (with 2-Step Verification enabled).' },
  { id: 'zoho',      label: 'Zoho Mail',         host: 'smtp.zoho.in',         port: '465', secure: 'true',  hint: 'Use your Zoho email address and App-Specific Password.' },
  { id: 'hostinger', label: 'Hostinger',         host: 'smtp.hostinger.com',   port: '465', secure: 'true',  hint: 'Use your domain mailbox email and mailbox password.' },
  { id: 'brevo',     label: 'Brevo SMTP',        host: 'smtp-relay.brevo.com', port: '587', secure: 'false', hint: 'Use your Brevo SMTP login email and Brevo SMTP Master Key.' },
  { id: 'custom',    label: 'Custom SMTP',       host: '',                     port: '587', secure: 'false', hint: 'Enter your provider SMTP host, port, and credentials.' },
];

const PERSONALIZATION_TOKENS = [
  { token: '{{first_name}}', label: 'First Name' },
  { token: '{{full_name}}',  label: 'Full Name' },
  { token: '{{stage}}',      label: 'Enrolled Stage' },
  { token: '{{curriculum}}', label: 'Curriculum' },
  { token: '{{plan}}',       label: 'VIP / Free Plan' },
  { token: '{{streak}}',     label: 'Streak Days' },
  { token: '{{role}}',       label: 'Role' },
];

const WEEKDAYS = [
  { value: '0', label: 'Sunday' },
  { value: '1', label: 'Monday' },
  { value: '2', label: 'Tuesday' },
  { value: '3', label: 'Wednesday' },
  { value: '4', label: 'Thursday' },
  { value: '5', label: 'Friday' },
  { value: '6', label: 'Saturday' },
];

const AI_TONES = [
  'Engaging & Warm',
  'Academic & Encouraging',
  'Festive & Joyful',
  'VIP Promo & Exciting',
  'Short & Direct',
];

const BLANK_FESTIVAL = {
  name: '',
  festival_date: '',
  emoji: '🎉',
  accent_color: '#7C3AED',
  subject_template: 'Warm Wishes on Your Celebration, {{first_name}}! 🎉',
  body_template: 'Dear {{first_name}},\n\nWishing you and your family joy, health, and bright learning milestones ahead on Mentara Learning!',
  cta_label: 'Explore Mentara Learning',
  cta_url: '',
  use_ai_personalize: false,
  is_enabled: true,
};

const CSS = `
  .em-root {
    --navy:     #080C16;
    --navy2:    #0D1322;
    --violet:   #7C3AED;
    --cyan:     #00D4FF;
    --cream:    #F5F0E8;
    --lavender: #C4B5FD;
    --card-bg:  rgba(13, 19, 34, 0.78);
    --card-bdr: rgba(255, 255, 255, 0.08);
    font-family: 'Inter', sans-serif;
    color: var(--cream);
  }
  html.light .em-root, .light .em-root {
    --card-bg:  #FFFFFF;
    --card-bdr: #E2E8F0;
    color: #0F172A;
  }

  .em-hero {
    position: relative;
    background: linear-gradient(135deg, rgba(124,58,237,0.2) 0%, rgba(0,212,255,0.09) 55%, rgba(16,185,129,0.06) 100%);
    border: 1px solid rgba(255,255,255,0.1);
    border-radius: 24px;
    padding: 1.9rem 2.25rem;
    overflow: hidden;
    backdrop-filter: blur(20px);
    margin-bottom: 1.5rem;
    box-shadow: 0 18px 45px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.1);
  }
  html.light .em-hero, .light .em-hero {
    background: linear-gradient(135deg, #F5F3FF 0%, #ECFEFF 55%, #FFFFFF 100%);
    border-color: #CBD5E1;
    box-shadow: 0 8px 28px rgba(15,23,42,0.06);
  }
  .em-hero-title {
    font-family: 'Outfit', sans-serif;
    font-size: clamp(1.6rem, 3vw, 2.2rem);
    font-weight: 900;
    letter-spacing: -0.03em;
    background: linear-gradient(135deg, #FFFFFF 0%, #E2E8F0 55%, #C4B5FD 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    line-height: 1.15;
    margin: 0.3rem 0;
  }
  html.light .em-hero-title, .light .em-hero-title {
    background: linear-gradient(135deg, #0F172A 0%, #4F46E5 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .em-stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
    gap: 0.9rem;
    margin-bottom: 1.4rem;
  }
  .em-stat-card {
    background: var(--card-bg);
    border: 1px solid var(--card-bdr);
    border-radius: 18px;
    padding: 1rem 1.15rem;
    display: flex;
    align-items: center;
    gap: 0.85rem;
  }
  .em-stat-icon {
    width: 40px; height: 40px; border-radius: 13px;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .em-stat-val { font-size: 1.35rem; font-weight: 900; line-height: 1.1; }
  .em-stat-lbl { font-size: 0.7rem; font-weight: 600; color: #94A3B8; margin-top: 2px; }

  /* Tabs */
  .em-tabs {
    display: flex; flex-wrap: wrap; gap: 0.5rem;
    padding: 0.45rem; border-radius: 16px;
    background: rgba(13, 19, 34, 0.72);
    border: 1px solid var(--card-bdr);
    margin-bottom: 1.4rem;
  }
  html.light .em-tabs, .light .em-tabs {
    background: #F1F5F9;
  }
  .em-tab-btn {
    display: inline-flex; align-items: center; gap: 0.45rem;
    padding: 0.6rem 1.05rem; border-radius: 12px;
    font-size: 0.8rem; font-weight: 700; color: #94A3B8;
    border: 1px solid transparent; background: transparent;
    cursor: pointer; transition: all 0.2s;
  }
  .em-tab-btn:hover { color: #FFFFFF; background: rgba(255,255,255,0.05); }
  html.light .em-tab-btn:hover, .light .em-tab-btn:hover { color: #0F172A; background: rgba(255,255,255,0.7); }
  .em-tab-btn.active {
    background: linear-gradient(135deg, rgba(124,58,237,0.32), rgba(0,212,255,0.16));
    border-color: rgba(167,139,250,0.45);
    color: #FFFFFF;
    box-shadow: 0 4px 14px rgba(124,58,237,0.22);
  }
  html.light .em-tab-btn.active, .light .em-tab-btn.active {
    background: #FFFFFF;
    border-color: #C4B5FD;
    color: #6D28D9;
    box-shadow: 0 2px 8px rgba(124,58,237,0.12);
  }

  .em-card {
    background: var(--card-bg);
    border: 1px solid var(--card-bdr);
    border-radius: 20px;
    padding: 1.35rem 1.5rem;
    backdrop-filter: blur(18px);
  }

  .em-label {
    display: block; font-size: 0.72rem; font-weight: 700;
    text-transform: uppercase; letter-spacing: 0.05em;
    color: #94A3B8; margin-bottom: 0.4rem;
  }
  .em-input, .em-select, .em-textarea {
    width: 100%;
    background: rgba(8, 12, 22, 0.72);
    border: 1px solid rgba(255,255,255,0.11);
    border-radius: 12px;
    padding: 0.65rem 0.85rem;
    font-size: 0.84rem;
    color: #F8FAFC;
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  html.light .em-input, html.light .em-select, html.light .em-textarea,
  .light .em-input, .light .em-select, .light .em-textarea {
    background: #F8FAFC;
    border-color: #CBD5E1;
    color: #0F172A;
  }
  .em-input:focus, .em-select:focus, .em-textarea:focus {
    border-color: #8B5CF6;
    box-shadow: 0 0 0 3px rgba(139,92,246,0.18);
  }
  .em-select option { background: #0D1322; color: #F8FAFC; }
  html.light .em-select option, .light .em-select option { background: #FFFFFF; color: #0F172A; }

  .em-chip {
    display: inline-flex; align-items: center; gap: 0.3rem;
    padding: 0.28rem 0.65rem; border-radius: 8px;
    font-size: 0.72rem; font-weight: 700;
    background: rgba(124,58,237,0.14); border: 1px solid rgba(167,139,250,0.28);
    color: #C4B5FD; cursor: pointer; transition: all 0.15s;
  }
  .em-chip:hover { background: rgba(124,58,237,0.3); color: #FFFFFF; transform: translateY(-1px); }
  html.light .em-chip, .light .em-chip {
    background: #F5F3FF; border-color: #DDD6FE; color: #6D28D9;
  }

  .em-switch {
    position: relative; width: 44px; height: 24px; border-radius: 999px;
    background: rgba(148,163,184,0.28); border: 1px solid rgba(255,255,255,0.15);
    cursor: pointer; transition: all 0.2s; flex-shrink: 0;
  }
  .em-switch.on {
    background: linear-gradient(135deg, #7C3AED, #06B6D4);
    border-color: rgba(196,181,253,0.45);
  }
  .em-switch-knob {
    position: absolute; top: 2px; left: 2px; width: 18px; height: 18px;
    border-radius: 50%; background: #FFFFFF;
    transition: transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
  }
  .em-switch.on .em-switch-knob { transform: translateX(20px); }

  .em-table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
  .em-table th {
    text-align: left; padding: 0.75rem 0.9rem;
    font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em;
    color: #94A3B8; border-bottom: 1px solid var(--card-bdr);
  }
  .em-table td {
    padding: 0.8rem 0.9rem; border-bottom: 1px solid rgba(255,255,255,0.05);
    vertical-align: middle;
  }
  html.light .em-table td, .light .em-table td { border-bottom-color: #F1F5F9; }
`;

function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={clsx('em-switch', checked && 'on')}
      aria-label={label || 'Toggle'}
    >
      <span className="em-switch-knob" />
    </button>
  );
}

export default function EmailMarketingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = ['studio', 'automations', 'festivals', 'logs', 'smtp'].includes(searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'studio';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);

  // Core data
  const [stats, setStats] = useState(null);
  const [settings, setSettings] = useState({});
  const [festivals, setFestivals] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [unsubscribes, setUnsubscribes] = useState([]);
  const [classes, setClasses] = useState([]);
  const [curriculums, setCurriculums] = useState([]);
  const [allUsers, setAllUsers] = useState([]);

  // Campaign Studio state
  const [campName, setCampName] = useState('');
  const [campSubject, setCampSubject] = useState('Unlock Your Next Learning Milestone, {{first_name}}! 🚀');
  const [campBody, setCampBody] = useState(
    'Hi {{first_name}},\n\nYour {{curriculum}} ({{stage}}) study resources are waiting for you! Jump into interactive 3D simulations, curated notes, and smart practice quizzes to boost your confidence this week.\n\nLog in today and keep your learning streak alive!'
  );
  const [campCtaLabel, setCampCtaLabel] = useState('Explore Mentara Learning');
  const [campCtaUrl, setCampCtaUrl] = useState('');
  const [campBadge, setCampBadge] = useState('Mentara Update');
  const [campEmoji, setCampEmoji] = useState('🚀');
  const [campAccent, setCampAccent] = useState('#7C3AED');
  const [campUseAi, setCampUseAi] = useState(false);

  // Audience Filter
  const [audRole, setAudRole] = useState('all');
  const [audClassId, setAudClassId] = useState('');
  const [audCurrId, setAudCurrId] = useState('');
  const [audPremium, setAudPremium] = useState('');
  const [pickIndividuals, setPickIndividuals] = useState(false);
  const [pickedUserIds, setPickedUserIds] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [audienceCount, setAudienceCount] = useState(0);
  const [audienceSample, setAudienceSample] = useState([]);

  // AI Copywriter
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiTone, setAiTone] = useState('Engaging & Warm');
  const [generatingAi, setGeneratingAi] = useState(false);

  // Live Preview & Test Email
  const [previewUserId, setPreviewUserId] = useState('');
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewSubject, setPreviewSubject] = useState('');
  const [testEmailTo, setTestEmailTo] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [sendingCampaign, setSendingCampaign] = useState(false);

  // SMTP & Settings Save state
  const [savingSettings, setSavingSettings] = useState(false);
  const [verifyingSmtp, setVerifyingSmtp] = useState(false);
  const [showSmtpPass, setShowSmtpPass] = useState(false);

  // Festival Modal state
  const [festModalOpen, setFestModalOpen] = useState(false);
  const [editingFest, setEditingFest] = useState(null);
  const [festForm, setFestForm] = useState(BLANK_FESTIVAL);
  const [savingFest, setSavingFest] = useState(false);
  const [deleteFestId, setDeleteFestId] = useState(null);
  const [sendFestTarget, setSendFestTarget] = useState(null);
  const [sendingFestNow, setSendingFestNow] = useState(false);
  const [festPreviewModal, setFestPreviewModal] = useState(null);

  // Campaign Logs Modal
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [campaignLogs, setCampaignLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [retryingCampId, setRetryingCampId] = useState(null);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, settingsRes, festRes, campRes, unsubRes, clsRes, currRes, usersRes] = await Promise.all([
        adminApi.getEmailStats().catch(() => null),
        adminApi.getEmailSettings().catch(() => null),
        adminApi.getEmailFestivals().catch(() => null),
        adminApi.getEmailCampaigns().catch(() => null),
        adminApi.getEmailUnsubscribes().catch(() => null),
        adminApi.getAllClasses().catch(() => null),
        adminApi.getCurriculums().catch(() => null),
        adminApi.getStudents({ limit: 'all' }).catch(() => null),
      ]);

      if (statsRes?.data?.data) setStats(statsRes.data.data);
      if (settingsRes?.data?.data) {
        setSettings(settingsRes.data.data);
        if (!testEmailTo && settingsRes.data.data.smtp_user) {
          setTestEmailTo(settingsRes.data.data.smtp_user);
        }
      }
      if (festRes?.data?.data) setFestivals(festRes.data.data);
      if (campRes?.data?.data) setCampaigns(campRes.data.data);
      if (unsubRes?.data?.data) setUnsubscribes(unsubRes.data.data);
      if (clsRes?.data?.data) setClasses(clsRes.data.data);
      if (currRes?.data?.data) setCurriculums(currRes.data.data);
      if (usersRes?.data?.data) setAllUsers(usersRes.data.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Build audience filter object
  const currentAudienceFilter = useMemo(() => {
    if (pickIndividuals) {
      return { user_ids: pickedUserIds };
    }
    const f = {};
    if (audRole && audRole !== 'all') f.role = audRole;
    if (audClassId) f.class_id = audClassId;
    if (audCurrId) f.curriculum_id = audCurrId;
    if (audPremium !== '') f.is_premium = audPremium;
    return f;
  }, [pickIndividuals, pickedUserIds, audRole, audClassId, audCurrId, audPremium]);

  // Refresh matching audience count
  useEffect(() => {
    let active = true;
    if (pickIndividuals && pickedUserIds.length === 0) {
      setAudienceCount(0);
      setAudienceSample([]);
      return;
    }
    adminApi
      .previewEmailAudience(currentAudienceFilter)
      .then((res) => {
        if (!active) return;
        const d = res?.data?.data;
        if (d) {
          setAudienceCount(d.count || 0);
          setAudienceSample(d.sample || []);
          if (!previewUserId && d.sample?.length > 0) {
            setPreviewUserId(d.sample[0].id);
          }
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [currentAudienceFilter, pickIndividuals, pickedUserIds.length]);

  // Debounced live HTML preview for Campaign Studio
  const refreshLivePreview = useCallback(async () => {
    try {
      const res = await adminApi.renderEmailPreview({
        subject: campSubject,
        body: campBody,
        cta_label: campCtaLabel,
        cta_url: campCtaUrl,
        badge_text: campBadge,
        emoji: campEmoji,
        accent_color: campAccent,
        preview_user_id: previewUserId || undefined,
      });
      if (res?.data?.data) {
        setPreviewHtml(res.data.data.html || '');
        setPreviewSubject(res.data.data.subject || '');
      }
    } catch (_) {}
  }, [campSubject, campBody, campCtaLabel, campCtaUrl, campBadge, campEmoji, campAccent, previewUserId]);

  useEffect(() => {
    if (activeTab !== 'studio') return;
    const t = setTimeout(() => refreshLivePreview(), 320);
    return () => clearTimeout(t);
  }, [activeTab, refreshLivePreview]);

  // Handlers
  const handleGenerateAi = async () => {
    if (!aiPrompt.trim()) {
      toast.error('Enter a goal or topic for the AI copywriter');
      return;
    }
    setGeneratingAi(true);
    try {
      const audienceDesc = pickIndividuals
        ? `${pickedUserIds.length} selected users`
        : `${audRole === 'all' ? 'Students & Teachers' : audRole} (${audienceCount} users)`;
      const res = await adminApi.generateAiEmailDraft({
        prompt: aiPrompt,
        tone: aiTone,
        campaign_type: 'marketing',
        audience_summary: audienceDesc,
      });
      const draft = res?.data?.data;
      if (draft) {
        if (draft.subject) setCampSubject(draft.subject);
        if (draft.body) setCampBody(draft.body);
        if (draft.cta_label) setCampCtaLabel(draft.cta_label);
        toast.success('AI draft generated! Review and tweak anytime.');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'AI draft generation failed');
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleSendTest = async (customPayload = null) => {
    const targetEmail = (testEmailTo || settings.smtp_user || '').trim();
    if (!targetEmail || !targetEmail.includes('@')) {
      toast.error('Enter a valid test email address first');
      return;
    }
    setSendingTest(true);
    try {
      const payload = customPayload || {
        to_email: targetEmail,
        subject: campSubject,
        body: campBody,
        cta_label: campCtaLabel,
        cta_url: campCtaUrl,
        badge_text: campBadge,
        emoji: campEmoji,
        accent_color: campAccent,
        preview_user_id: previewUserId || undefined,
        use_ai_personalize: campUseAi,
      };
      const res = await adminApi.sendTestEmail({ ...payload, to_email: targetEmail });
      toast.success(res?.data?.message || `Test email sent to ${targetEmail}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send test email');
    } finally {
      setSendingTest(false);
    }
  };

  const handleLaunchCampaign = async () => {
    setSendingCampaign(true);
    try {
      const res = await adminApi.sendEmailCampaign({
        name: campName.trim() || campSubject.trim(),
        subject: campSubject,
        body: campBody,
        cta_label: campCtaLabel,
        cta_url: campCtaUrl,
        badge_text: campBadge,
        emoji: campEmoji,
        accent_color: campAccent,
        audience_filter: currentAudienceFilter,
        use_ai_personalize: campUseAi,
      });
      toast.success(res?.data?.message || 'Campaign dispatched!');
      setConfirmSendOpen(false);
      await loadAll();
      switchTab('logs');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Campaign dispatch failed');
    } finally {
      setSendingCampaign(false);
    }
  };

  const handleSaveSettings = async (subset = null) => {
    setSavingSettings(true);
    try {
      const res = await adminApi.updateEmailSettings(subset || settings);
      if (res?.data?.data) setSettings(res.data.data);
      toast.success('Email settings saved!');
      const st = await adminApi.getEmailStats().catch(() => null);
      if (st?.data?.data) setStats(st.data.data);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleVerifySmtp = async () => {
    setVerifyingSmtp(true);
    try {
      const res = await adminApi.verifyEmailSmtp({
        delivery_mode: settings.delivery_mode || 'smtp',
        brevo_api_key: settings.brevo_api_key,
        resend_api_key: settings.resend_api_key,
        smtp_host: settings.smtp_host,
        smtp_port: settings.smtp_port,
        smtp_secure: settings.smtp_secure,
        smtp_user: settings.smtp_user,
        smtp_pass: settings.smtp_pass,
        from_email: settings.from_email,
        from_name: settings.from_name,
      });
      toast.success(res?.data?.message || 'Email connection verified!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Connection verification failed');
    } finally {
      setVerifyingSmtp(false);
    }
  };

  const applySmtpPreset = (preset) => {
    setSettings((prev) => ({
      ...prev,
      smtp_provider: preset.id,
      smtp_host: preset.host || prev.smtp_host,
      smtp_port: preset.port,
      smtp_secure: preset.secure,
    }));
  };

  // Festival handlers
  const openCreateFestival = () => {
    setEditingFest(null);
    setFestForm(BLANK_FESTIVAL);
    setFestModalOpen(true);
  };

  const openEditFestival = (f) => {
    setEditingFest(f);
    setFestForm({
      name: f.name || '',
      festival_date: f.festival_date ? String(f.festival_date).split('T')[0] : '',
      emoji: f.emoji || '🎉',
      accent_color: f.accent_color || '#7C3AED',
      subject_template: f.subject_template || '',
      body_template: f.body_template || '',
      cta_label: f.cta_label || 'Explore Mentara Learning',
      cta_url: f.cta_url || '',
      use_ai_personalize: Boolean(f.use_ai_personalize),
      is_enabled: Boolean(f.is_enabled),
    });
    setFestModalOpen(true);
  };

  const handleSaveFestival = async () => {
    if (!festForm.name.trim() || !festForm.festival_date || !festForm.subject_template.trim() || !festForm.body_template.trim()) {
      toast.error('Please fill in Name, Date, Subject, and Greeting Body');
      return;
    }
    setSavingFest(true);
    try {
      if (editingFest) {
        await adminApi.updateEmailFestival(editingFest.id, festForm);
        toast.success('Festival updated!');
      } else {
        await adminApi.createEmailFestival(festForm);
        toast.success('Festival added to calendar!');
      }
      setFestModalOpen(false);
      await loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save festival');
    } finally {
      setSavingFest(false);
    }
  };

  const handleToggleFestival = async (f) => {
    try {
      await adminApi.updateEmailFestival(f.id, { is_enabled: !f.is_enabled });
      setFestivals((prev) => prev.map((x) => (x.id === f.id ? { ...x, is_enabled: !f.is_enabled } : x)));
      toast.success(`${f.name} ${!f.is_enabled ? 'enabled' : 'paused'}`);
    } catch (err) {
      toast.error('Failed to update festival');
    }
  };

  const handleDeleteFestival = async () => {
    if (!deleteFestId) return;
    try {
      await adminApi.deleteEmailFestival(deleteFestId);
      setDeleteFestId(null);
      toast.success('Festival removed from calendar');
      await loadAll();
    } catch (err) {
      toast.error('Failed to delete festival');
    }
  };

  const handlePreviewFestival = async (f) => {
    try {
      const res = await adminApi.renderEmailPreview({
        subject: f.subject_template,
        body: f.body_template,
        cta_label: f.cta_label,
        cta_url: f.cta_url,
        badge_text: f.name,
        emoji: f.emoji,
        accent_color: f.accent_color,
      });
      setFestPreviewModal({ festival: f, html: res?.data?.data?.html || '', subject: res?.data?.data?.subject || f.subject_template });
    } catch (_) {
      toast.error('Could not render festival preview');
    }
  };

  const handleSendFestivalNow = async () => {
    if (!sendFestTarget) return;
    setSendingFestNow(true);
    try {
      const res = await adminApi.sendEmailFestivalNow(sendFestTarget.id);
      toast.success(res?.data?.message || 'Festival wish sent!');
      setSendFestTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send festival email');
    } finally {
      setSendingFestNow(false);
    }
  };

  // Logs handlers
  const openCampaignLogs = async (camp) => {
    setSelectedCampaign(camp);
    setLoadingLogs(true);
    try {
      const res = await adminApi.getEmailCampaignLogs(camp.id);
      setCampaignLogs(res?.data?.data || []);
    } catch (_) {
      setCampaignLogs([]);
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleRetryCampaign = async (campId) => {
    setRetryingCampId(campId);
    try {
      const res = await adminApi.retryEmailCampaign(campId);
      toast.success(res?.data?.message || 'Retry complete');
      await loadAll();
      if (selectedCampaign?.id === campId) {
        await openCampaignLogs(selectedCampaign);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Retry failed');
    } finally {
      setRetryingCampId(null);
    }
  };

  const handleResubscribe = async (email) => {
    try {
      await adminApi.removeEmailUnsubscribe(email);
      toast.success(`${email} re-subscribed`);
      setUnsubscribes((prev) => prev.filter((u) => u.email !== email));
    } catch (_) {
      toast.error('Failed to re-subscribe user');
    }
  };

  const filteredPickerUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return allUsers
      .filter((u) => u.role !== 'admin')
      .filter((u) => !q || u.full_name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q));
  }, [allUsers, userSearch]);

  const fmtShortDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) : '—';

  const fmtFullDate = (d) =>
    d ? new Date(d).toLocaleString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

  const updateSettingField = (key, value) => setSettings((prev) => ({ ...prev, [key]: value }));

  const toggleRoleInCsv = (key, roleName) => {
    const current = String(settings[key] || 'student,teacher')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const next = current.includes(roleName)
      ? current.filter((r) => r !== roleName)
      : [...current, roleName];
    updateSettingField(key, next.length ? next.join(',') : 'student');
  };

  return (
    <PageWrapper className="p-6">
      <style>{CSS}</style>
      <div className="em-root">

        {/* ── HERO BANNER ── */}
        <motion.div
          className="em-hero"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[11px] font-extrabold uppercase tracking-wider mb-2">
                <Sparkles size={12} /> AI-Powered Email Marketing & Automations
              </div>
              <h1 className="em-hero-title">Mentara Email Marketing Studio</h1>
              <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
                Send AI-personalized campaigns, welcome & login greetings, weekly attention digests, calendar festival wishes, and new material upload alerts from your custom sender email.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div
                className={clsx(
                  'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold',
                  settings.smtp_configured
                    ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-300'
                    : 'bg-amber-500/12 border-amber-500/30 text-amber-300'
                )}
              >
                {settings.smtp_configured ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                {settings.smtp_configured
                  ? `Sender: ${settings.from_email || settings.smtp_user}`
                  : 'SMTP Not Configured Yet'}
              </div>
              <button
                type="button"
                onClick={loadAll}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/70 border border-slate-700/80 text-xs font-bold text-slate-300 hover:text-white transition"
              >
                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
              </button>
            </div>
          </div>
        </motion.div>

        {/* SMTP Setup Banner if not yet configured */}
        {!loading && !settings.smtp_configured && (
          <div className="mb-5 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="text-amber-400 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-amber-100 leading-relaxed">
                <strong className="text-amber-300">Action Required:</strong> Configure your sender email (Gmail App Password, Zoho, Hostinger, or Brevo SMTP) so campaigns, welcome emails, weekly digests, and festival wishes can be delivered.
              </div>
            </div>
            <Button variant="primary" onClick={() => switchTab('smtp')}>
              Configure Sender Email →
            </Button>
          </div>
        )}

        {/* ── KPI SUMMARY STATS ── */}
        <div className="em-stats-grid">
          <div className="em-stat-card">
            <div className="em-stat-icon bg-purple-500/15 border border-purple-500/30 text-purple-300">
              <Send size={18} />
            </div>
            <div>
              <div className="em-stat-val">{stats?.total_sent ?? 0}</div>
              <div className="em-stat-lbl">Emails Sent ({stats?.sent_7d ?? 0} this week)</div>
            </div>
          </div>

          <div className="em-stat-card">
            <div className="em-stat-icon bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <div className="em-stat-val">{stats?.delivery_rate ?? 100}%</div>
              <div className="em-stat-lbl">Delivery Success Rate</div>
            </div>
          </div>

          <div className="em-stat-card">
            <div className="em-stat-icon bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
              <Zap size={18} />
            </div>
            <div>
              <div className="em-stat-val">{stats?.active_automations ?? 0} / 5</div>
              <div className="em-stat-lbl">Active Automations</div>
            </div>
          </div>

          <div className="em-stat-card">
            <div className="em-stat-icon bg-amber-500/15 border border-amber-500/30 text-amber-300">
              <Calendar size={18} />
            </div>
            <div className="min-w-0">
              <div className="em-stat-val text-base truncate">
                {stats?.next_festival ? `${stats.next_festival.emoji} ${stats.next_festival.name}` : 'None'}
              </div>
              <div className="em-stat-lbl">
                Next Festival {stats?.next_festival ? `(${fmtShortDate(stats.next_festival.festival_date)})` : ''}
              </div>
            </div>
          </div>

          <div className="em-stat-card">
            <div className="em-stat-icon bg-rose-500/15 border border-rose-500/30 text-rose-300">
              <UserX size={18} />
            </div>
            <div>
              <div className="em-stat-val">{stats?.total_unsubscribes ?? 0}</div>
              <div className="em-stat-lbl">Unsubscribed Users</div>
            </div>
          </div>
        </div>

        {/* ── NAVIGATION TABS ── */}
        <div className="em-tabs">
          {[
            { id: 'studio',      icon: Sparkles, label: 'Campaign Studio' },
            { id: 'automations', icon: Zap,      label: 'Automations & Rules' },
            { id: 'festivals',   icon: Calendar, label: `Festival Calendar (${festivals.length})` },
            { id: 'logs',        icon: Clock,    label: `History & Logs (${campaigns.length})` },
            { id: 'smtp',        icon: Settings, label: 'SMTP & Branding Settings' },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                className={clsx('em-tab-btn', activeTab === t.id && 'active')}
                onClick={() => switchTab(t.id)}
              >
                <Icon size={15} /> {t.label}
              </button>
            );
          })}
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            TAB 1: CAMPAIGN STUDIO (Manual + AI Copywriter + Live Preview)
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'studio' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left: Composer & Targeting */}
            <div className="xl:col-span-7 space-y-5">
              {/* Audience Card */}
              <div className="em-card">
                <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                  <h3 className="text-sm font-extrabold flex items-center gap-2">
                    <Users size={16} className="text-cyan-400" /> 1. Target Audience
                  </h3>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 cursor-pointer">
                      <Switch checked={pickIndividuals} onChange={setPickIndividuals} label="Pick individual users" />
                      Pick Specific Users
                    </label>
                    <span className="px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-extrabold">
                      {audienceCount} Recipient{audienceCount === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>

                {!pickIndividuals ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="em-label">Role</label>
                      <select className="em-select" value={audRole} onChange={(e) => setAudRole(e.target.value)}>
                        <option value="all">Students & Teachers</option>
                        <option value="student">Students Only</option>
                        <option value="teacher">Teachers Only</option>
                      </select>
                    </div>
                    <div>
                      <label className="em-label">Curriculum</label>
                      <select className="em-select" value={audCurrId} onChange={(e) => setAudCurrId(e.target.value)}>
                        <option value="">All Curriculums</option>
                        {curriculums.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="em-label">Stage / Class</label>
                      <select className="em-select" value={audClassId} onChange={(e) => setAudClassId(e.target.value)}>
                        <option value="">All Stages</option>
                        {classes.map((cl) => (
                          <option key={cl.id} value={cl.id}>
                            {cl.name} {cl.curriculum_name ? `(${cl.curriculum_name})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="em-label">Subscription</label>
                      <select className="em-select" value={audPremium} onChange={(e) => setAudPremium(e.target.value)}>
                        <option value="">All Plans</option>
                        <option value="true">Premium VIP</option>
                        <option value="false">Free Tier</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        className="em-input"
                        placeholder="Search users by name or email..."
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                      />
                      {pickedUserIds.length > 0 && (
                        <Button variant="ghost" onClick={() => setPickedUserIds([])}>Clear</Button>
                      )}
                    </div>
                    <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-800 divide-y divide-slate-800/60 bg-slate-950/50">
                      {filteredPickerUsers.map((u) => {
                        const checked = pickedUserIds.includes(u.id);
                        return (
                          <div
                            key={u.id}
                            onClick={() =>
                              setPickedUserIds((prev) =>
                                prev.includes(u.id) ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                              )
                            }
                            className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-purple-500/10 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={clsx(
                                  'w-4 h-4 rounded flex items-center justify-center border flex-shrink-0',
                                  checked ? 'bg-violet-600 border-violet-400 text-white' : 'border-slate-600'
                                )}
                              >
                                {checked && <Check size={11} />}
                              </span>
                              <span className="font-bold truncate">{u.full_name}</span>
                              <span className="text-slate-400 truncate">{u.email}</span>
                            </div>
                            <span className="text-[10px] font-bold uppercase text-cyan-400 ml-2 flex-shrink-0">
                              {u.class_name || u.role}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* AI Copywriter Bar */}
              <div className="em-card border-purple-500/30" style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.14), rgba(13,19,34,0.85))' }}>
                <h3 className="text-sm font-extrabold flex items-center gap-2 mb-3 text-purple-200">
                  <Wand2 size={16} className="text-purple-400" /> 2. AI Marketing Copywriter (Gemini / Groq)
                </h3>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    className="em-input flex-1"
                    placeholder="e.g. Invite Free users in Stage 5 to explore our new interactive Science 3D labs and upgrade to VIP..."
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                  />
                  <select className="em-select sm:w-44" value={aiTone} onChange={(e) => setAiTone(e.target.value)}>
                    {AI_TONES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <Button variant="primary" loading={generatingAi} onClick={handleGenerateAi}>
                    <Sparkles size={14} /> Write with AI
                  </Button>
                </div>

                {/* Starter Presets */}
                {stats?.starter_templates?.length > 0 && (
                  <div className="mt-3 flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Templates:</span>
                    {stats.starter_templates.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        className="em-chip"
                        onClick={() => {
                          setCampSubject(tpl.subject);
                          setCampBody(tpl.body);
                          setCampCtaLabel(tpl.cta_label);
                          setCampBadge(tpl.badge);
                          setCampAccent(tpl.accent);
                          toast.success(`Loaded "${tpl.label}" preset`);
                        }}
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Composer Form */}
              <div className="em-card space-y-4">
                <h3 className="text-sm font-extrabold flex items-center gap-2">
                  <Mail size={16} className="text-purple-400" /> 3. Compose Personalized Email
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="em-label">Campaign Name (Internal)</label>
                    <input
                      className="em-input"
                      placeholder="e.g. December VIP Upgrade Push"
                      value={campName}
                      onChange={(e) => setCampName(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="em-label">Header Badge</label>
                      <input className="em-input" value={campBadge} onChange={(e) => setCampBadge(e.target.value)} />
                    </div>
                    <div>
                      <label className="em-label">Emoji</label>
                      <input className="em-input text-center" value={campEmoji} onChange={(e) => setCampEmoji(e.target.value)} />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="em-label">Email Subject Line</label>
                  <input className="em-input" value={campSubject} onChange={(e) => setCampSubject(e.target.value)} />
                </div>

                <div>
                  <div className="flex items-center justify-between flex-wrap gap-2 mb-1.5">
                    <label className="em-label mb-0">Message Body</label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {PERSONALIZATION_TOKENS.map((t) => (
                        <button
                          key={t.token}
                          type="button"
                          className="em-chip"
                          style={{ padding: '0.18rem 0.48rem', fontSize: '0.66rem' }}
                          onClick={() => setCampBody((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${t.token}`)}
                          title={`Insert ${t.label}`}
                        >
                          + {t.token}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={7}
                    className="em-textarea"
                    value={campBody}
                    onChange={(e) => setCampBody(e.target.value)}
                    placeholder="Write your personalized message... Use • for bullet points."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="em-label">CTA Button Text</label>
                    <input className="em-input" value={campCtaLabel} onChange={(e) => setCampCtaLabel(e.target.value)} />
                  </div>
                  <div>
                    <label className="em-label">CTA Link (Optional)</label>
                    <input
                      className="em-input"
                      placeholder={settings.portal_url || 'https://www.mentp.com'}
                      value={campCtaUrl}
                      onChange={(e) => setCampCtaUrl(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="em-label">Banner Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={campAccent}
                        onChange={(e) => setCampAccent(e.target.value)}
                        className="w-10 h-10 rounded-lg border border-slate-700 bg-transparent cursor-pointer"
                      />
                      <input className="em-input" value={campAccent} onChange={(e) => setCampAccent(e.target.value)} />
                    </div>
                  </div>
                </div>

                {/* Per-user AI personalization toggle */}
                <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/25">
                  <div>
                    <div className="text-xs font-extrabold text-purple-200 flex items-center gap-1.5">
                      <Sparkles size={13} className="text-purple-400" /> AI Per-User Hyper-Personalization
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Tailors each recipient’s opening hook & study encouragement using their individual stage, streak, and subscription tier.
                    </p>
                  </div>
                  <Switch checked={campUseAi} onChange={setCampUseAi} label="Enable per-user AI personalization" />
                </div>
              </div>
            </div>

            {/* Right: Live Branded Preview + Send Controls */}
            <div className="xl:col-span-5 space-y-5">
              <div className="em-card sticky top-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-extrabold flex items-center gap-2">
                    <Eye size={16} className="text-cyan-400" /> Live Personalized Preview
                  </h3>
                  <button
                    type="button"
                    onClick={refreshLivePreview}
                    className="text-xs font-bold text-cyan-400 hover:underline flex items-center gap-1"
                  >
                    <RefreshCw size={12} /> Refresh
                  </button>
                </div>

                <div className="mb-3">
                  <label className="em-label">Preview As Real User</label>
                  <select
                    className="em-select"
                    value={previewUserId}
                    onChange={(e) => setPreviewUserId(e.target.value)}
                  >
                    <option value="">Sample Student (Aarav Sharma · Stage 5)</option>
                    {(audienceSample.length ? audienceSample : allUsers).slice(0, 30).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.full_name} ({u.class_name || u.role} · {u.is_premium ? 'VIP' : 'Free'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
                  <span className="text-slate-400 font-semibold">Subject: </span>
                  <span className="font-bold text-white">{previewSubject || campSubject}</span>
                </div>

                <div className="rounded-2xl overflow-hidden border border-slate-700/70 bg-slate-100" style={{ height: 420 }}>
                  <iframe
                    title="Email Preview"
                    srcDoc={previewHtml}
                    className="w-full h-full border-0"
                    sandbox="allow-same-origin"
                  />
                </div>

                {/* Test Email Box */}
                <div className="mt-4 pt-4 border-t border-slate-800 space-y-3">
                  <div>
                    <label className="em-label">Send Test Email Before Launching</label>
                    <div className="flex gap-2">
                      <input
                        className="em-input flex-1"
                        type="email"
                        placeholder="your-email@gmail.com"
                        value={testEmailTo}
                        onChange={(e) => setTestEmailTo(e.target.value)}
                      />
                      <Button variant="secondary" loading={sendingTest} onClick={() => handleSendTest()}>
                        Test
                      </Button>
                    </div>
                  </div>

                  <Button
                    variant="primary"
                    className="w-full justify-center py-3"
                    disabled={audienceCount === 0}
                    onClick={() => setConfirmSendOpen(true)}
                  >
                    <Send size={15} /> Send Campaign to {audienceCount} User{audienceCount === 1 ? '' : 's'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            TAB 2: AUTOMATIONS & RULES (Welcome/Login, Weekly, Material Updates)
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'automations' && (
          <div className="space-y-5">
            {/* 1. Welcome & Login Automation */}
            <div className="em-card space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-3">
                  <div className="em-stat-icon bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold">Welcome & Login Greeting Emails</h3>
                    <p className="text-xs text-slate-400">Automatically greet users when they sign up or log back into Mentara Learning.</p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  loading={sendingTest}
                  onClick={() =>
                    handleSendTest({
                      subject: settings.welcome_subject,
                      body: settings.welcome_body,
                      cta_label: settings.welcome_cta_label,
                      cta_url: settings.welcome_cta_url,
                      badge_text: 'Welcome to Mentara',
                      emoji: '🚀',
                      use_ai_personalize: settings.welcome_use_ai === 'true',
                    })
                  }
                >
                  Send Welcome Test
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div>
                    <div className="text-xs font-extrabold">Welcome on New Signup</div>
                    <div className="text-[11px] text-slate-400">Fires immediately on registration</div>
                  </div>
                  <Switch
                    checked={settings.welcome_on_register_enabled === 'true'}
                    onChange={(v) => updateSettingField('welcome_on_register_enabled', String(v))}
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div>
                    <div className="text-xs font-extrabold">Welcome Back on Login</div>
                    <div className="text-[11px] text-slate-400">Sends greeting when users sign in</div>
                  </div>
                  <Switch
                    checked={settings.welcome_on_login_enabled === 'true'}
                    onChange={(v) => updateSettingField('welcome_on_login_enabled', String(v))}
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div>
                    <div className="text-xs font-extrabold">AI Personalization</div>
                    <div className="text-[11px] text-slate-400">Tailor message per user profile</div>
                  </div>
                  <Switch
                    checked={settings.welcome_use_ai === 'true'}
                    onChange={(v) => updateSettingField('welcome_use_ai', String(v))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
                <div className="space-y-3 p-4 rounded-2xl bg-slate-950/40 border border-slate-800/80">
                  <div className="text-xs font-extrabold text-emerald-300 uppercase tracking-wider">New Registration Email</div>
                  <div>
                    <label className="em-label">Subject</label>
                    <input className="em-input" value={settings.welcome_subject || ''} onChange={(e) => updateSettingField('welcome_subject', e.target.value)} />
                  </div>
                  <div>
                    <label className="em-label">Message Body</label>
                    <textarea rows={4} className="em-textarea" value={settings.welcome_body || ''} onChange={(e) => updateSettingField('welcome_body', e.target.value)} />
                  </div>
                  <div>
                    <label className="em-label">CTA Button Label</label>
                    <input className="em-input" value={settings.welcome_cta_label || ''} onChange={(e) => updateSettingField('welcome_cta_label', e.target.value)} />
                  </div>
                </div>

                <div className="space-y-3 p-4 rounded-2xl bg-slate-950/40 border border-slate-800/80">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-cyan-300 uppercase tracking-wider">Login Welcome-Back Email</span>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400">Cooldown (hrs):</span>
                      <input
                        type="number"
                        min="0"
                        max="720"
                        className="em-input w-20 py-1 px-2 text-center"
                        value={settings.login_email_cooldown_hours ?? '24'}
                        onChange={(e) => updateSettingField('login_email_cooldown_hours', e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="em-label">Subject</label>
                    <input className="em-input" value={settings.login_subject || ''} onChange={(e) => updateSettingField('login_subject', e.target.value)} />
                  </div>
                  <div>
                    <label className="em-label">Message Body</label>
                    <textarea rows={4} className="em-textarea" value={settings.login_body || ''} onChange={(e) => updateSettingField('login_body', e.target.value)} />
                  </div>
                  <div>
                    <label className="em-label">CTA Button Label</label>
                    <input className="em-input" value={settings.login_cta_label || ''} onChange={(e) => updateSettingField('login_cta_label', e.target.value)} />
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Weekly Engagement Digest */}
            <div className="em-card space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-3">
                  <div className="em-stat-icon bg-purple-500/15 border border-purple-500/30 text-purple-300">
                    <Clock size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold">Weekly Attention & Motivation Emails</h3>
                    <p className="text-xs text-slate-400">Automatically reach out every week to keep students & teachers engaged on Mentara.</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Switch
                    checked={settings.weekly_email_enabled === 'true'}
                    onChange={(v) => updateSettingField('weekly_email_enabled', String(v))}
                  />
                  <Button
                    variant="secondary"
                    loading={sendingTest}
                    onClick={() =>
                      handleSendTest({
                        subject: settings.weekly_subject,
                        body: settings.weekly_body,
                        cta_label: settings.weekly_cta_label,
                        cta_url: settings.weekly_cta_url,
                        badge_text: 'Weekly Boost',
                        emoji: '🌟',
                        use_ai_personalize: settings.weekly_use_ai === 'true',
                      })
                    }
                  >
                    Send Weekly Test
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="em-label">Send Day</label>
                  <select className="em-select" value={settings.weekly_day_of_week ?? '0'} onChange={(e) => updateSettingField('weekly_day_of_week', e.target.value)}>
                    {WEEKDAYS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="em-label">Send Time ({settings.timezone || 'IST'})</label>
                  <select className="em-select" value={settings.weekly_send_hour ?? '10'} onChange={(e) => updateSettingField('weekly_send_hour', e.target.value)}>
                    {Array.from({ length: 24 }, (_, h) => (
                      <option key={h} value={String(h)}>{String(h).padStart(2, '0')}:00</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="em-label">Target Audience</label>
                  <div className="flex items-center gap-2 pt-1.5">
                    {['student', 'teacher'].map((r) => {
                      const active = String(settings.weekly_target_roles || 'student,teacher').includes(r);
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => toggleRoleInCsv('weekly_target_roles', r)}
                          className={clsx(
                            'px-3 py-1.5 rounded-lg text-xs font-bold border capitalize',
                            active ? 'bg-purple-500/20 border-purple-400/50 text-purple-200' : 'border-slate-700 text-slate-400'
                          )}
                        >
                          {active ? '✓ ' : ''}{r}s
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div>
                    <div className="text-xs font-extrabold">AI Personalize</div>
                    <div className="text-[10px] text-slate-400">Uses streak & stage</div>
                  </div>
                  <Switch
                    checked={settings.weekly_use_ai === 'true'}
                    onChange={(v) => updateSettingField('weekly_use_ai', String(v))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div>
                  <label className="em-label">Weekly Email Subject</label>
                  <input className="em-input" value={settings.weekly_subject || ''} onChange={(e) => updateSettingField('weekly_subject', e.target.value)} />
                </div>
                <div>
                  <label className="em-label">CTA Button Label</label>
                  <input className="em-input" value={settings.weekly_cta_label || ''} onChange={(e) => updateSettingField('weekly_cta_label', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="em-label">Weekly Email Body</label>
                <textarea rows={4} className="em-textarea" value={settings.weekly_body || ''} onChange={(e) => updateSettingField('weekly_body', e.target.value)} />
              </div>
            </div>

            {/* 3. New Material Upload Updates */}
            <div className="em-card space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-3">
                  <div className="em-stat-icon bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
                    <BookOpen size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold">New Material Upload Alert Emails</h3>
                    <p className="text-xs text-slate-400">
                      Automatically notifies students/teachers in the matching Stage when you upload PDFs, 3D simulations, videos, or worksheets.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Switch
                    checked={settings.material_updates_enabled === 'true'}
                    onChange={(v) => updateSettingField('material_updates_enabled', String(v))}
                  />
                  <Button
                    variant="secondary"
                    loading={sendingTest}
                    onClick={() =>
                      handleSendTest({
                        subject: settings.material_subject,
                        body: settings.material_body,
                        cta_label: settings.material_cta_label,
                        cta_url: settings.material_cta_url,
                        badge_text: '2 New Resources',
                        emoji: '📚',
                        include_sample_materials: true,
                        use_ai_personalize: settings.material_use_ai === 'true',
                      })
                    }
                  >
                    Send Sample Test
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="em-label">Smart Batch Window</label>
                  <select className="em-select" value={settings.material_batch_minutes ?? '10'} onChange={(e) => updateSettingField('material_batch_minutes', e.target.value)}>
                    <option value="0">Instant (next 60s check)</option>
                    <option value="10">Smart 10-Min Batch (Recommended)</option>
                    <option value="30">30-Min Digest</option>
                    <option value="60">Hourly Digest</option>
                  </select>
                </div>
                <div>
                  <label className="em-label">CTA Button Label</label>
                  <input className="em-input" value={settings.material_cta_label || ''} onChange={(e) => updateSettingField('material_cta_label', e.target.value)} />
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div>
                    <div className="text-xs font-extrabold">AI Personalize Intro</div>
                    <div className="text-[10px] text-slate-400">Customizes intro text</div>
                  </div>
                  <Switch
                    checked={settings.material_use_ai === 'true'}
                    onChange={(v) => updateSettingField('material_use_ai', String(v))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div>
                  <label className="em-label">Update Email Subject</label>
                  <input className="em-input" value={settings.material_subject || ''} onChange={(e) => updateSettingField('material_subject', e.target.value)} />
                </div>
                <div>
                  <label className="em-label">Queued Unsent Uploads</label>
                  <div className="em-input flex items-center justify-between">
                    <span className="text-slate-400">Currently waiting in batch queue:</span>
                    <span className="font-extrabold text-cyan-400">{stats?.queued_materials ?? 0} item(s)</span>
                  </div>
                </div>
              </div>
              <div>
                <label className="em-label">Intro Message (Uploaded Material Cards Appear Automatically Below)</label>
                <textarea rows={3} className="em-textarea" value={settings.material_body || ''} onChange={(e) => updateSettingField('material_body', e.target.value)} />
              </div>
            </div>

            <div className="flex justify-end">
              <Button variant="primary" loading={savingSettings} onClick={() => handleSaveSettings()}>
                <CheckCircle2 size={15} /> Save All Automation Settings
              </Button>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            TAB 3: FESTIVAL CALENDAR WISHES
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'festivals' && (
          <div className="space-y-5">
            <div className="em-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Switch
                  checked={settings.festival_emails_enabled === 'true'}
                  onChange={(v) => {
                    updateSettingField('festival_emails_enabled', String(v));
                    handleSaveSettings({ ...settings, festival_emails_enabled: String(v) });
                  }}
                />
                <div>
                  <div className="text-sm font-extrabold">Automated Festival Calendar Wishes</div>
                  <div className="text-xs text-slate-400">
                    Automatically sends personalized wishes on each enabled festival date at your chosen send hour.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <select
                  className="em-select w-32"
                  value={settings.festival_send_hour ?? '9'}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateSettingField('festival_send_hour', val);
                    handleSaveSettings({ ...settings, festival_send_hour: val });
                  }}
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={String(h)}>Send {String(h).padStart(2, '0')}:00</option>
                  ))}
                </select>
                <Button variant="primary" onClick={openCreateFestival}>
                  <Plus size={14} /> Add Custom Festival / Event
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {festivals.map((f) => (
                <div
                  key={f.id}
                  className={clsx(
                    'em-card flex flex-col justify-between gap-3 transition-all',
                    !f.is_enabled && 'opacity-60'
                  )}
                  style={{ borderTop: `3px solid ${f.accent_color || '#7C3AED'}` }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-2xl">{f.emoji || '🎉'}</span>
                        <div className="min-w-0">
                          <h4 className="text-sm font-extrabold truncate">{f.name}</h4>
                          <div className="text-xs text-cyan-400 font-bold">{fmtShortDate(f.festival_date)}</div>
                        </div>
                      </div>
                      <Switch checked={Boolean(f.is_enabled)} onChange={() => handleToggleFestival(f)} />
                    </div>

                    <p className="text-xs font-bold text-slate-200 line-clamp-1 mb-1">{f.subject_template}</p>
                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{f.body_template}</p>

                    <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                      {f.use_ai_personalize && (
                        <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[10px] font-bold">
                          ✨ AI Personalized
                        </span>
                      )}
                      {f.last_sent_year && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                          ✓ Sent in {f.last_sent_year}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-3 border-t border-slate-800/80">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handlePreviewFestival(f)}
                        className="px-2.5 py-1.5 rounded-lg bg-cyan-500/12 border border-cyan-500/25 text-cyan-300 text-xs font-bold hover:bg-cyan-500/25 flex items-center gap-1"
                      >
                        <Eye size={12} /> Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditFestival(f)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold hover:bg-slate-700 flex items-center gap-1"
                      >
                        <Edit2 size={12} /> Edit
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSendFestTarget(f)}
                        className="px-2.5 py-1.5 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-200 text-xs font-bold hover:bg-purple-500/30 flex items-center gap-1"
                        title="Send this festival wish to all users right now"
                      >
                        <Send size={12} /> Send Now
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteFestId(f.id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-400 hover:bg-rose-500/25"
                        title="Delete festival"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            TAB 4: CAMPAIGN HISTORY, LOGS & UNSUBSCRIBES
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'logs' && (
          <div className="space-y-5">
            <div className="em-card">
              <h3 className="text-sm font-extrabold mb-4 flex items-center gap-2">
                <Clock size={16} className="text-purple-400" /> Sent Campaigns & Automation History
              </h3>
              {campaigns.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-400">
                  No campaigns have been sent yet. Head to Campaign Studio to send your first personalized campaign!
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="em-table">
                    <thead>
                      <tr>
                        <th>Campaign</th>
                        <th>Type</th>
                        <th>Recipients</th>
                        <th>Delivered</th>
                        <th>Failed</th>
                        <th>Date</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {campaigns.map((c) => (
                        <tr key={c.id}>
                          <td>
                            <div className="font-bold text-white">{c.name}</div>
                            <div className="text-[11px] text-slate-400 truncate max-w-xs">{c.subject}</div>
                          </td>
                          <td>
                            <span className="px-2 py-0.5 rounded-md bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[10px] font-extrabold uppercase">
                              {c.campaign_type.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="font-bold">{c.total_recipients}</td>
                          <td className="font-bold text-emerald-400">{c.sent_count}</td>
                          <td className={clsx('font-bold', c.failed_count > 0 ? 'text-rose-400' : 'text-slate-500')}>
                            {c.failed_count}
                          </td>
                          <td className="text-xs text-slate-400">{fmtFullDate(c.created_at)}</td>
                          <td className="text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openCampaignLogs(c)}
                                className="px-2.5 py-1.5 rounded-lg bg-cyan-500/12 border border-cyan-500/25 text-cyan-300 text-xs font-bold hover:bg-cyan-500/25"
                              >
                                Logs
                              </button>
                              {c.failed_count > 0 && (
                                <button
                                  type="button"
                                  disabled={retryingCampId === c.id}
                                  onClick={() => handleRetryCampaign(c.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold hover:bg-amber-500/25 inline-flex items-center gap-1"
                                >
                                  <RotateCcw size={12} className={retryingCampId === c.id ? 'animate-spin' : ''} /> Retry
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Unsubscribed Users */}
            <div className="em-card">
              <h3 className="text-sm font-extrabold mb-3 flex items-center gap-2">
                <UserX size={16} className="text-rose-400" /> Unsubscribed Users ({unsubscribes.length})
              </h3>
              {unsubscribes.length === 0 ? (
                <p className="text-xs text-slate-400">No users have unsubscribed from marketing emails.</p>
              ) : (
                <div className="space-y-2">
                  {unsubscribes.map((u) => (
                    <div key={u.email} className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
                      <div>
                        <span className="font-bold text-white">{u.full_name || u.email}</span>
                        <span className="text-slate-400 ml-2">{u.email}</span>
                        <span className="text-slate-500 ml-2">· {fmtFullDate(u.unsubscribed_at)}</span>
                      </div>
                      <Button variant="ghost" onClick={() => handleResubscribe(u.email)}>
                        Re-subscribe
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            TAB 5: SMTP & BRANDING SETTINGS (Custom Sender Email Setup)
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'smtp' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 em-card space-y-5">
              <div>
                <h3 className="text-base font-extrabold flex items-center gap-2 mb-1">
                  <Server size={17} className="text-cyan-400" /> Email Delivery Method & Sender Configuration
                </h3>
                <p className="text-xs text-slate-400">
                  Choose an HTTPS Email API (recommended for Render Free Tier — works over port 443) or direct SMTP for local / paid servers.
                </p>
              </div>

              {/* Delivery Mode Selector */}
              <div>
                <label className="em-label">Delivery Method</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    {
                      id: 'brevo_api',
                      title: 'Brevo HTTP API',
                      badge: 'Render Free · 300/day',
                      desc: 'Works with any Gmail via HTTPS',
                    },
                    {
                      id: 'resend_api',
                      title: 'Resend HTTP API',
                      badge: 'Render Free · 3k/mo',
                      desc: 'Best for @mentp.com domain',
                    },
                    {
                      id: 'smtp',
                      title: 'SMTP (Nodemailer)',
                      badge: 'Local / Paid Server',
                      desc: 'Direct Gmail/Zoho/Hostinger',
                    },
                  ].map((m) => {
                    const active = (settings.delivery_mode || 'smtp') === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateSettingField('delivery_mode', m.id)}
                        className={clsx(
                          'text-left p-3 rounded-2xl border transition-all',
                          active
                            ? 'bg-purple-500/20 border-purple-400 shadow-lg shadow-purple-500/15'
                            : 'bg-slate-900/50 border-slate-800 hover:border-purple-400/40'
                        )}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-xs font-extrabold text-white">{m.title}</span>
                          {active && <CheckCircle2 size={14} className="text-emerald-400 flex-shrink-0" />}
                        </div>
                        <div className="inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/25 mb-1">
                          {m.badge}
                        </div>
                        <p className="text-[10px] text-slate-400 leading-snug">{m.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* BREVO HTTP API CONFIG */}
              {(settings.delivery_mode || 'smtp') === 'brevo_api' && (
                <div className="space-y-4 p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/25">
                  <div className="text-xs text-emerald-200 leading-relaxed">
                    <strong>Brevo HTTP API (HTTPS Port 443):</strong> Never blocked by Render Free Tier. Create an API key with{' '}
                    <code className="px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300">Transactional email = All</code> in Brevo and verify your sender email under <em>Senders, domains, IPs</em>.
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="em-label mb-0">Brevo API Key (xkeysib-...)</label>
                      {settings.brevo_api_key_configured && (
                        <span className="text-[10px] font-bold text-emerald-400">✓ Saved</span>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        className="em-input pr-10"
                        type={showSmtpPass ? 'text' : 'password'}
                        placeholder={settings.brevo_api_key_configured ? '•••••••••••• (leave blank to keep saved key)' : 'Paste xkeysib-... API key'}
                        value={settings.brevo_api_key || ''}
                        onChange={(e) => updateSettingField('brevo_api_key', e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSmtpPass((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        {showSmtpPass ? <Unlock size={14} /> : <Lock size={14} />}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* RESEND HTTP API CONFIG */}
              {(settings.delivery_mode || 'smtp') === 'resend_api' && (
                <div className="space-y-4 p-4 rounded-2xl bg-cyan-500/5 border border-cyan-500/25">
                  <div className="text-xs text-cyan-200 leading-relaxed">
                    <strong>Resend HTTP API (HTTPS Port 443):</strong> Works smoothly on Render Free Tier (3,000 free emails/month). Use a verified domain sender (e.g., <code className="px-1.5 py-0.5 rounded bg-slate-900">hello@mentp.com</code>).
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="em-label mb-0">Resend API Key (re_...)</label>
                      {settings.resend_api_key_configured && (
                        <span className="text-[10px] font-bold text-emerald-400">✓ Saved</span>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        className="em-input pr-10"
                        type={showSmtpPass ? 'text' : 'password'}
                        placeholder={settings.resend_api_key_configured ? '•••••••••••• (leave blank to keep saved key)' : 'Paste re_... API key'}
                        value={settings.resend_api_key || ''}
                        onChange={(e) => updateSettingField('resend_api_key', e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSmtpPass((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        {showSmtpPass ? <Unlock size={14} /> : <Lock size={14} />}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* SMTP (NODEMAILER) CONFIG */}
              {(settings.delivery_mode || 'smtp') === 'smtp' && (
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 leading-relaxed">
                    ⚠️ <strong>Render Free Tier Note:</strong> Render blocks outbound SMTP ports (25, 465, 587) on free web services. If you see a connection timeout on production, switch Delivery Method above to <strong>Brevo HTTP API</strong>.
                  </div>

                  {/* Quick Provider Presets */}
                  <div>
                    <label className="em-label">Quick SMTP Provider Preset</label>
                    <div className="flex flex-wrap gap-2">
                      {SMTP_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => applySmtpPreset(p)}
                          className={clsx(
                            'px-3 py-1.5 rounded-xl text-xs font-bold border transition',
                            settings.smtp_provider === p.id
                              ? 'bg-purple-500/25 border-purple-400 text-white'
                              : 'bg-slate-900/60 border-slate-700 text-slate-300 hover:border-purple-400/50'
                          )}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-cyan-300/90 mt-2">
                      💡 {SMTP_PRESETS.find((p) => p.id === settings.smtp_provider)?.hint || SMTP_PRESETS[0].hint}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="em-label">SMTP Host</label>
                      <input className="em-input" placeholder="smtp.gmail.com" value={settings.smtp_host || ''} onChange={(e) => updateSettingField('smtp_host', e.target.value)} />
                    </div>
                    <div>
                      <label className="em-label">Port</label>
                      <input className="em-input" placeholder="465" value={settings.smtp_port || ''} onChange={(e) => updateSettingField('smtp_port', e.target.value)} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="em-label">SMTP Email / Username</label>
                      <input
                        className="em-input"
                        type="email"
                        placeholder="mentplabs@gmail.com"
                        value={settings.smtp_user || ''}
                        onChange={(e) => updateSettingField('smtp_user', e.target.value)}
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="em-label mb-0">SMTP Password / App Password</label>
                        {settings.smtp_pass_configured && (
                          <span className="text-[10px] font-bold text-emerald-400">✓ Saved</span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          className="em-input pr-10"
                          type={showSmtpPass ? 'text' : 'password'}
                          placeholder={settings.smtp_pass_configured ? '•••••••••••• (leave blank to keep)' : 'Enter 16-char App Password'}
                          value={settings.smtp_pass || ''}
                          onChange={(e) => updateSettingField('smtp_pass', e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => setShowSmtpPass((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        >
                          {showSmtpPass ? <Unlock size={14} /> : <Lock size={14} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <div>
                      <div className="text-xs font-extrabold">Use SSL / TLS (Port 465)</div>
                      <div className="text-[10px] text-slate-400">Turn OFF for STARTTLS (Port 587)</div>
                    </div>
                    <Switch
                      checked={settings.smtp_secure === 'true'}
                      onChange={(v) => updateSettingField('smtp_secure', String(v))}
                    />
                  </div>
                </div>
              )}

              {/* Shared Sender Identity & Throttle */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800/70">
                <div>
                  <label className="em-label">Sender Display Name</label>
                  <input className="em-input" placeholder="Mentara Learning" value={settings.from_name || ''} onChange={(e) => updateSettingField('from_name', e.target.value)} />
                </div>
                <div>
                  <label className="em-label">Verified From Email</label>
                  <input className="em-input" type="email" placeholder="your-verified@gmail.com" value={settings.from_email || ''} onChange={(e) => updateSettingField('from_email', e.target.value)} />
                </div>
                <div>
                  <label className="em-label">Reply-To Email</label>
                  <input className="em-input" type="email" placeholder="support@mentp.com" value={settings.reply_to || ''} onChange={(e) => updateSettingField('reply_to', e.target.value)} />
                </div>
              </div>

              <div>
                <label className="em-label">Throttle Delay Between Bulk Emails (ms)</label>
                <input
                  type="number"
                  min="0"
                  max="5000"
                  className="em-input sm:w-56"
                  value={settings.send_delay_ms ?? '350'}
                  onChange={(e) => updateSettingField('send_delay_ms', e.target.value)}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800">
                <Button variant="primary" loading={savingSettings} onClick={() => handleSaveSettings()}>
                  <CheckCircle2 size={15} /> Save Delivery Settings
                </Button>
                <Button variant="secondary" loading={verifyingSmtp} onClick={handleVerifySmtp}>
                  <ShieldCheck size={15} /> Verify Connection
                </Button>
              </div>
            </div>

            {/* Right: Branding & Quick Test */}
            <div className="xl:col-span-5 space-y-5">
              <div className="em-card space-y-4">
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <Palette size={17} className="text-purple-400" /> Email Branding & Schedule Timezone
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="em-label">Brand Name</label>
                    <input className="em-input" value={settings.brand_name || ''} onChange={(e) => updateSettingField('brand_name', e.target.value)} />
                  </div>
                  <div>
                    <label className="em-label">Brand Accent Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={settings.brand_accent || '#7C3AED'}
                        onChange={(e) => updateSettingField('brand_accent', e.target.value)}
                        className="w-10 h-10 rounded-lg border border-slate-700 bg-transparent cursor-pointer"
                      />
                      <input className="em-input" value={settings.brand_accent || '#7C3AED'} onChange={(e) => updateSettingField('brand_accent', e.target.value)} />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="em-label">Website / Portal URL</label>
                  <input className="em-input" placeholder="https://www.mentp.com" value={settings.portal_url || ''} onChange={(e) => updateSettingField('portal_url', e.target.value)} />
                </div>

                <div>
                  <label className="em-label">Brand Logo Image URL (Optional)</label>
                  <input className="em-input" placeholder="https://www.mentp.com/logo.png" value={settings.brand_logo_url || ''} onChange={(e) => updateSettingField('brand_logo_url', e.target.value)} />
                </div>

                <div>
                  <label className="em-label">Footer Text</label>
                  <input className="em-input" value={settings.footer_text || ''} onChange={(e) => updateSettingField('footer_text', e.target.value)} />
                </div>

                <div>
                  <label className="em-label">Scheduler Timezone</label>
                  <select className="em-select" value={settings.timezone || 'Asia/Kolkata'} onChange={(e) => updateSettingField('timezone', e.target.value)}>
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="UTC">UTC</option>
                    <option value="Europe/London">Europe/London (GMT/BST)</option>
                    <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                    <option value="America/New_York">America/New_York (EST/EDT)</option>
                  </select>
                </div>

                <Button variant="primary" className="w-full justify-center" loading={savingSettings} onClick={() => handleSaveSettings()}>
                  Save Branding Settings
                </Button>
              </div>

              <div className="em-card space-y-3">
                <h4 className="text-sm font-extrabold flex items-center gap-2">
                  <Send size={15} className="text-emerald-400" /> Quick Live Test Email
                </h4>
                <p className="text-xs text-slate-400">
                  After saving your SMTP credentials, send a live branded test email to confirm inbox delivery.
                </p>
                <div className="flex gap-2">
                  <input
                    className="em-input flex-1"
                    type="email"
                    placeholder="your-inbox@gmail.com"
                    value={testEmailTo}
                    onChange={(e) => setTestEmailTo(e.target.value)}
                  />
                  <Button
                    variant="primary"
                    loading={sendingTest}
                    onClick={() =>
                      handleSendTest({
                        subject: 'Mentara Learning SMTP Test Successful! 🎉',
                        body: 'Hi {{first_name}},\n\nCongratulations! Your custom SMTP sender email is properly connected and ready to deliver AI-personalized marketing campaigns, welcome emails, weekly digests, festival wishes, and material updates.',
                        cta_label: 'Open Mentara Portal',
                        badge_text: 'SMTP Connected',
                        emoji: '✅',
                      })
                    }
                  >
                    Send Test
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── CONFIRM LAUNCH CAMPAIGN MODAL ── */}
      <Modal
        open={confirmSendOpen}
        onClose={() => { if (!sendingCampaign) setConfirmSendOpen(false); }}
        title="Launch Personalized Campaign"
        size="sm"
      >
        <div className="space-y-3 text-xs text-slate-300">
          <p>
            You are about to send <strong className="text-white">"{campSubject}"</strong> to{' '}
            <strong className="text-cyan-400">{audienceCount} subscribed user{audienceCount === 1 ? '' : 's'}</strong>.
          </p>
          {campUseAi && (
            <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-200">
              ✨ <strong>Per-User AI Personalization is ON:</strong> Each email will be individually tailored using the user’s stage, curriculum, and streak.
            </div>
          )}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <Button variant="ghost" disabled={sendingCampaign} onClick={() => setConfirmSendOpen(false)}>Cancel</Button>
            <Button variant="primary" loading={sendingCampaign} onClick={handleLaunchCampaign}>
              <Send size={13} /> Confirm & Send
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── ADD / EDIT FESTIVAL MODAL ── */}
      <Modal
        open={festModalOpen}
        onClose={() => { if (!savingFest) setFestModalOpen(false); }}
        title={editingFest ? `Edit Festival: ${editingFest.name}` : 'Add Festival or Custom Event'}
        size="md"
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="em-label">Festival / Event Name</label>
              <input className="em-input" value={festForm.name} onChange={(e) => setFestForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Diwali, Annual Science Fair" />
            </div>
            <div>
              <label className="em-label">Calendar Date</label>
              <input type="date" className="em-input" value={festForm.festival_date} onChange={(e) => setFestForm((p) => ({ ...p, festival_date: e.target.value }))} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="em-label">Emoji</label>
              <input className="em-input text-center" value={festForm.emoji} onChange={(e) => setFestForm((p) => ({ ...p, emoji: e.target.value }))} />
            </div>
            <div>
              <label className="em-label">Banner Color</label>
              <input type="color" className="w-full h-10 rounded-lg border border-slate-700 bg-transparent cursor-pointer" value={festForm.accent_color} onChange={(e) => setFestForm((p) => ({ ...p, accent_color: e.target.value }))} />
            </div>
            <div>
              <label className="em-label">CTA Button Text</label>
              <input className="em-input" value={festForm.cta_label} onChange={(e) => setFestForm((p) => ({ ...p, cta_label: e.target.value }))} />
            </div>
          </div>

          <div>
            <label className="em-label">Subject Line (Supports {'{{first_name}}'}, {'{{stage}}'})</label>
            <input className="em-input" value={festForm.subject_template} onChange={(e) => setFestForm((p) => ({ ...p, subject_template: e.target.value }))} />
          </div>

          <div>
            <label className="em-label">Greeting Message Body</label>
            <textarea rows={5} className="em-textarea" value={festForm.body_template} onChange={(e) => setFestForm((p) => ({ ...p, body_template: e.target.value }))} />
          </div>

          <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
            <label className="flex items-center gap-2 text-xs font-bold">
              <Switch checked={festForm.use_ai_personalize} onChange={(v) => setFestForm((p) => ({ ...p, use_ai_personalize: v }))} />
              AI-Personalize Per User
            </label>
            <label className="flex items-center gap-2 text-xs font-bold">
              <Switch checked={festForm.is_enabled} onChange={(v) => setFestForm((p) => ({ ...p, is_enabled: v }))} />
              Enabled in Calendar
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <Button variant="ghost" disabled={savingFest} onClick={() => setFestModalOpen(false)}>Cancel</Button>
            <Button variant="primary" loading={savingFest} onClick={handleSaveFestival}>
              {editingFest ? 'Save Changes' : 'Add to Calendar'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── FESTIVAL PREVIEW MODAL ── */}
      <Modal
        open={Boolean(festPreviewModal)}
        onClose={() => setFestPreviewModal(null)}
        title={festPreviewModal ? `${festPreviewModal.festival.emoji} ${festPreviewModal.festival.name} — Preview` : ''}
        size="lg"
      >
        {festPreviewModal && (
          <div className="space-y-3">
            <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-100" style={{ height: 440 }}>
              <iframe title="Festival Email Preview" srcDoc={festPreviewModal.html} className="w-full h-full border-0" sandbox="allow-same-origin" />
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap pt-2">
              <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                <input
                  className="em-input"
                  placeholder="Test inbox email..."
                  value={testEmailTo}
                  onChange={(e) => setTestEmailTo(e.target.value)}
                />
                <Button
                  variant="secondary"
                  loading={sendingTest}
                  onClick={() =>
                    handleSendTest({
                      subject: festPreviewModal.festival.subject_template,
                      body: festPreviewModal.festival.body_template,
                      cta_label: festPreviewModal.festival.cta_label,
                      cta_url: festPreviewModal.festival.cta_url,
                      badge_text: festPreviewModal.festival.name,
                      emoji: festPreviewModal.festival.emoji,
                      accent_color: festPreviewModal.festival.accent_color,
                      use_ai_personalize: festPreviewModal.festival.use_ai_personalize,
                    })
                  }
                >
                  Send Test
                </Button>
              </div>
              <Button variant="ghost" onClick={() => setFestPreviewModal(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ── CONFIRM SEND FESTIVAL NOW ── */}
      <Modal
        open={Boolean(sendFestTarget)}
        onClose={() => { if (!sendingFestNow) setSendFestTarget(null); }}
        title={`Send ${sendFestTarget?.name || ''} Wishes Now?`}
        size="sm"
      >
        <p className="text-xs text-slate-300 mb-4 leading-relaxed">
          This will immediately dispatch personalized <strong>{sendFestTarget?.emoji} {sendFestTarget?.name}</strong> emails to all subscribed platform users.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" disabled={sendingFestNow} onClick={() => setSendFestTarget(null)}>Cancel</Button>
          <Button variant="primary" loading={sendingFestNow} onClick={handleSendFestivalNow}>
            <Send size={13} /> Send Festival Wishes
          </Button>
        </div>
      </Modal>

      {/* ── CONFIRM DELETE FESTIVAL ── */}
      <ConfirmDialog
        open={Boolean(deleteFestId)}
        onClose={() => setDeleteFestId(null)}
        onConfirm={handleDeleteFestival}
        title="Delete Festival"
        description="Are you sure you want to remove this festival from the automated calendar?"
        danger
      />

      {/* ── CAMPAIGN DELIVERY LOGS MODAL ── */}
      <Modal
        open={Boolean(selectedCampaign)}
        onClose={() => setSelectedCampaign(null)}
        title={selectedCampaign ? `Delivery Logs: ${selectedCampaign.name}` : 'Delivery Logs'}
        size="lg"
      >
        {loadingLogs ? (
          <div className="py-10 text-center text-xs text-slate-400">Loading delivery logs...</div>
        ) : campaignLogs.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">No recipient logs recorded for this campaign.</div>
        ) : (
          <div className="max-h-[420px] overflow-y-auto">
            <table className="em-table">
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Status</th>
                  <th>Details</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {campaignLogs.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div className="font-bold text-white">{l.recipient_name || 'User'}</div>
                      <div className="text-[11px] text-slate-400">{l.recipient_email}</div>
                    </td>
                    <td>
                      <span
                        className={clsx(
                          'px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase',
                          l.status === 'sent'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/15 text-rose-300'
                        )}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td className="text-[11px] text-slate-400 max-w-xs truncate" title={l.error_message || l.subject}>
                      {l.error_message ? <span className="text-rose-400">{l.error_message}</span> : l.subject}
                    </td>
                    <td className="text-[11px] text-slate-400">{fmtFullDate(l.sent_at || l.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </PageWrapper>
  );
}
