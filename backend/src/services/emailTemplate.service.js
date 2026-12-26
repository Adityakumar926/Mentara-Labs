// backend/src/services/emailTemplate.service.js
// Branded responsive HTML email renderer, token engine, and starter presets

const STARTER_TEMPLATES = [
  {
    id: 'vip_upgrade',
    label: 'VIP Upgrade Promo',
    badge: '⭐ Special Offer',
    accent: '#F59E0B',
    subject: 'Unlock Full Access to {{curriculum}} Interactive Labs, {{first_name}}! ⭐',
    body:
      'Hi {{first_name}},\n\nYou are making great progress in {{stage}}! Ready to supercharge your preparation?\n\nWith Mentara Premium VIP, you unlock:\n• Unlimited 3D Interactive Simulations & Study Adventures\n• Complete Printable Worksheets & Curated PDF Notes\n• Smart Practice Exams with Instant AI Voice Tutor Explanations\n\nUpgrade today and take your learning to the next level!',
    cta_label: 'Explore Premium VIP',
  },
  {
    id: 'reengage',
    label: 'We Miss You / Streak Boost',
    badge: '🔥 Learning Boost',
    accent: '#7C3AED',
    subject: '{{first_name}}, your {{stage}} study desk is waiting for you! 🚀',
    body:
      'Hi {{first_name}},\n\nA quick 10-minute session today can spark a whole new learning streak! Your {{curriculum}} lessons, notes, and interactive 3D labs in {{stage}} are ready whenever you are.\n\nLog back in today and keep building your momentum!',
    cta_label: 'Resume My Learning',
  },
  {
    id: 'new_launch',
    label: 'New Feature / Course Launch',
    badge: '✨ New on Mentara',
    accent: '#06B6D4',
    subject: 'Exciting New Updates Just Landed on Mentara Learning, {{first_name}}! ✨',
    body:
      'Hi {{first_name}},\n\nWe have just added brand-new interactive resources and tools to make studying {{curriculum}} ({{stage}}) easier, faster, and way more fun.\n\nLog in now to explore the newest updates first!',
    cta_label: 'Check Out What’s New',
  },
  {
    id: 'exam_prep',
    label: 'Exam Readiness Reminder',
    badge: '🎯 Exam Prep',
    accent: '#10B981',
    subject: 'Ace Your Upcoming {{stage}} Exams with Smart Practice, {{first_name}} 🎯',
    body:
      'Hi {{first_name}},\n\nExams feel effortless when you practice consistently! Dive into topic-wise practice quizzes, revision PDFs, and timed mock exams designed specifically for {{curriculum}} ({{stage}}).\n\nTake a quick practice quiz today and see your instant score breakdown.',
    cta_label: 'Start Practice Exam',
  },
  {
    id: 'teacher_outreach',
    label: 'Teacher & Classroom Spotlight',
    badge: '🛡️ For Educators',
    accent: '#6366F1',
    subject: 'Engage Your Classroom with Mentara 3D Labs & Smart Quizzes, {{first_name}} 🛡️',
    body:
      'Hi {{first_name}},\n\nMentara Learning makes it effortless to share interactive 3D simulations, curated worksheets, and auto-graded assessments with your students.\n\nLog in to your Teacher Dashboard to manage classrooms, track streaks, and assign fresh materials in seconds!',
    cta_label: 'Open Teacher Studio',
  },
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getUserTokens(user = {}, settings = {}) {
  const fullName = String(user.full_name || 'Learner').trim() || 'Learner';
  const firstName = fullName.split(/\s+/)[0] || 'Learner';
  const roleRaw = String(user.role || 'student').toLowerCase();
  const roleLabel = roleRaw === 'teacher' ? 'Teacher' : roleRaw === 'admin' ? 'Admin' : 'Student';
  const stage = user.class_name || user.stage || 'your enrolled stage';
  const curriculum = user.curriculum_name || 'Mentara Learning';
  const plan = user.is_premium ? 'Premium VIP' : 'Free Tier';
  const streak = String(user.current_streak ?? user.streak ?? 0);
  const portalUrl = (settings.portal_url || process.env.FRONTEND_URL || 'https://www.mentp.com').replace(/\/$/, '');

  return {
    first_name: firstName,
    full_name: fullName,
    email: user.email || '',
    role: roleLabel,
    stage,
    curriculum,
    plan,
    streak,
    portal_url: portalUrl,
  };
}

function interpolateTokens(text, tokens) {
  if (!text) return '';
  return String(text).replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    const val = tokens[key.toLowerCase()];
    return val !== undefined && val !== null ? String(val) : '';
  });
}

