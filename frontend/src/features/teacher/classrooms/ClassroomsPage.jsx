import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, Plus, Search, Copy, Check, Sparkles, 
  ArrowRight, Share2
} from 'lucide-react';
import { PageWrapper } from '@/components/ui';
import { classroomApi } from '@/api/services';
import useIsLightTheme from '@/hooks/useIsLightTheme';
import toast from 'react-hot-toast';

export default function ClassroomsPage() {
  const navigate = useNavigate();
  const isLight = useIsLightTheme();
  const [classrooms, setClassrooms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);

  // New classroom form state
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const t = isLight
    ? {
        bannerBg: 'linear-gradient(125deg, #FFFFFF 0%, #F5F7FF 45%, #EEF2FF 78%, #FDF4FF 100%)',
        bannerBorder: '1px solid #E0E7FF',
        bannerShadow: '0 8px 30px rgba(99, 102, 241, 0.06)',
        badgeBg: '#EEF2FF',
        badgeBorder: '1px solid #C7D2FE',
        badgeColor: '#4F46E5',
        heroTitle: '#1E1B4B',
        heading: '#0F172A',
        text: '#475569',
        muted: '#64748B',
        label: '#334155',
        cardBg: '#FFFFFF',
        cardBorder: '1px solid #E2E8F0',
        cardShadow: '0 8px 24px rgba(15, 23, 42, 0.05)',
        emptyBorder: '1.5px dashed #CBD5E1',
        emptyShadow: '0 4px 16px rgba(15, 23, 42, 0.03)',
        inputBg: '#FFFFFF',
        modalInputBg: '#F8FAFC',
        inputBorder: '1px solid #CBD5E1',
        inputShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
        subBg: '#F8FAFC',
        subBorder: '1px solid #E2E8F0',
        copyBg: '#F8FAFC',
        copyBorder: '1px solid #CBD5E1',
        copyColor: '#475569',
        trackBg: '#E2E8F0',
        activeBg: '#ECFDF5',
        activeBorder: '1px solid #A7F3D0',
        activeColor: '#059669',
        fullBg: '#FFFBEB',
        fullBorder: '1px solid #FDE68A',
        fullColor: '#D97706',
        overBg: '#FEF2F2',
        overBorder: '1px solid #FECACA',
        overColor: '#DC2626',
        seatNormal: '#0284C7',
        manageBg: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)',
        manageBorder: '1px solid #C7D2FE',
        manageColor: '#3730A3',
        shareBg: '#F8FAFC',
        shareBorder: '1px solid #E2E8F0',
        shareColor: '#4F46E5',
        overlayBg: 'rgba(15, 23, 42, 0.45)',
        modalShadow: '0 24px 60px rgba(15, 23, 42, 0.18)',
        closeBg: '#F1F5F9',
        closeBorder: '1px solid #E2E8F0',
        closeColor: '#475569',
        noteBg: '#F5F3FF',
        noteBorder: '1px solid #DDD6FE',
        noteColor: '#4C1D95',
        cancelBg: '#F8FAFC',
        cancelBorder: '1px solid #CBD5E1',
        cancelColor: '#334155',
      }
    : {
        bannerBg: 'linear-gradient(125deg, #0E1424 0%, #111936 52%, #181438 100%)',
        bannerBorder: '1px solid rgba(99, 102, 241, 0.22)',
        bannerShadow: '0 10px 32px rgba(0, 0, 0, 0.35)',
        badgeBg: 'rgba(99, 102, 241, 0.14)',
        badgeBorder: '1px solid rgba(129, 140, 248, 0.3)',
        badgeColor: '#A5B4FC',
        heroTitle: '#F4F6FC',
        heading: '#F8FAFC',
        text: '#CBD5E1',
        muted: '#94A3B8',
        label: '#CBD5E1',
        cardBg: '#0E1424',
        cardBorder: '1px solid rgba(255, 255, 255, 0.08)',
        cardShadow: '0 10px 28px rgba(0, 0, 0, 0.35)',
        emptyBorder: '1.5px dashed rgba(255, 255, 255, 0.14)',
        emptyShadow: '0 10px 28px rgba(0, 0, 0, 0.28)',
        inputBg: '#0E1424',
        modalInputBg: '#141B2D',
        inputBorder: '1px solid rgba(255, 255, 255, 0.12)',
        inputShadow: '0 4px 16px rgba(0, 0, 0, 0.25)',
        subBg: '#141B2D',
        subBorder: '1px solid rgba(255, 255, 255, 0.08)',
        copyBg: 'rgba(255, 255, 255, 0.05)',
        copyBorder: '1px solid rgba(255, 255, 255, 0.12)',
        copyColor: '#CBD5E1',
        trackBg: 'rgba(255, 255, 255, 0.08)',
        activeBg: 'rgba(16, 185, 129, 0.14)',
        activeBorder: '1px solid rgba(16, 185, 129, 0.32)',
        activeColor: '#34D399',
        fullBg: 'rgba(245, 158, 11, 0.14)',
        fullBorder: '1px solid rgba(245, 158, 11, 0.32)',
        fullColor: '#FBBF24',
        overBg: 'rgba(239, 68, 68, 0.14)',
        overBorder: '1px solid rgba(239, 68, 68, 0.34)',
        overColor: '#F87171',
        seatNormal: '#38BDF8',
        manageBg: 'linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(14, 165, 233, 0.16) 100%)',
        manageBorder: '1px solid rgba(129, 140, 248, 0.34)',
        manageColor: '#C7D2FE',
        shareBg: 'rgba(255, 255, 255, 0.05)',
        shareBorder: '1px solid rgba(255, 255, 255, 0.1)',
        shareColor: '#A5B4FC',
        overlayBg: 'rgba(2, 6, 23, 0.72)',
        modalShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
        closeBg: 'rgba(255, 255, 255, 0.06)',
        closeBorder: '1px solid rgba(255, 255, 255, 0.12)',
        closeColor: '#CBD5E1',
        noteBg: 'rgba(99, 102, 241, 0.12)',
        noteBorder: '1px solid rgba(129, 140, 248, 0.28)',
        noteColor: '#C7D2FE',
        cancelBg: 'rgba(255, 255, 255, 0.05)',
        cancelBorder: '1px solid rgba(255, 255, 255, 0.12)',
        cancelColor: '#CBD5E1',
      };

  useEffect(() => {
    fetchClassrooms();
  }, []);

  const fetchClassrooms = async () => {
    try {
      setIsLoading(true);
      const res = await classroomApi.getClassrooms();
      setClassrooms(res.data?.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load classrooms');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return toast.error('Classroom name is required');

    try {
      setIsSubmitting(true);
      const res = await classroomApi.createClassroom(formData);
      toast.success('Classroom created successfully! 🎉');
      setShowCreateModal(false);
      setFormData({ name: '', description: '' });
      fetchClassrooms();
      if (res.data?.data?.id) {
        navigate(`/classrooms/${res.data.data.id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create classroom');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyInviteLink = (code) => {
    const link = `${window.location.origin}/classroom/join/${code}`;
    navigator.clipboard.writeText(link);
    setCopiedCode(code);
    toast.success('Classroom Join Link copied to clipboard!');
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const filtered = classrooms.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.invite_code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <PageWrapper title="Mentara Classrooms & Virtual Batches">
      <div style={{ maxWidth: 1300, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '4rem' }}>
        
        {/* ── HEADER BANNER ── */}
        <div style={{
          position: 'relative',
          background: t.bannerBg,
          border: t.bannerBorder,
          borderRadius: 24,
          padding: '2rem',
          boxShadow: t.bannerShadow,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1.25rem',
          overflow: 'hidden'
        }}>
          <div style={{ maxWidth: 750, position: 'relative', zIndex: 1 }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
              background: t.badgeBg, border: t.badgeBorder,
              padding: '0.3rem 0.85rem', borderRadius: 50, fontSize: '0.72rem', fontWeight: 800,
              color: t.badgeColor, textTransform: 'uppercase', marginBottom: '0.75rem', letterSpacing: '0.03em'
            }}>
              <Users size={14} /> Mentara Learning • Virtual Batch Manager
            </div>
            <h1 style={{ fontSize: '1.9rem', fontWeight: 800, color: t.heroTitle, margin: '0 0 0.5rem 0', letterSpacing: '-0.02em' }}>
              My Virtual Classrooms
            </h1>
            <p style={{ fontSize: '0.9rem', color: t.text, lineHeight: 1.6, margin: 0, fontWeight: 500 }}>
              Create isolated batch classrooms, invite students securely, and assign exclusive Cambridge Primary exams, materials, and assignments with seat capacity controls.
            </p>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              background: 'linear-gradient(135deg, #6366F1 0%, #0EA5E9 100%)',
              border: 'none',
              padding: '0.85rem 1.45rem',
              borderRadius: 14,
              color: '#fff',
              fontWeight: 800,
              fontSize: '0.9rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 6px 20px rgba(99, 102, 241, 0.28)',
              transition: 'all 0.2s',
              position: 'relative',
              zIndex: 1
            }}
          >
            <Plus size={18} /> Create Classroom
          </button>
        </div>

        {/* ── SEARCH & FILTER BAR ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '100%', maxWidth: 420 }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: t.muted }} />
            <input
              type="text"
              placeholder="Search classrooms by name or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                background: t.inputBg,
                border: t.inputBorder,
                borderRadius: 14,
                padding: '0.7rem 1rem 0.7rem 2.5rem',
                color: t.heading,
                fontSize: '0.86rem',
                fontWeight: 500,
                outline: 'none',
                boxShadow: t.inputShadow
              }}
            />
          </div>

          <div style={{ fontSize: '0.84rem', color: t.text, fontWeight: 600 }}>
            Showing <strong style={{ color: t.heading }}>{filtered.length}</strong> active classroom(s)
          </div>
        </div>

        {/* ── CLASSROOM GRID ── */}
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '4rem 0', color: t.muted, fontWeight: 600 }}>
            Loading Classrooms...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{
            background: t.cardBg,
            border: t.emptyBorder,
            borderRadius: 22,
            padding: '4rem 2rem',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem',
            boxShadow: t.emptyShadow
          }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: t.badgeBg, border: t.badgeBorder, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={28} color={t.badgeColor} />
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: t.heading, margin: 0 }}>No Classrooms Found</h3>
            <p style={{ fontSize: '0.88rem', color: t.muted, maxWidth: 460, margin: '0 auto', lineHeight: 1.55 }}>
              {searchQuery ? 'No classrooms match your search terms.' : 'Create your first classroom batch to invite students and assign targeted Cambridge Primary content.'}
            </p>
            {!searchQuery && (
              <button
                onClick={() => setShowCreateModal(true)}
                style={{
                  background: 'linear-gradient(135deg, #6366F1, #0EA5E9)', border: 'none',
                  padding: '0.75rem 1.35rem', borderRadius: 12, color: '#fff', fontWeight: 700,
                  fontSize: '0.85rem', cursor: 'pointer', marginTop: '0.5rem',
                  boxShadow: '0 4px 14px rgba(99, 102, 241, 0.25)'
                }}
              >
                + Create First Classroom
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1.25rem' }}>
            {filtered.map(c => {
              const activeCount = c.active_students || 0;
              const pendingCount = c.pending_invitations || 0;
              const usedSeats = c.used_seats || 0;
              const limit = c.effective_seat_limit || 10;
              const isOverLimit = c.is_over_limit || activeCount > limit;
              const isFull = usedSeats >= limit;

              const percent = Math.min(100, Math.round((usedSeats / limit) * 100));

              return (
                <div
                  key={c.id}
                  style={{
                    background: t.cardBg,
                    border: isOverLimit ? '1.5px solid #EF4444' : t.cardBorder,
                    borderRadius: 22,
                    padding: '1.5rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '1.25rem',
                    boxShadow: isOverLimit
                      ? '0 8px 24px rgba(239, 68, 68, 0.16)'
                      : t.cardShadow,
                    transition: 'all 0.2s',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  {/* Top Accent Strip */}
                  <div style={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0, height: 4,
                    background: isOverLimit
                      ? '#EF4444'
                      : 'linear-gradient(90deg, #6366F1 0%, #0EA5E9 100%)'
                  }} />

                  <div>
                    {/* Top row: Code Badge & Status */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.9rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, color: t.muted, textTransform: 'uppercase', letterSpacing: '0.5px' }}>CODE:</span>
                        <span style={{
                          background: t.badgeBg, border: t.badgeBorder,
                          padding: '0.22rem 0.65rem', borderRadius: 8, fontSize: '0.78rem', fontWeight: 800,
                          color: t.badgeColor, fontFamily: 'monospace'
                        }}>
                          {c.invite_code}
                        </span>
                        <button
                          onClick={() => copyInviteLink(c.invite_code)}
                          title="Copy Join Link"
                          style={{
                            background: t.copyBg, border: t.copyBorder,
                            borderRadius: 7, padding: '0.28rem 0.45rem', color: t.copyColor, cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center'
                          }}
                        >
                          {copiedCode === c.invite_code ? <Check size={13} color={t.activeColor} /> : <Copy size={13} />}
                        </button>
                      </div>

                      {isOverLimit ? (
                        <span style={{ background: t.overBg, border: t.overBorder, color: t.overColor, padding: '0.22rem 0.65rem', borderRadius: 50, fontSize: '0.7rem', fontWeight: 800 }}>
                          ⚠️ Over Limit
                        </span>
                      ) : isFull ? (
                        <span style={{ background: t.fullBg, border: t.fullBorder, color: t.fullColor, padding: '0.22rem 0.65rem', borderRadius: 50, fontSize: '0.7rem', fontWeight: 800 }}>
                          Full ({usedSeats}/{limit})
                        </span>
                      ) : (
                        <span style={{ background: t.activeBg, border: t.activeBorder, color: t.activeColor, padding: '0.22rem 0.65rem', borderRadius: 50, fontSize: '0.7rem', fontWeight: 800 }}>
                          Active
                        </span>
                      )}
                    </div>

                    {/* Classroom Name & Description */}
                    <h3 style={{ fontSize: '1.22rem', fontWeight: 800, color: t.heading, margin: '0 0 0.35rem 0', lineHeight: 1.3 }}>
                      {c.name}
                    </h3>
                    <p style={{ fontSize: '0.84rem', color: t.muted, margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: 38, fontWeight: 500 }}>
                      {c.description || 'No description provided.'}
                    </p>
                  </div>

                  {/* Seat Progress Bar & Stats */}
                  <div style={{ background: t.subBg, border: t.subBorder, borderRadius: 14, padding: '0.9rem 1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', fontWeight: 700, marginBottom: '0.45rem' }}>
                      <span style={{ color: t.text }}>Seat Allocation</span>
                      <span style={{ color: isOverLimit ? t.overColor : isFull ? t.fullColor : t.seatNormal, fontWeight: 800 }}>
                        {activeCount} Active {pendingCount > 0 ? `+ ${pendingCount} Pending` : ''} / {limit} Seats
                      </span>
                    </div>

                    <div style={{ width: '100%', height: 8, background: t.trackBg, borderRadius: 10, overflow: 'hidden' }}>
                      <div style={{
                        height: '100%',
                        width: `${percent}%`,
                        background: isOverLimit ? '#EF4444' : isFull ? '#F59E0B' : 'linear-gradient(90deg, #6366F1, #0EA5E9)',
                        borderRadius: 10,
                        transition: 'width 0.4s ease'
                      }} />
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '0.65rem' }}>
                    <button
                      onClick={() => navigate(`/classrooms/${c.id}`)}
                      style={{
                        flex: 1, padding: '0.72rem', borderRadius: 12,
                        border: t.manageBorder,
                        background: t.manageBg,
                        color: t.manageColor,
                        fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
                        transition: 'all 0.2s'
                      }}
                    >
                      Manage Classroom <ArrowRight size={14} />
                    </button>
                    <button
                      onClick={() => copyInviteLink(c.invite_code)}
                      title="Share Classroom Invite Link"
                      style={{
                        padding: '0.72rem 0.9rem', borderRadius: 12, border: t.shareBorder,
                        background: t.shareBg, color: t.shareColor,
                        fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: '0.35rem'
                      }}
                    >
                      <Share2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── CREATE CLASSROOM MODAL ── */}
        {showCreateModal && (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 100,
            background: t.overlayBg, backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
          }}>
            <div style={{
              background: t.cardBg, border: t.cardBorder,
              borderRadius: 24, padding: '2rem', maxWidth: 520, width: '100%',
              boxShadow: t.modalShadow, display: 'flex', flexDirection: 'column', gap: '1.25rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: t.heading, margin: 0 }}>Create New Classroom</h3>
                <button
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    background: t.closeBg, border: t.closeBorder, borderRadius: 10,
                    width: 32, height: 32, color: t.closeColor, fontSize: '0.95rem', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700
                  }}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: t.label, marginBottom: '0.4rem', display: 'block' }}>
                    Classroom Batch Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Stage 4 – Young Thinkers"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={{
                      width: '100%', background: t.modalInputBg, border: t.inputBorder,
                      borderRadius: 12, padding: '0.75rem 1rem', color: t.heading, fontSize: '0.88rem', fontWeight: 500, outline: 'none'
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: t.label, marginBottom: '0.4rem', display: 'block' }}>
                    Description / Target Objectives (Optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Brief description of course focus, schedule, or batch target..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    style={{
                      width: '100%', background: t.modalInputBg, border: t.inputBorder,
                      borderRadius: 12, padding: '0.75rem 1rem', color: t.heading, fontSize: '0.88rem', fontWeight: 500, outline: 'none', resize: 'vertical'
                    }}
                  />
                </div>

                <div style={{ background: t.noteBg, border: t.noteBorder, borderRadius: 12, padding: '0.85rem 1rem', fontSize: '0.8rem', color: t.noteColor, lineHeight: 1.5, fontWeight: 500 }}>
                  💡 <strong>Seat Quota Note:</strong> Maximum student capacity per classroom is automatically determined by your active teacher subscription plan.
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    style={{ flex: 1, padding: '0.75rem', borderRadius: 12, border: t.cancelBorder, background: t.cancelBg, color: t.cancelColor, fontWeight: 700, cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    style={{
                      flex: 1, padding: '0.75rem', borderRadius: 12, border: 'none',
                      background: 'linear-gradient(135deg, #6366F1, #0EA5E9)', color: '#fff',
                      fontWeight: 800, cursor: isSubmitting ? 'wait' : 'pointer',
                      boxShadow: '0 4px 14px rgba(99, 102, 241, 0.25)'
                    }}
                  >
                    {isSubmitting ? 'Creating...' : 'Create Classroom'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </PageWrapper>
  );
}
