// backend/src/routes/email.routes.js
// Public signed 1-click Unsubscribe & Re-subscribe routes for marketing email compliance

const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyUnsubscribeToken } = require('../services/email.service');

function renderHtmlPage({ title, heading, message, actionUrl, actionLabel, accent = '#7C3AED' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — Mentara Learning</title>
  <style>
    body {
      margin: 0; padding: 24px; min-height: 100vh;
      display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #080C16 0%, #131B2E 100%);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #F8FAFC;
    }
    .card {
      max-width: 460px; width: 100%; padding: 36px 32px;
      border-radius: 24px; text-align: center;
      background: rgba(15, 23, 42, 0.9);
      border: 1px solid rgba(255, 255, 255, 0.1);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
    }
    .badge {
      display: inline-block; padding: 6px 14px; border-radius: 999px;
      background: rgba(124, 58, 237, 0.18); border: 1px solid rgba(167, 139, 250, 0.35);
      color: #C4B5FD; font-size: 12px; font-weight: 700; margin-bottom: 16px;
    }
    h1 { margin: 0 0 12px; font-size: 22px; font-weight: 800; }
    p { margin: 0 0 24px; font-size: 14px; line-height: 1.65; color: #94A3B8; }
    .btn {
      display: inline-block; padding: 12px 24px; border-radius: 12px;
      background: ${accent}; color: #FFFFFF; text-decoration: none;
      font-size: 14px; font-weight: 700;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Mentara Learning</div>
    <h1>${heading}</h1>
    <p>${message}</p>
    ${actionUrl ? `<a class="btn" href="${actionUrl}">${actionLabel}</a>` : ''}
  </div>
</body>
</html>`;
}

router.get('/unsubscribe', async (req, res) => {
  try {
    const token = req.query.token;
    const email = verifyUnsubscribeToken(token);
    if (!email) {
      return res.status(400).send(
        renderHtmlPage({
          title: 'Invalid Link',
          heading: 'Invalid or Expired Link',
          message: 'This unsubscribe link is not valid. Please contact support if you need help updating your email preferences.',
        })
      );
    }

    const { rows: userRows } = await db.query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [email]
    );

    await db.query(
      `INSERT INTO email_unsubscribes (email, user_id, reason, unsubscribed_at)
       VALUES ($1, $2, '1-click email link', NOW())
       ON CONFLICT (email) DO UPDATE SET unsubscribed_at = NOW()`,
      [email, userRows[0]?.id || null]
    );

    const resubUrl = `/api/email/resubscribe?token=${encodeURIComponent(token)}`;
    res.send(
      renderHtmlPage({
        title: 'Unsubscribed',
        heading: 'You Have Been Unsubscribed',
        message: `<strong>${email}</strong> has been removed from Mentara Learning marketing, festival, and weekly update emails. Changed your mind? You can re-subscribe anytime below.`,
        actionUrl: resubUrl,
        actionLabel: 'Re-subscribe to Updates',
      })
    );
  } catch (err) {
    res.status(500).send('Unable to process unsubscribe request.');
  }
});

router.get('/resubscribe', async (req, res) => {
  try {
    const token = req.query.token;
    const email = verifyUnsubscribeToken(token);
    if (!email) {
      return res.status(400).send(
        renderHtmlPage({
          title: 'Invalid Link',
          heading: 'Invalid Link',
          message: 'This re-subscribe link is not valid.',
        })
      );
    }

    await db.query('DELETE FROM email_unsubscribes WHERE LOWER(email) = LOWER($1)', [email]);

    const portalUrl = process.env.FRONTEND_URL || 'https://www.mentp.com';
    res.send(
      renderHtmlPage({
        title: 'Re-subscribed',
        heading: 'Welcome Back! 🎉',
        message: `<strong>${email}</strong> is now re-subscribed to Mentara Learning study updates, new material alerts, and festive wishes.`,
        actionUrl: portalUrl,
        actionLabel: 'Return to Mentara Learning',
        accent: '#10B981',
      })
    );
  } catch (err) {
    res.status(500).send('Unable to process re-subscribe request.');
  }
});

module.exports = router;
