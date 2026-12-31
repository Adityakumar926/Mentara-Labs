import { useState, useEffect, useMemo } from 'react';
import {
  Star, MessageSquareHeart, Search, Trash2, CheckCircle2, Clock,
  Mail, Phone, GraduationCap, RefreshCw, Globe, LayoutDashboard, AlertCircle
} from 'lucide-react';
import { PageWrapper } from '@/components/ui';
import { feedbackApi } from '@/api/services';
import toast from 'react-hot-toast';

export default function FeedbackPage() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    avg_rating: 0,
    unread_count: 0,
    five_star_count: 0,
    landing_count: 0,
    dashboard_count: 0,
  });
  const [notifyEmail, setNotifyEmail] = useState('ensoacademia@gmail.com');
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all'); // 'all' | 'landing' | 'dashboard'
  const [ratingFilter, setRatingFilter] = useState('all'); // 'all' | '5'..'1'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'new' | 'reviewed'
  const [selectedIds, setSelectedIds] = useState([]);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchFeedback = async () => {
    try {
      setLoading(true);
      const res = await feedbackApi.listAdmin();
      const payload = res.data?.data || {};
      setItems(payload.items || []);
      if (payload.stats) setStats(payload.stats);
      if (payload.notify_email) setNotifyEmail(payload.notify_email);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load feedback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
      if (ratingFilter !== 'all' && String(item.rating) !== ratingFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const hay = [
          item.display_name || item.user_name,
          item.display_email || item.user_email,
          item.user_role,
          item.user_stage,
          item.display_phone || item.user_phone,
          item.message,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, sourceFilter, ratingFilter, statusFilter]);

  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === 'reviewed' ? 'new' : 'reviewed';
    try {
      await feedbackApi.updateStatus(item.id, nextStatus);
      setItems((prev) => prev.map((r) => (r.id === item.id ? { ...r, status: nextStatus } : r)));
      setStats((prev) => ({
        ...prev,
        unread_count: prev.unread_count + (nextStatus === 'new' ? 1 : -1),
      }));
      toast.success(nextStatus === 'reviewed' ? 'Marked as reviewed' : 'Marked as new');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDeleteOne = async (id) => {
    if (!window.confirm('Delete this feedback entry permanently?')) return;
    try {
      await feedbackApi.deleteItem(id);
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      toast.success('Feedback deleted');
      fetchFeedback();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete feedback');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected feedback item(s) permanently?`)) return;
    try {
      setIsDeleting(true);
      await feedbackApi.bulkDelete(selectedIds);
      setSelectedIds([]);
      toast.success(`Deleted ${selectedIds.length} feedback item(s)`);
      fetchFeedback();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Bulk delete failed');
    } finally {
      setIsDeleting(false);
    }
  };

  const allFilteredSelected = filtered.length > 0 && filtered.every((f) => selectedIds.includes(f.id));
  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const visibleSet = new Set(filtered.map((f) => f.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filtered.map((f) => f.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const roleBadgeStyle = (role) => {
    const r = (role || '').toLowerCase();
    if (r === 'teacher') return { bg: 'rgba(139, 92, 246, 0.14)', bdr: 'rgba(139, 92, 246, 0.32)', color: '#A78BFA' };
    if (r === 'student') return { bg: 'rgba(14, 165, 233, 0.14)', bdr: 'rgba(56, 189, 248, 0.32)', color: '#38BDF8' };
    return { bg: 'rgba(148, 163, 184, 0.14)', bdr: 'rgba(148, 163, 184, 0.28)', color: '#94A3B8' };
  };

  return (
    <PageWrapper title="User Feedback">
      <div style={{ maxWidth: 1360, margin: '0 auto', padding: '1.25rem 1.5rem 3rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div style={{
              width: 44, height: 44, borderRadius: 14,
              background: 'rgba(34, 211, 238, 0.12)', border: '1px solid rgba(34, 211, 238, 0.28)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#22D3EE',
            }}>
              <MessageSquareHeart size={21} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                User Feedback Inbox
              </h1>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0.18rem 0 0', fontWeight: 500 }}>
                Ratings &amp; messages submitted from the Landing Page footer and Student/Teacher dashboards.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
              padding: '0.42rem 0.85rem', borderRadius: 999,
              background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.28)',
              color: '#34D399', fontSize: '0.74rem', fontWeight: 700,
            }}>
              <Mail size={13} />
              <span>Alerts → {notifyEmail}</span>
            </span>

            <button
              type="button"
              onClick={fetchFeedback}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.48rem 0.9rem', borderRadius: 10,
                background: 'var(--color-surface)', border: '1px solid var(--color-surface-border)',
                color: 'var(--color-text-primary)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer',
              }}
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.9rem' }}>
          {[
            { label: 'Total Feedback', value: stats.total, sub: `${stats.landing_count} Landing · ${stats.dashboard_count} Dashboard`, accent: '#22D3EE' },
            { label: 'Average Rating', value: stats.total ? `${stats.avg_rating} ★` : '—', sub: 'Out of 5.0 stars', accent: '#F59E0B' },
            { label: 'New / Unread', value: stats.unread_count, sub: 'Awaiting review', accent: '#A78BFA' },
            { label: '5-Star Reviews', value: stats.five_star_count, sub: stats.total ? `${Math.round((stats.five_star_count / stats.total) * 100)}% of total` : 'No reviews yet', accent: '#34D399' },
          ].map((card) => (
            <div
              key={card.label}
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-surface-border)',
                borderRadius: 16,
                padding: '1.1rem 1.25rem',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-muted)' }}>
                {card.label}
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: card.accent, marginTop: '0.3rem', lineHeight: 1.15 }}>
                {card.value}
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)', marginTop: '0.25rem', fontWeight: 500 }}>
                {card.sub}
              </div>
            </div>
          ))}
        </div>

        {/* Filter & Bulk Action Toolbar */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem',
          background: 'var(--color-surface)', border: '1px solid var(--color-surface-border)',
          borderRadius: 16, padding: '0.85rem 1rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', flex: '1 1 320px' }}>
            <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
              <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
              <input
                type="text"
                placeholder="Search user, email, stage, or message..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: '100%', padding: '0.5rem 0.75rem 0.5rem 2.1rem', borderRadius: 10,
                  background: 'var(--color-navy)', border: '1px solid var(--color-surface-border)',
                  color: 'var(--color-text-primary)', fontSize: '0.8rem', outline: 'none',
                }}
              />
            </div>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              style={{
                padding: '0.5rem 0.75rem', borderRadius: 10,
                background: 'var(--color-navy)', border: '1px solid var(--color-surface-border)',
                color: 'var(--color-text-primary)', fontSize: '0.78rem', fontWeight: 600, outline: 'none', cursor: 'pointer',
              }}
            >
              <option value="all">All Sources</option>
              <option value="landing">Landing Page</option>
              <option value="dashboard">User Dashboard</option>
            </select>

            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              style={{
                padding: '0.5rem 0.75rem', borderRadius: 10,
                background: 'var(--color-navy)', border: '1px solid var(--color-surface-border)',
                color: 'var(--color-text-primary)', fontSize: '0.78rem', fontWeight: 600, outline: 'none', cursor: 'pointer',
              }}
            >
              <option value="all">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                padding: '0.5rem 0.75rem', borderRadius: 10,
                background: 'var(--color-navy)', border: '1px solid var(--color-surface-border)',
                color: 'var(--color-text-primary)', fontSize: '0.78rem', fontWeight: 600, outline: 'none', cursor: 'pointer',
              }}
            >
              <option value="all">All Status</option>
              <option value="new">New</option>
              <option value="reviewed">Reviewed</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {filtered.length > 0 && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.76rem', fontWeight: 600, color: 'var(--color-text-secondary)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  onChange={toggleSelectAll}
                  style={{ accentColor: '#22D3EE', width: 15, height: 15 }}
                />
                <span>Select all ({filtered.length})</span>
              </label>
            )}

            {selectedIds.length > 0 && (
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleBulkDelete}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
                  padding: '0.46rem 0.85rem', borderRadius: 10,
                  background: 'rgba(239, 68, 68, 0.14)', border: '1px solid rgba(239, 68, 68, 0.35)',
                  color: '#F87171', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer',
                }}
              >
                <Trash2 size={13} />
                <span>Delete ({selectedIds.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Feedback List */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--color-text-muted)', fontSize: '0.88rem', fontWeight: 600 }}>
            Loading feedback submissions...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '4rem 1.5rem',
            background: 'var(--color-surface)', border: '1.5px dashed var(--color-surface-border)',
            borderRadius: 20, color: 'var(--color-text-muted)',
          }}>
            <MessageSquareHeart size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.45 }} />
            <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
              No Feedback Found
            </div>
            <p style={{ fontSize: '0.82rem', margin: '0.3rem 0 0' }}>
              {items.length === 0
                ? 'Feedback submitted from the landing page footer and user dashboards will appear here.'
                : 'Try adjusting your search or filter criteria.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {filtered.map((item) => {
              const displayName = item.display_name || item.user_name || 'Guest Visitor';
              const displayEmail = item.display_email || item.user_email;
              const displayPhone = item.display_phone || item.user_phone;
              const rBadge = roleBadgeStyle(item.user_role);
              const isSelected = selectedIds.includes(item.id);
              const isReviewed = item.status === 'reviewed';
              const initials = displayName.slice(0, 1).toUpperCase();

              return (
                <div
                  key={item.id}
                  style={{
                    background: 'var(--color-surface)',
                    border: isSelected
                      ? '1.5px solid #22D3EE'
                      : isReviewed
                      ? '1px solid var(--color-surface-border)'
                      : '1px solid rgba(34, 211, 238, 0.28)',
                    borderRadius: 18,
                    padding: '1.15rem 1.3rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.85rem',
                  }}
                >
                  {/* Top Row: User Info + Rating + Actions */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.85rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', minWidth: 0, flex: '1 1 300px' }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]
                          )
                        }
                        style={{ marginTop: 10, accentColor: '#22D3EE', width: 15, height: 15, cursor: 'pointer', flexShrink: 0 }}
                      />

                      <div style={{
                        width: 38, height: 38, borderRadius: 12,
                        background: 'linear-gradient(135deg, #6366F1, #0EA5E9)',
                        color: '#FFFFFF', fontWeight: 800, fontSize: '0.9rem',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        overflow: 'hidden', flexShrink: 0,
                      }}>
                        {item.avatar_url ? (
                          <img src={item.avatar_url} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          initials
                        )}
                      </div>

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.94rem', fontWeight: 800, color: 'var(--color-text-primary)' }}>
                            {displayName}
                          </span>
                          <span style={{
                            fontSize: '0.66rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em',
                            padding: '2px 8px', borderRadius: 999,
                            background: rBadge.bg, border: `1px solid ${rBadge.bdr}`, color: rBadge.color,
                          }}>
                            {item.user_role || 'visitor'}
                          </span>
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            fontSize: '0.67rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999,
                            background: item.source === 'dashboard' ? 'rgba(99,102,241,0.12)' : 'rgba(16,185,129,0.12)',
                            color: item.source === 'dashboard' ? '#818CF8' : '#34D399',
                          }}>
                            {item.source === 'dashboard' ? <LayoutDashboard size={11} /> : <Globe size={11} />}
                            {item.source === 'dashboard' ? 'Dashboard' : 'Landing Page'}
                          </span>
                          <span style={{
                            fontSize: '0.66rem', fontWeight: 800, textTransform: 'uppercase', padding: '2px 8px', borderRadius: 999,
                            background: isReviewed ? 'rgba(148,163,184,0.12)' : 'rgba(245,158,11,0.14)',
                            color: isReviewed ? '#94A3B8' : '#FBBF24',
                          }}>
                            {isReviewed ? 'Reviewed' : 'New'}
                          </span>
                        </div>

                        {/* Metadata Details */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', flexWrap: 'wrap', marginTop: '0.32rem', fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 500 }}>
                          {displayEmail && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Mail size={12} /> {displayEmail}
                            </span>
                          )}
                          {item.user_stage && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <GraduationCap size={12} /> {item.user_stage}
                            </span>
                          )}
                          {displayPhone && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Phone size={12} /> {displayPhone}
                            </span>
                          )}
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Clock size={12} /> {new Date(item.created_at).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Stars + Action Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                      <div style={{
                        display: 'inline-flex', alignItems: 'center', gap: 3,
                        padding: '0.3rem 0.65rem', borderRadius: 999,
                        background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.28)',
                      }}>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            size={13}
                            fill={s <= item.rating ? '#F59E0B' : 'none'}
                            stroke={s <= item.rating ? '#F59E0B' : '#64748B'}
                          />
                        ))}
                        <span style={{ marginLeft: 4, fontSize: '0.72rem', fontWeight: 800, color: '#FBBF24' }}>
                          {item.rating}/5
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '0.36rem 0.72rem', borderRadius: 9,
                          background: isReviewed ? 'var(--color-surface-hover)' : 'rgba(16, 185, 129, 0.12)',
                          border: isReviewed ? '1px solid var(--color-surface-border)' : '1px solid rgba(16, 185, 129, 0.3)',
                          color: isReviewed ? 'var(--color-text-secondary)' : '#34D399',
                          fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer',
                        }}
                      >
                        <CheckCircle2 size={13} />
                        <span>{isReviewed ? 'Mark New' : 'Mark Reviewed'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteOne(item.id)}
                        title="Delete feedback"
                        style={{
                          width: 30, height: 30, borderRadius: 9,
                          background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.26)',
                          color: '#F87171', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Message Body */}
                  <div style={{
                    marginLeft: '1.75rem',
                    padding: '0.85rem 1rem',
                    borderRadius: 12,
                    background: 'var(--color-surface-card)',
                    border: '1px solid var(--color-surface-border)',
                    color: 'var(--color-text-primary)',
                    fontSize: '0.86rem',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
                  }}>
                    {item.message}
                  </div>

                  {/* Email Notification Status Footer */}
                  <div style={{ marginLeft: '1.75rem', fontSize: '0.71rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                    {item.email_sent ? (
                      <>
                        <CheckCircle2 size={12} color="#34D399" />
                        <span style={{ color: '#34D399', fontWeight: 600 }}>Email notification sent to {notifyEmail}</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle size={12} color="#F59E0B" />
                        <span>
                          Email alert pending/skipped{item.email_error ? `: ${item.email_error}` : ''}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
