const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { getSettings, sendEmailMessage } = require('../services/email.service');

const DEFAULT_FEEDBACK_EMAIL = process.env.FEEDBACK_NOTIFY_EMAIL || 'ensoacademia@gmail.com';

let tableInitialized = false;

async function initFeedbackTable() {
  if (tableInitialized) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS user_feedback (
      id SERIAL PRIMARY KEY,
      user_id UUID REFERENCES users(id) ON DELETE SET NULL,
      user_name VARCHAR(160) NOT NULL,
      user_email VARCHAR(255),
      user_role VARCHAR(40) DEFAULT 'visitor',
      user_stage VARCHAR(120),
      user_phone VARCHAR(40),
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      message TEXT NOT NULL,
      source VARCHAR(50) NOT NULL DEFAULT 'landing',
      status VARCHAR(24) NOT NULL DEFAULT 'new',
      email_sent BOOLEAN DEFAULT FALSE,
      email_error TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  await db.query(`
    CREATE INDEX IF NOT EXISTS idx_user_feedback_created_at
    ON user_feedback (created_at DESC);
  `);
  tableInitialized = true;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function resolveOptionalUser(req) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    if (!token) return null;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded?.id) return null;

    const { rows } = await db.query(
      `SELECT u.id, u.full_name, u.email, u.role, u.phone,
              cl.name AS class_name, cur.name AS curriculum_name
       FROM users u
       LEFT JOIN classes cl ON cl.id = u.class_id
       LEFT JOIN curriculums cur ON cur.id = u.curriculum_id
       WHERE u.id = $1`,
      [decoded.id]
    );
    return rows[0] || null;
  } catch (_) {
    return null;
  }
}

