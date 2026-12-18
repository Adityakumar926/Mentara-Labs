import { useState, useMemo, useEffect, useCallback } from 'react';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/api/services';
import { PageWrapper, Skeleton, Modal, Button } from '@/components/ui';
import {
  BookOpen, Layers, Book, FileText, Image as ImageIcon, Video, HelpCircle,
  CheckSquare, Square, Check, Trash2, X, Sparkles
} from 'lucide-react';
import HierarchySidebar from '@/components/shared/HierarchySidebar';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import toast from 'react-hot-toast';

const CSS = `
  .om-root {
    display: flex;
    height: 100vh;
    overflow: hidden;
    background: var(--navy, #09090b);
    color: var(--cream, #f4f4f5);
    font-family: 'Inter', sans-serif;
  }

  .om-main-content {
    flex: 1;
    overflow-y: auto;
    padding: 2rem 2.5rem;
  }

  .om-header {
    background: linear-gradient(135deg, rgba(124,58,237,0.12) 0%, rgba(0,212,255,0.06) 60%, transparent 100%);
    border: 1px solid var(--local-card-bdr, rgba(255,255,255,0.06));
    border-radius: 28px;
    padding: 2rem 2.5rem;
    margin-bottom: 2rem;
    backdrop-filter: blur(16px);
  }
  html.light .om-header, .light .om-header {
    background: #FFFFFF;
    border-color: #CBD5E1;
  }

  .om-title {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 1.8rem;
    font-weight: 700;
    margin: 0;
  }
  html.light .om-title, .light .om-title {
    color: #0F172A;
  }
  .om-subtitle {
    font-size: 0.85rem;
    color: var(--local-muted, #71717a);
    margin-top: 0.35rem;
  }
  html.light .om-subtitle, .light .om-subtitle {
    color: #475569;
  }

  /* LIST GRID */
  .om-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 1.25rem;
  }

  .om-card {
    background: var(--local-card-bg, rgba(255,255,255,0.015));
    border: 1px solid var(--local-card-bdr, rgba(255,255,255,0.06));
    border-radius: 20px;
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    transition: all 0.25s ease;
  }
  .om-card:hover {
    border-color: rgba(124, 58, 237, 0.3);
    transform: translateY(-2px);
    box-shadow: 0 8px 30px rgba(0,0,0,0.12);
  }
  html.light .om-card, .light .om-card {
    background: #FFFFFF;
    border-color: #CBD5E1;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
  }

  .om-card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid rgba(255,255,255,0.05);
    padding-bottom: 0.5rem;
  }
  html.light .om-card-header, .light .om-card-header {
    border-bottom-color: #F1F5F9;
  }

  .om-card-title {
    font-weight: 600;
    font-size: 0.85rem;
    color: var(--cream, #f4f4f5);
  }
  html.light .om-card-title, .light .om-card-title {
    color: #0F172A;
  }

  .om-badge {
    padding: 0.2rem 0.55rem;
    font-size: 0.65rem;
    font-weight: 700;
    border-radius: 50px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .om-card-body {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    font-size: 0.76rem;
    color: var(--local-muted, #71717a);
  }
  html.light .om-card-body, .light .om-card-body {
    color: #475569;
  }

  .om-stat-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .om-icon {
    width: 14px;
    height: 14px;
    color: var(--local-lavender, #C4B5FD);
  }
  html.light .om-icon, .light .om-icon {
    color: #4F46E5;
  }

  .om-crumb {
    font-size: 0.68rem;
    color: var(--local-lavender, #C4B5FD);
    opacity: 0.85;
  }
  html.light .om-crumb, .light .om-crumb {
    color: #4F46E5;
  }

  /* SEARCH & FILTER CONTROLS */
  .om-controls {
    display: flex;
    gap: 1rem;
    margin-bottom: 1.5rem;
    flex-wrap: wrap;
  }
  .om-tab-btn {
    padding: 0.5rem 1rem;
    border-radius: 12px;
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
    border: 1px solid var(--local-card-bdr, rgba(255,255,255,0.06));
    background: transparent;
    color: var(--local-muted, #71717a);
    transition: all 0.2s;
  }
  .om-tab-btn.active {
    background: linear-gradient(135deg, rgba(124,58,237,0.35), rgba(124,58,237,0.18));
    color: var(--local-lavender, #C4B5FD);
    border-color: rgba(124,58,237,0.3);
  }
  html.light .om-tab-btn, .light .om-tab-btn {
    background: #FFFFFF;
    border-color: #CBD5E1;
    color: #475569;
  }
  html.light .om-tab-btn.active, .light .om-tab-btn.active {
    background: rgba(124, 58, 237, 0.08);
    color: #7C3AED;
    border-color: rgba(124, 58, 237, 0.25);
  }

  /* Multi-select & Bulk Delete Controls */
  .om-card {
    position: relative;
    cursor: pointer;
  }
  .om-card.om-selected {
    border-color: #A78BFA !important;
    background: rgba(124, 58, 237, 0.14) !important;
    box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.4), 0 8px 24px rgba(124, 58, 237, 0.22);
  }
  html.light .om-card.om-selected, .light .om-card.om-selected {
    background: #F5F3FF !important;
    border-color: #7C3AED !important;
    box-shadow: 0 0 0 2px rgba(124, 58, 237, 0.25), 0 8px 20px rgba(124, 58, 237, 0.12);
  }
  .om-select-box {
    width: 22px;
    height: 22px;
    border-radius: 7px;
    flex-shrink: 0;
    border: 1.5px solid rgba(255, 255, 255, 0.25);
    background: rgba(15, 23, 42, 0.65);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #FFFFFF;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .om-select-box:hover {
    border-color: #A78BFA;
    background: rgba(124, 58, 237, 0.28);
  }
  .om-select-box.checked {
    background: linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%);
    border-color: #C4B5FD;
  }
  html.light .om-select-box:not(.checked), .light .om-select-box:not(.checked) {
    background: #FFFFFF;
    border-color: #94A3B8;
    color: #475569;
  }
  .om-del-icon-btn {
    width: 26px;
    height: 26px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.04);
    color: #94A3B8;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.16s ease;
    flex-shrink: 0;
  }
  .om-del-icon-btn:hover {
    background: rgba(239, 68, 68, 0.85);
    border-color: rgba(252, 165, 165, 0.4);
    color: #FFFFFF;
  }
  html.light .om-del-icon-btn, .light .om-del-icon-btn {
    background: #F8FAFC;
    border-color: #CBD5E1;
    color: #64748B;
  }
  .om-bulk-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-bottom: 1.25rem;
    padding: 0.7rem 1.05rem;
    border-radius: 16px;
    background: linear-gradient(135deg, rgba(124, 58, 237, 0.18) 0%, rgba(239, 68, 68, 0.09) 100%);
    border: 1px solid rgba(167, 139, 250, 0.35);
    backdrop-filter: blur(12px);
  }
  html.light .om-bulk-bar, .light .om-bulk-bar {
    background: linear-gradient(135deg, #F5F3FF 0%, #FEF2F2 100%);
    border-color: #C4B5FD;
  }
  .om-bulk-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.28rem 0.72rem;
    border-radius: 999px;
    background: rgba(124, 58, 237, 0.28);
    border: 1px solid rgba(196, 181, 253, 0.35);
    color: #EDE9FE;
    font-size: 0.76rem;
    font-weight: 800;
  }
  html.light .om-bulk-pill, .light .om-bulk-pill {
    background: #EDE9FE;
    color: #5B21B6;
  }
  .om-bulk-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.45rem 0.9rem;
    border-radius: 10px;
    font-size: 0.76rem;
    font-weight: 700;
    cursor: pointer;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: #E2E8F0;
    transition: all 0.18s ease;
  }
  .om-bulk-btn:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.12);
    color: #FFFFFF;
  }
  .om-bulk-btn.danger {
    background: linear-gradient(135deg, #EF4444 0%, #DC2626 100%);
    border-color: rgba(252, 165, 165, 0.4);
    color: #FFFFFF;
    box-shadow: 0 4px 14px rgba(239, 68, 68, 0.35);
  }
  .om-bulk-btn.danger:hover:not(:disabled) {
    background: linear-gradient(135deg, #F87171 0%, #EF4444 100%);
    transform: translateY(-1px);
  }
  .om-bulk-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  html.light .om-bulk-btn:not(.danger), .light .om-bulk-btn:not(.danger) {
    background: #FFFFFF;
    border-color: #CBD5E1;
    color: #334155;
  }
`;

