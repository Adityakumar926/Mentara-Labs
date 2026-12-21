import React, { useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import useAuthStore from '@/store/authStore';
import toast from 'react-hot-toast';

export default function CheckpointTestPage() {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  const navigate = useNavigate();

  const isAuthed = Boolean(user || localStorage.getItem('accessToken'));

  const returnUrl = useMemo(() => {
    if (!isAuthed) return '/';
    if (user?.role === 'admin') return '/admin';
    if (user?.role === 'teacher') return '/courses';
    return '/student/dashboard';
  }, [isAuthed, user?.role]);

  const iframeSrc = useMemo(() => {
    const incoming = new URLSearchParams(location.search);
    const params = new URLSearchParams();
    params.set('authed', isAuthed ? '1' : '0');
    params.set('returnUrl', returnUrl);

    if (user?.name || user?.full_name) {
      params.set('name', (user.name || user.full_name).split(' ')[0]);
    }
    const sub = incoming.get('subject');
    const ch = incoming.get('chapter');
    if (sub) params.set('subject', sub);
    if (ch) params.set('chapter', ch);

    return `/checkpoint-arena/checkpoint-arena.html?${params.toString()}`;
  }, [isAuthed, returnUrl, user, location.search]);

  useEffect(() => {
    const handleMessage = (event) => {
      const msgType = event?.data?.type;
      if (!msgType) return;

      if (msgType === 'CHECKPOINT_REQUIRE_AUTH') {
        const payload = event.data.payload || {};
        const redirectParams = new URLSearchParams();
        if (payload.subject) redirectParams.set('subject', payload.subject);
        if (payload.chapterId) redirectParams.set('chapter', payload.chapterId);
        const queryStr = redirectParams.toString();
        const redirectPath = queryStr ? `/checkpoint-test?${queryStr}` : '/checkpoint-test';

        try {
          sessionStorage.setItem('mentara_post_auth_redirect', redirectPath);
          localStorage.setItem('mentara_post_auth_redirect', redirectPath);
        } catch (e) {
          // ignore storage errors
        }

        toast('Create a free account or sign in to unlock all 33 Checkpoint Revision chapters!', {
          icon: '🔐',
        });
        navigate(`/register?redirect=${encodeURIComponent(redirectPath)}`);
        return;
      }

      if (msgType === 'CHECKPOINT_EXIT') {
        navigate(returnUrl);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [navigate, returnUrl]);

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', background: '#F8FAFC' }}>
      <iframe
        src={iframeSrc}
        title="Mentara Checkpoint Revision — Cambridge Primary Stage 5 Adaptive Arena"
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          display: 'block',
        }}
        allow="autoplay"
      />
    </div>
  );
}