function formatBodyToHtml(bodyText, accentColor) {
  const paragraphs = String(bodyText || '')
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return paragraphs
    .map((para) => {
      const lines = para.split('\n').map((l) => l.trim()).filter(Boolean);
      const isBulletList = lines.length > 0 && lines.every((l) => /^[•\-*]\s+/.test(l));
      if (isBulletList) {
        const itemsHtml = lines
          .map((l) => {
            const clean = escapeHtml(l.replace(/^[•\-*]\s+/, ''));
            return `<tr>
              <td valign="top" style="padding:5px 10px 5px 0; color:${accentColor}; font-weight:700; font-size:15px; line-height:1.6;">&#9679;</td>
              <td style="padding:5px 0; color:#334155; font-size:15px; line-height:1.6;">${clean}</td>
            </tr>`;
          })
          .join('');
        return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:12px 0 16px;">${itemsHtml}</table>`;
      }

      const htmlLines = lines.map((l) => escapeHtml(l)).join('<br />');
      return `<p style="margin:0 0 15px; color:#334155; font-size:15px; line-height:1.7;">${htmlLines}</p>`;
    })
    .join('');
}

function buildMaterialCardsHtml(materials = [], accentColor = '#7C3AED') {
  if (!Array.isArray(materials) || materials.length === 0) return '';

  const typeMeta = {
    note: { label: 'PDF NOTE', bg: '#EFF6FF', color: '#2563EB', icon: '📄' },
    animation: { label: '3D SIMULATION', bg: '#ECFDF5', color: '#059669', icon: '✨' },
    video: { label: 'VIDEO LESSON', bg: '#F5F3FF', color: '#7C3AED', icon: '🎬' },
    worksheet: { label: 'WORKSHEET', bg: '#FFFBEB', color: '#D97706', icon: '📝' },
  };

  const rows = materials
    .slice(0, 12)
    .map((m) => {
      const meta = typeMeta[m.content_type] || { label: 'RESOURCE', bg: '#F1F5F9', color: '#475569', icon: '📚' };
      const title = escapeHtml(m.title || 'New Material');
      const sub = escapeHtml([m.subject_name, m.topic_name].filter(Boolean).join(' • '));
      return `
        <tr>
          <td style="padding:10px 14px; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:12px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td width="34" valign="middle" style="font-size:20px;">${meta.icon}</td>
                <td valign="middle" style="padding-left:6px;">
                  <div style="font-size:14px; font-weight:700; color:#0F172A; line-height:1.35;">${title}</div>
                  ${sub ? `<div style="font-size:12px; color:#64748B; margin-top:2px;">${sub}</div>` : ''}
                </td>
                <td align="right" valign="middle" style="padding-left:8px; white-space:nowrap;">
                  <span style="display:inline-block; padding:3px 8px; border-radius:999px; background:${meta.bg}; color:${meta.color}; font-size:10px; font-weight:800; letter-spacing:0.05em;">
                    ${meta.label}
                  </span>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr><td style="height:8px;"></td></tr>
      `;
    })
    .join('');

  const moreNote =
    materials.length > 12
      ? `<p style="margin:6px 0 0; font-size:12px; color:#64748B; text-align:center;">+ ${materials.length - 12} more new resource(s) waiting on your dashboard</p>`
      : '';

  return `
    <div style="margin:20px 0 22px; padding:16px; border-radius:16px; background:#FFFFFF; border:1px solid #E2E8F0; border-top:3px solid ${accentColor};">
      <div style="font-size:12px; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:${accentColor}; margin-bottom:12px;">
        Newly Uploaded Materials (${materials.length})
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${rows}
      </table>
      ${moreNote}
    </div>
  `;
}