export default function MaterialsPage() {
  const [selectedNode, setSelectedNode] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // all, worksheets, animations, videos, notes
  const [contentList, setContentList] = useState([]);
  const [loadingContent, setLoadingContent] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [confirmDeleteIds, setConfirmDeleteIds] = useState([]);
  const [deletingBulk, setDeletingBulk] = useState(false);

  const { data: hierarchy, loading: loadingHierarchy } = useApi(adminApi.getHierarchy);

  // Load all material items across topics by recursively scanning curriculum hierarchy
  useEffect(() => {
    if (!hierarchy) return;

    const fetchAllMaterials = async () => {
      setLoadingContent(true);
      const items = [];
      const topicIds = [];
      const topicToMeta = {};

      const traverse = (topics, currName, clsName, subjName) => {
        topics.forEach(t => {
          topicIds.push(t.id);
          topicToMeta[t.id] = { curriculum: currName, stage: clsName, subject: subjName, topic: t.name };
          if (t.children) traverse(t.children, currName, clsName, subjName);
        });
      };

      hierarchy.forEach(curr => {
        curr.classes.forEach(cls => {
          cls.subjects.forEach(subj => {
            traverse(subj.topics || [], curr.name, cls.name, subj.name);
          });
        });
      });

      try {
        const batchSize = 15;
        for (let i = 0; i < topicIds.length; i += batchSize) {
          const batch = topicIds.slice(i, i + batchSize);
          const results = await Promise.all(
            batch.map(tid => adminApi.getSubjectContent(tid).catch(() => null))
          );

          results.forEach((res, index) => {
            const tid = batch[index];
            const meta = topicToMeta[tid];
            let contentItems = [];
            if (res) {
              contentItems = res.data?.data ?? res.data ?? [];
            }
            if (Array.isArray(contentItems)) {
              contentItems.forEach(item => {
                items.push({
                  id: `mat-${item.id}`,
                  realId: item.id,
                  name: item.title,
                  type: 'material',
                  subType: item.content_type, // note, video, animation, worksheet
                  premium: item.is_premium,
                  curriculum: meta.curriculum,
                  stage: meta.stage,
                  subject: meta.subject,
                  topic: meta.topic,
                  topicId: tid
                });
              });
            }
          });
        }
      } catch (err) {
        console.error('Failed to load topic resources:', err);
      }
      setContentList(items);
      setLoadingContent(false);
    };

    fetchAllMaterials();
  }, [hierarchy]);

  // Combine & Filter everything dynamically
  const structuredData = useMemo(() => {
    let list = [];

    // 1. Add Materials filtered by subType matching Tab filter
    const mats = contentList;
    if (activeTab === 'all') {
      list = [...list, ...mats];
    } else if (activeTab === 'worksheets') {
      list = [...list, ...mats.filter(m => m.subType === 'worksheet')];
    } else if (activeTab === 'animations') {
      list = [...list, ...mats.filter(m => m.subType === 'animation')];
    } else if (activeTab === 'videos') {
      list = [...list, ...mats.filter(m => m.subType === 'video')];
    } else if (activeTab === 'notes') {
      list = [...list, ...mats.filter(m => m.subType === 'note')];
    }

    // 2. Apply left folder tree navigator filters
    if (selectedNode) {
      list = list.filter(item => {
        if (selectedNode.type === 'curriculum') {
          return item.curriculum === selectedNode.name || item.curriculumId === selectedNode.id;
        }
        if (selectedNode.type === 'class') {
          return item.stage === selectedNode.name || item.classId === selectedNode.id;
        }
        if (selectedNode.type === 'subject') {
          return item.subject === selectedNode.name || item.subjectId === selectedNode.id;
        }
        if (selectedNode.type === 'topic') {
          return item.topicId === selectedNode.id;
        }
        return true;
      });
    }

    return list;
  }, [contentList, activeTab, selectedNode]);

  const totalLoading = loadingHierarchy || loadingContent;

  const toggleSelect = useCallback((realId) => {
    setSelectMode(true);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(realId)) {
        next.delete(realId);
      } else {
        next.add(realId);
      }
      return next;
    });
  }, []);

  const allVisibleSelected = useMemo(() => {
    if (structuredData.length === 0) return false;
    return structuredData.every((item) => selectedIds.has(item.realId));
  }, [structuredData, selectedIds]);

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        structuredData.forEach((item) => next.delete(item.realId));
        return next;
      });
    } else {
      setSelectMode(true);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        structuredData.forEach((item) => next.add(item.realId));
        return next;
      });
    }
  };

  const handleExitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds(new Set());
  };

  const handleConfirmBulkDelete = async () => {
    if (!confirmDeleteIds.length || deletingBulk) return;
    setDeletingBulk(true);
    try {
      const res = await adminApi.bulkDeleteContent(confirmDeleteIds);
      const count = res?.data?.deletedCount ?? confirmDeleteIds.length;
      const deletedSet = new Set(confirmDeleteIds);
      setContentList((prev) => prev.filter((item) => !deletedSet.has(item.realId)));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        confirmDeleteIds.forEach((id) => next.delete(id));
        return next;
      });
      setConfirmDeleteIds([]);
      if (selectedIds.size <= confirmDeleteIds.length) {
        setSelectMode(false);
      }
      toast.success(`${count} material${count === 1 ? '' : 's'} deleted successfully`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete selected materials');
    } finally {
      setDeletingBulk(false);
    }
  };

  return (
    <PageWrapper className="p-0">
      <style>{CSS}</style>
      <div className="om-root">
        <HierarchySidebar
          selectedNodeId={selectedNode?.id}
          selectedNodeType={selectedNode?.type}
          onSelectNode={setSelectedNode}
        />

        <div className="om-main-content">
          {/* Header */}
          <div className="om-header">
            <h1 className="om-title">Uploaded Contents & Explorer</h1>
            <p className="om-subtitle">
              {selectedNode ? `Showing details under: ${selectedNode.pathNames ? selectedNode.pathNames.join(' > ') : selectedNode.name}` : 'Explore, navigate, and manage all worksheets, videos, simulations, and notes across the stage directories.'}
            </p>
          </div>

          {/* Tab Filters & Select Multiple Trigger */}
          <div className="om-controls" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button className={clsx('om-tab-btn', activeTab === 'all' && 'active')} onClick={() => setActiveTab('all')}>
                All Content ({structuredData.length})
              </button>
              <button className={clsx('om-tab-btn', activeTab === 'worksheets' && 'active')} onClick={() => setActiveTab('worksheets')}>
                Worksheets
              </button>
              <button className={clsx('om-tab-btn', activeTab === 'animations' && 'active')} onClick={() => setActiveTab('animations')}>
                Animations
              </button>
              <button className={clsx('om-tab-btn', activeTab === 'videos' && 'active')} onClick={() => setActiveTab('videos')}>
                Videos
              </button>
              <button className={clsx('om-tab-btn', activeTab === 'notes' && 'active')} onClick={() => setActiveTab('notes')}>
                Notes
              </button>
            </div>

            {structuredData.length > 0 && (
              <button
                type="button"
                className={clsx('om-tab-btn', selectMode && 'active')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                onClick={() => (selectMode ? handleExitSelectMode() : setSelectMode(true))}
              >
                <CheckSquare size={14} />
                {selectMode ? 'Done Selecting' : 'Select Multiple'}
              </button>
            )}
          </div>

          {/* Bulk Action Bar */}
          {(selectMode || selectedIds.size > 0) && structuredData.length > 0 && (
            <div className="om-bulk-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                <span className="om-bulk-pill">
                  <CheckSquare size={13} />
                  {selectedIds.size} selected
                </span>
                <button
                  type="button"
                  className="om-bulk-btn"
                  onClick={handleToggleSelectAll}
                >
                  {allVisibleSelected ? (
                    <>
                      <Square size={13} /> Deselect All ({structuredData.length})
                    </>
                  ) : (
                    <>
                      <CheckSquare size={13} /> Select All ({structuredData.length})
                    </>
                  )}
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="om-bulk-btn danger"
                  disabled={selectedIds.size === 0}
                  onClick={() => setConfirmDeleteIds(Array.from(selectedIds))}
                >
                  <Trash2 size={13} />
                  Delete Selected ({selectedIds.size})
                </button>
                <button
                  type="button"
                  className="om-bulk-btn"
                  onClick={handleExitSelectMode}
                >
                  <X size={13} />
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Grid display */}
          {totalLoading ? (
            <div className="om-grid">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="om-card" style={{ height: 160 }}>
                  <Skeleton style={{ height: 16, width: '70%' }} />
                  <Skeleton style={{ height: 12, width: '40%', marginTop: 8 }} />
                  <Skeleton style={{ height: 12, width: '50%', marginTop: 4 }} />
                </div>
              ))}
            </div>
          ) : structuredData.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '5rem 0', color: 'var(--local-muted, #71717a)' }}>
              <BookOpen size={48} style={{ opacity: 0.3, margin: '0 auto 1rem' }} />
              <p style={{ fontWeight: 600 }}>No items found</p>
              <p style={{ fontSize: '0.8rem', opacity: 0.7 }}>Select another curriculum folder or upload new worksheets/questions under this branch.</p>
            </div>
          ) : (
            <div className="om-grid">
              {structuredData.map(item => {
                const isSelected = selectedIds.has(item.realId);
                return (
                  <div
                    key={item.id}
                    className={clsx('om-card', isSelected && 'om-selected')}
                    onClick={() => toggleSelect(item.realId)}
                  >
                    <div className="om-card-header" style={{ gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', minWidth: 0, flex: 1 }}>
                        <button
                          type="button"
                          className={clsx('om-select-box', isSelected && 'checked')}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelect(item.realId);
                          }}
                          title={isSelected ? 'Deselect material' : 'Select material'}
                          aria-label={isSelected ? 'Deselect material' : 'Select material'}
                        >
                          {isSelected && <Check size={13} strokeWidth={3} />}
                        </button>
                        <span className="om-card-title" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={item.name}>
                          {item.name}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                        <span className={clsx('om-badge', 
                          item.type === 'exam' && 'badge-success',
                          item.type === 'question' && 'badge-indigo',
                          item.type === 'material' && 'badge-premium'
                        )}>
                          {item.subType}
                        </span>
                        <button
                          type="button"
                          className="om-del-icon-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteIds([item.realId]);
                          }}
                          title="Delete material"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <div className="om-card-body">
                      <div className="om-crumb">
                        {item.curriculum} &gt; {item.stage} &gt; {item.subject}
                      </div>
                      <div className="om-stat-row" style={{ marginTop: '0.2rem' }}>
                        <Layers className="om-icon" />
                        <span>Topic: {item.topic}</span>
                      </div>
                      <div className="om-stat-row">
                        {item.subType === 'video' && <Video className="om-icon" />}
                        {item.subType === 'worksheet' && <ImageIcon className="om-icon" />}
                        {item.subType === 'note' && <FileText className="om-icon" />}
                        {item.subType === 'animation' && <Sparkles className="om-icon" />}
                        {item.type === 'question' && <HelpCircle className="om-icon" />}
                        <span>Access: {item.premium ? '⭐ Premium Only' : 'Free tier'}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bulk / Single Delete Confirmation Modal */}
      <Modal
        open={confirmDeleteIds.length > 0}
        onClose={() => { if (!deletingBulk) setConfirmDeleteIds([]); }}
        title={`Delete ${confirmDeleteIds.length} Material${confirmDeleteIds.length === 1 ? '' : 's'}`}
        size="sm"
      >
        <p className="ui-confirm-desc" style={{ marginBottom: '1.25rem' }}>
          Are you sure you want to permanently delete <strong>{confirmDeleteIds.length}</strong> selected material{confirmDeleteIds.length === 1 ? '' : 's'} and their uploaded files? This action cannot be undone.
        </p>
        <div className="ui-confirm-actions">
          <Button variant="ghost" disabled={deletingBulk} onClick={() => setConfirmDeleteIds([])}>
            Cancel
          </Button>
          <Button variant="danger" loading={deletingBulk} onClick={handleConfirmBulkDelete}>
            Delete {confirmDeleteIds.length} Material{confirmDeleteIds.length === 1 ? '' : 's'}
          </Button>
        </div>
      </Modal>
    </PageWrapper>
  );
}