function buildFeedbackEmailHtml(entry) {
  const rating = Number(entry.rating) || 5;
  const filledStars = '★'.repeat(rating);
  const emptyStars = '☆'.repeat(5 - rating);
  const ratingColor = rating >= 4 ? '#10B981' : rating === 3 ? '#F59E0B' : '#EF4444';
  const sourceLabel = entry.source === 'dashboard' ? 'User Dashboard' : 'Landing Page Footer';
  const roleLabel = entry.user_role
    ? entry.user_role.charAt(0).toUpperCase() + entry.user_role.slice(1)
    : 'Visitor';
  const submittedAt = new Date(entry.created_at || Date.now()).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#F1F5F9;font-family:'Segoe UI',Inter,Arial,sans-serif;color:#0F172A;">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:18px;border:1px solid #E2E8F0;overflow:hidden;box-shadow:0 8px 28px rgba(15,23,42,0.06);">
    <div style="background:linear-gradient(135deg,#4F46E5 0%,#0EA5E9 100%);padding:24px 28px;color:#FFFFFF;">
      <div style="font-size:11px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;opacity:0.9;">Mentara Learning · New Feedback</div>
      <h1 style="margin:6px 0 0;font-size:22px;font-weight:800;line-height:1.25;">New ${rating}-Star Feedback Received</h1>
    </div>

    <div style="padding:24px 28px;">
      <div style="display:inline-block;padding:8px 16px;border-radius:999px;background:#FFFBEB;border:1px solid #FDE68A;margin-bottom:18px;">
        <span style="font-size:18px;letter-spacing:2px;color:#F59E0B;">${filledStars}<span style="color:#CBD5E1;">${emptyStars}</span></span>
        <strong style="margin-left:8px;font-size:14px;color:${ratingColor};">${rating} / 5</strong>
      </div>

      <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-left:4px solid #4F46E5;border-radius:12px;padding:16px 18px;margin-bottom:20px;">
        <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#64748B;margin-bottom:6px;">Feedback Message</div>
        <div style="font-size:15px;line-height:1.65;color:#0F172A;white-space:pre-wrap;">${escapeHtml(entry.message)}</div>
      </div>

      <table style="width:100%;border-collapse:collapse;font-size:13.5px;">
        <tr>
          <td style="padding:8px 0;color:#64748B;font-weight:600;width:130px;border-bottom:1px solid #F1F5F9;">Submitted By</td>
          <td style="padding:8px 0;color:#0F172A;font-weight:700;border-bottom:1px solid #F1F5F9;">${escapeHtml(entry.user_name)}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#64748B;font-weight:600;border-bottom:1px solid #F1F5F9;">Email</td>
          <td style="padding:8px 0;color:#0F172A;font-weight:600;border-bottom:1px solid #F1F5F9;">${escapeHtml(entry.user_email || 'Not provided')}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#64748B;font-weight:600;border-bottom:1px solid #F1F5F9;">Role</td>
          <td style="padding:8px 0;color:#0F172A;font-weight:600;border-bottom:1px solid #F1F5F9;">${escapeHtml(roleLabel)}</td>
        </tr>
        ${entry.user_stage ? `
        <tr>
          <td style="padding:8px 0;color:#64748B;font-weight:600;border-bottom:1px solid #F1F5F9;">Stage / Class</td>
          <td style="padding:8px 0;color:#0F172A;font-weight:600;border-bottom:1px solid #F1F5F9;">${escapeHtml(entry.user_stage)}</td>
        </tr>` : ''}
        ${entry.user_phone ? `
        <tr>
          <td style="padding:8px 0;color:#64748B;font-weight:600;border-bottom:1px solid #F1F5F9;">Phone</td>
          <td style="padding:8px 0;color:#0F172A;font-weight:600;border-bottom:1px solid #F1F5F9;">${escapeHtml(entry.user_phone)}</td>
        </tr>` : ''}
        <tr>
          <td style="padding:8px 0;color:#64748B;font-weight:600;border-bottom:1px solid #F1F5F9;">Source</td>
          <td style="padding:8px 0;color:#4F46E5;font-weight:700;border-bottom:1px solid #F1F5F9;">${escapeHtml(sourceLabel)}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#64748B;font-weight:600;">Submitted At</td>
          <td style="padding:8px 0;color:#475569;font-weight:600;">${escapeHtml(submittedAt)} IST</td>
        </tr>
      </table>
    </div>

    <div style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:14px 28px;font-size:12px;color:#64748B;text-align:center;">
      View and manage all user feedback in your Mentara Learning Admin Panel.
    </div>
  </div>
</body>
</html>`;
}

// POST /api/feedback (Public or Authenticated)
exports.submitFeedback = async (req, res) => {
  try {
    await initFeedbackTable();

    const authUser = await resolveOptionalUser(req);
    const {
      name,
      email,
      rating,
      message,
      source = 'landing',
    } = req.body || {};

    const parsedRating = parseInt(rating, 10);
    if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Please select a star rating between 1 and 5.',
      });
    }

    const cleanMessage = String(message || '').trim();
    if (!cleanMessage || cleanMessage.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a short feedback message.',
      });
    }
    if (cleanMessage.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Feedback message must be under 2000 characters.',
      });
    }

    const userName = String(authUser?.full_name || name || '').trim() || 'Guest Visitor';
    const userEmail = String(authUser?.email || email || '').trim().toLowerCase() || null;
    const userRole = authUser?.role || 'visitor';
    const userStage = authUser?.class_name
      ? (authUser.curriculum_name ? `${authUser.curriculum_name} · ${authUser.class_name}` : authUser.class_name)
      : null;
    const userPhone = authUser?.phone || null;
    const cleanSource = source === 'dashboard' ? 'dashboard' : 'landing';

    const { rows } = await db.query(
      `INSERT INTO user_feedback
         (user_id, user_name, user_email, user_role, user_stage, user_phone, rating, message, source)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        authUser?.id || null,
        userName.slice(0, 160),
        userEmail ? userEmail.slice(0, 255) : null,
        userRole,
        userStage ? userStage.slice(0, 120) : null,
        userPhone ? String(userPhone).slice(0, 40) : null,
        parsedRating,
        cleanMessage,
        cleanSource,
      ]
    );

    const saved = rows[0];

    // Send instant notification email to ensoacademia@gmail.com (non-blocking failure)
    (async () => {
      try {
        const settings = await getSettings({ includeSecret: true });
        if (!settings?.smtp_configured) {
          await db.query(
            `UPDATE user_feedback SET email_sent = FALSE, email_error = $1 WHERE id = $2`,
            ['Email delivery transport is not configured yet.', saved.id]
          );
          return;
        }

        const recipient = DEFAULT_FEEDBACK_EMAIL;
        const starsText = '★'.repeat(parsedRating) + '☆'.repeat(5 - parsedRating);
        const subject = `[Mentara Feedback] ${parsedRating}★ from ${userName} (${cleanSource === 'dashboard' ? 'Dashboard' : 'Landing Page'})`;
        const html = buildFeedbackEmailHtml(saved);
        const text = [
          `New Mentara Learning Feedback`,
          `Rating: ${starsText} (${parsedRating}/5)`,
          `From: ${userName} (${userRole})`,
          `Email: ${userEmail || 'Not provided'}`,
          userStage ? `Stage: ${userStage}` : null,
          userPhone ? `Phone: ${userPhone}` : null,
          `Source: ${cleanSource === 'dashboard' ? 'User Dashboard' : 'Landing Page Footer'}`,
          ``,
          `Message:`,
          cleanMessage,
        ].filter(Boolean).join('\n');

        await sendEmailMessage({
          settings,
          to: recipient,
          toName: 'Enso Academia Team',
          subject,
          html,
          text,
        });

        await db.query(
          `UPDATE user_feedback SET email_sent = TRUE, email_error = NULL WHERE id = $1`,
          [saved.id]
        );
      } catch (mailErr) {
        console.error('[Feedback Email Alert Error]', mailErr.message);
        await db.query(
          `UPDATE user_feedback SET email_sent = FALSE, email_error = $1 WHERE id = $2`,
          [String(mailErr.message || 'Failed to send email').slice(0, 500), saved.id]
        ).catch(() => {});
      }
    })();

    return res.status(201).json({
      success: true,
      message: 'Thank you for your feedback! Our team has received it.',
      data: saved,
    });
  } catch (err) {
    console.error('[Feedback Submit Error]', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Failed to submit feedback',
    });
  }
};