function renderBrandedEmail({
  subject,
  body,
  ctaLabel,
  ctaUrl,
  badgeText,
  emoji,
  accentColor,
  user = {},
  settings = {},
  extraHtmlBlock = '',
  unsubscribeUrl = '',
}) {
  const tokens = getUserTokens(user, settings);
  const renderedSubject = interpolateTokens(subject || 'Update from Mentara Learning', tokens);
  const renderedBody = interpolateTokens(body || '', tokens);
  const resolvedAccent = accentColor || settings.brand_accent || '#7C3AED';
  const brandName = escapeHtml(settings.brand_name || 'Mentara Learning');
  const portalUrl = (ctaUrl && ctaUrl.trim()) || tokens.portal_url;
  const resolvedCtaLabel = interpolateTokens(ctaLabel || 'Explore Mentara Learning', tokens);
  const rawFooter = String(settings.footer_text || 'Mentara Learning · Empowering Cambridge Primary')
    .replace(/\s*&\s*IBDP\s+Learners\s+Worldwide/gi, '')
    .trim();
  const footerText = escapeHtml(rawFooter || 'Mentara Learning · Empowering Cambridge Primary');
  const bodyHtml = formatBodyToHtml(renderedBody, resolvedAccent);

  const logoBlock = settings.brand_logo_url
    ? `<img src="${escapeHtml(settings.brand_logo_url)}" alt="${brandName}" style="height:36px; max-width:180px; object-fit:contain; display:inline-block;" />`
    : `<span style="display:inline-block; font-family:'Segoe UI',Arial,sans-serif; font-size:21px; font-weight:900; color:#FFFFFF; letter-spacing:-0.02em;">${brandName}</span>`;

  const badgeHtml =
    badgeText || emoji
      ? `<div style="margin-top:12px;">
          <span style="display:inline-block; padding:5px 14px; border-radius:999px; background:rgba(255,255,255,0.18); border:1px solid rgba(255,255,255,0.28); color:#FFFFFF; font-size:12px; font-weight:700; letter-spacing:0.03em;">
            ${emoji ? `${escapeHtml(emoji)} ` : ''}${escapeHtml(badgeText || '')}
          </span>
        </div>`
      : '';

  const unsubHtml = unsubscribeUrl
    ? `<p style="margin:10px 0 0; font-size:11px; color:#94A3B8;">
         You received this email because you have an account on ${brandName}.
         <a href="${escapeHtml(unsubscribeUrl)}" style="color:#64748B; text-decoration:underline;">Unsubscribe from marketing emails</a>
       </p>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(renderedSubject)}</title>
</head>
<body style="margin:0; padding:0; background-color:#F1F5F9; font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif; -webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F1F5F9; padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px; width:100%; background:#FFFFFF; border-radius:22px; overflow:hidden; box-shadow:0 16px 40px rgba(15,23,42,0.08); border:1px solid #E2E8F0;">
          <!-- Header Banner -->
          <tr>
            <td align="center" style="background:linear-gradient(135deg, ${resolvedAccent} 0%, #1E1B4B 100%); background-color:${resolvedAccent}; padding:32px 28px 28px;">
              ${logoBlock}
              ${badgeHtml}
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:32px 32px 24px;">
              <h1 style="margin:0 0 18px; font-size:21px; font-weight:800; color:#0F172A; line-height:1.35; letter-spacing:-0.01em;">
                ${escapeHtml(renderedSubject)}
              </h1>

              ${bodyHtml}

              ${extraHtmlBlock || ''}

              ${
                resolvedCtaLabel
                  ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 8px;">
                      <tr>
                        <td align="center" style="border-radius:12px; background:${resolvedAccent};">
                          <a href="${escapeHtml(portalUrl)}" target="_blank" style="display:inline-block; padding:13px 28px; font-size:14px; font-weight:800; color:#FFFFFF; text-decoration:none; letter-spacing:0.01em; border-radius:12px;">
                            ${escapeHtml(resolvedCtaLabel)} &rarr;
                          </a>
                        </td>
                      </tr>
                    </table>`
                  : ''
              }
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background:#F8FAFC; border-top:1px solid #E2E8F0; padding:20px 28px;">
              <p style="margin:0; font-size:12px; font-weight:600; color:#475569;">${footerText}</p>
              <p style="margin:6px 0 0; font-size:11px; color:#94A3B8;">
                <a href="${escapeHtml(tokens.portal_url)}" style="color:${resolvedAccent}; text-decoration:none; font-weight:600;">${escapeHtml(tokens.portal_url)}</a>
              </p>
              ${unsubHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const plainText = [
    renderedSubject,
    '',
    renderedBody,
    '',
    resolvedCtaLabel ? `${resolvedCtaLabel}: ${portalUrl}` : '',
    unsubscribeUrl ? `Unsubscribe: ${unsubscribeUrl}` : '',
  ]
    .filter((line) => line !== null && line !== undefined)
    .join('\n');

  return {
    subject: renderedSubject,
    html,
    text: plainText,
    tokens,
  };
}

module.exports = {
  STARTER_TEMPLATES,
  getUserTokens,
  interpolateTokens,
  buildMaterialCardsHtml,
  renderBrandedEmail,
};