// GET /api/feedback/admin (Admin only)
exports.listFeedbackAdmin = async (req, res) => {
  try {
    await initFeedbackTable();

    const { rows } = await db.query(
      `SELECT f.*,
              COALESCE(f.user_name, u.full_name, 'Guest Visitor') AS display_name,
              COALESCE(f.user_email, u.email) AS display_email,
              COALESCE(f.user_phone, u.phone) AS display_phone,
              u.avatar_url
       FROM user_feedback f
       LEFT JOIN users u ON u.id = f.user_id
       ORDER BY f.created_at DESC`
    );

    const total = rows.length;
    const avgRating = total
      ? Number((rows.reduce((acc, r) => acc + Number(r.rating || 0), 0) / total).toFixed(2))
      : 0;
    const unreadCount = rows.filter((r) => r.status === 'new').length;
    const fiveStarCount = rows.filter((r) => Number(r.rating) === 5).length;
    const landingCount = rows.filter((r) => r.source === 'landing').length;
    const dashboardCount = rows.filter((r) => r.source === 'dashboard').length;

    return res.json({
      success: true,
      data: {
        items: rows,
        notify_email: DEFAULT_FEEDBACK_EMAIL,
        stats: {
          total,
          avg_rating: avgRating,
          unread_count: unreadCount,
          five_star_count: fiveStarCount,
          landing_count: landingCount,
          dashboard_count: dashboardCount,
        },
      },
    });
  } catch (err) {
    console.error('[Admin List Feedback Error]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/feedback/admin/:id/status (Admin only)
exports.updateFeedbackStatus = async (req, res) => {
  try {
    await initFeedbackTable();
    const { id } = req.params;
    const { status } = req.body || {};
    if (!['new', 'reviewed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }
    const { rows } = await db.query(
      `UPDATE user_feedback SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );
    if (!rows[0]) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/feedback/admin/:id (Admin only)
exports.deleteFeedback = async (req, res) => {
  try {
    await initFeedbackTable();
    const { id } = req.params;
    await db.query(`DELETE FROM user_feedback WHERE id = $1`, [id]);
    return res.json({ success: true, message: 'Feedback deleted' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/feedback/admin/bulk-delete (Admin only)
exports.bulkDeleteFeedback = async (req, res) => {
  try {
    await initFeedbackTable();
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map((n) => parseInt(n, 10)).filter(Number.isInteger) : [];
    if (ids.length === 0) {
      return res.status(400).json({ success: false, message: 'No feedback IDs provided' });
    }
    const { rowCount } = await db.query(
      `DELETE FROM user_feedback WHERE id = ANY($1::int[])`,
      [ids]
    );
    return res.json({ success: true, deleted: rowCount });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.initFeedbackTable = initFeedbackTable;
