// backend/src/services/email.service.js
// Core SMTP mailer (Nodemailer), audience targeting, campaign dispatcher, triggers & unsubscribe tokens

const crypto = require('crypto');
const nodemailer = require('nodemailer');
const db = require('../config/db');
const { DEFAULT_SETTINGS } = require('./emailDbInit');
const {
  renderBrandedEmail,
  getUserTokens,
  interpolateTokens,
  buildMaterialCardsHtml,
} = require('./emailTemplate.service');
const { personalizeForUser } = require('./aiEmail.service');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ─── UNSUBSCRIBE HMAC TOKEN ───────────────────────────────────────────────────

function getTokenSecret() {
  return process.env.JWT_SECRET || 'mentara-email-unsubscribe-secret-key';
}

function signUnsubscribeToken(email) {
  const normalized = String(email || '').trim().toLowerCase();
  const payload = Buffer.from(normalized, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyUnsubscribeToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = crypto
    .createHmac('sha256', getTokenSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    return Buffer.from(payload, 'base64url').toString('utf8').trim().toLowerCase();
  } catch (_) {
    return null;
  }
}

function buildUnsubscribeUrl(email, settings = {}, apiBaseUrl = '') {
  const base = (
    apiBaseUrl ||
    process.env.BACKEND_URL ||
    process.env.API_PUBLIC_URL ||
    settings.api_base_url ||
    ''
  ).replace(/\/$/, '');

  if (!base) return '';
  const token = signUnsubscribeToken(email);
  return `${base}/api/email/unsubscribe?token=${encodeURIComponent(token)}`;
}

// ─── SETTINGS MANAGEMENT ──────────────────────────────────────────────────────

async function getSettings({ includeSecret = false } = {}) {
  const merged = { ...DEFAULT_SETTINGS };

  // .env fallbacks
  if (process.env.SMTP_HOST) merged.smtp_host = process.env.SMTP_HOST;
  if (process.env.SMTP_PORT) merged.smtp_port = String(process.env.SMTP_PORT);
  if (process.env.SMTP_SECURE !== undefined) merged.smtp_secure = String(process.env.SMTP_SECURE);
  if (process.env.SMTP_USER) merged.smtp_user = process.env.SMTP_USER;
  if (process.env.SMTP_PASS) merged.smtp_pass = process.env.SMTP_PASS;
  if (process.env.SMTP_FROM_NAME) merged.from_name = process.env.SMTP_FROM_NAME;
  if (process.env.SMTP_FROM_EMAIL) merged.from_email = process.env.SMTP_FROM_EMAIL;

  try {
    const { rows } = await db.query('SELECT key, value FROM email_settings');
    for (const r of rows) {
      if (r.value !== '' || !(r.key in merged)) {
        merged[r.key] = r.value;
      } else if (
        [
          'smtp_user',
          'smtp_pass',
          'from_email',
          'reply_to',
          'brand_logo_url',
          'welcome_cta_url',
          'login_cta_url',
          'weekly_cta_url',
          'material_cta_url',
          'weekly_last_sent_key',
        ].includes(r.key)
      ) {
        // Keep .env fallback only if DB value is empty for smtp_user/smtp_pass
        if (r.key !== 'smtp_user' && r.key !== 'smtp_pass') {
          merged[r.key] = r.value;
        }
      }
    }
  } catch (err) {
    console.warn('[Email Service] Could not load email_settings from DB:', err.message);
  }

  const smtpConfigured = Boolean(merged.smtp_host && merged.smtp_user && merged.smtp_pass);

  if (!includeSecret) {
    return {
      ...merged,
      smtp_pass: '',
      smtp_pass_configured: Boolean(merged.smtp_pass),
      smtp_configured: smtpConfigured,
    };
  }

  return {
    ...merged,
    smtp_pass_configured: Boolean(merged.smtp_pass),
    smtp_configured: smtpConfigured,
  };
}

async function saveSettings(updates = {}) {
  if (!updates || typeof updates !== 'object') return getSettings();

  const entries = Object.entries(updates).filter(
    ([key, val]) =>
      val !== undefined &&
      key !== 'smtp_pass_configured' &&
      key !== 'smtp_configured'
  );

  for (const [key, rawVal] of entries) {
    // Do not wipe stored smtp_pass if the frontend sends an empty string
    if (key === 'smtp_pass' && String(rawVal || '').trim() === '') {
      continue;
    }
    await db.query(
      `INSERT INTO email_settings (key, value, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [key, String(rawVal ?? '')]
    );
  }

  return getSettings();
}

// ─── SMTP TRANSPORTER ─────────────────────────────────────────────────────────

function createTransporter(settings) {
  const host = String(settings.smtp_host || '').trim();
  const port = parseInt(settings.smtp_port || '465', 10) || 465;
  const secure = String(settings.smtp_secure ?? (port === 465 ? 'true' : 'false')) === 'true';
  const user = String(settings.smtp_user || '').trim();
  const pass = String(settings.smtp_pass || '');

  if (!host || !user || !pass) {
    throw new Error('SMTP is not configured yet. Please set SMTP Host, Email Username, and App Password in SMTP Settings.');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });
}

function getFromHeader(settings) {
  const fromName = String(settings.from_name || settings.brand_name || 'Mentara Learning').trim();
  const fromEmail = String(settings.from_email || settings.smtp_user || '').trim();
  return fromName ? `"${fromName.replace(/"/g, '')}" <${fromEmail}>` : fromEmail;
}

async function verifySmtpConnection(overrideSettings = null) {
  const current = await getSettings({ includeSecret: true });
  const merged = overrideSettings
    ? {
        ...current,
        ...overrideSettings,
        smtp_pass:
          overrideSettings.smtp_pass && String(overrideSettings.smtp_pass).trim()
            ? overrideSettings.smtp_pass
            : current.smtp_pass,
      }
    : current;

  const transporter = createTransporter(merged);
  await transporter.verify();
  return { ok: true, host: merged.smtp_host, user: merged.smtp_user };
}

// ─── AUDIENCE TARGETING ───────────────────────────────────────────────────────

async function queryAudience(filter = {}, { includeUnsubscribed = false } = {}) {
  const conditions = ["u.email IS NOT NULL AND TRIM(u.email) <> ''"];
  const params = [];

  if (!includeUnsubscribed) {
    conditions.push('NOT EXISTS (SELECT 1 FROM email_unsubscribes eu WHERE LOWER(eu.email) = LOWER(u.email))');
  }

  // Roles filter (default: student + teacher; excludes admins unless explicitly selected)
  if (Array.isArray(filter.roles) && filter.roles.length > 0) {
    params.push(filter.roles);
    conditions.push(`u.role = ANY($${params.length})`);
  } else if (typeof filter.role === 'string' && filter.role && filter.role !== 'all') {
    params.push(filter.role);
    conditions.push(`u.role = $${params.length}`);
  } else if (!filter.user_ids || filter.user_ids.length === 0) {
    conditions.push(`u.role IN ('student', 'teacher')`);
  }

  // Stage / Class filter
  if (Array.isArray(filter.class_ids) && filter.class_ids.length > 0) {
    params.push(filter.class_ids);
    conditions.push(`u.class_id = ANY($${params.length})`);
  } else if (filter.class_id) {
    params.push(filter.class_id);
    conditions.push(`u.class_id = $${params.length}`);
  }

  // Curriculum filter
  if (Array.isArray(filter.curriculum_ids) && filter.curriculum_ids.length > 0) {
    params.push(filter.curriculum_ids);
    conditions.push(`u.curriculum_id = ANY($${params.length})`);
  } else if (filter.curriculum_id) {
    params.push(filter.curriculum_id);
    conditions.push(`u.curriculum_id = $${params.length}`);
  }

  // Premium / Free filter
  if (filter.is_premium === true || filter.is_premium === 'true') {
    conditions.push('u.is_premium = true');
  } else if (filter.is_premium === false || filter.is_premium === 'false') {
    conditions.push('COALESCE(u.is_premium, false) = false');
  }

  // Specific cherry-picked user IDs
  if (Array.isArray(filter.user_ids) && filter.user_ids.length > 0) {
    params.push(filter.user_ids);
    conditions.push(`u.id = ANY($${params.length})`);
  }

  const { rows } = await db.query(
    `SELECT
       u.id, u.email, u.full_name, u.role, u.is_premium, u.class_id, u.curriculum_id, u.created_at,
       cl.name AS class_name,
       c.name AS curriculum_name,
       COALESCE(st.current_streak, 0) AS current_streak
     FROM users u
     LEFT JOIN classes cl ON cl.id = u.class_id
     LEFT JOIN curriculums c ON c.id = u.curriculum_id
     LEFT JOIN streaks st ON st.student_id = u.id
     WHERE ${conditions.join(' AND ')}
     ORDER BY u.created_at DESC`,
    params
  );

  return rows;
}

async function getEnrichedUserById(userId) {
  const { rows } = await db.query(
    `SELECT
       u.id, u.email, u.full_name, u.role, u.is_premium, u.class_id, u.curriculum_id, u.created_at,
       cl.name AS class_name,
       c.name AS curriculum_name,
       COALESCE(st.current_streak, 0) AS current_streak
     FROM users u
     LEFT JOIN classes cl ON cl.id = u.class_id
     LEFT JOIN curriculums c ON c.id = u.curriculum_id
     LEFT JOIN streaks st ON st.student_id = u.id
     WHERE u.id = $1`,
    [userId]
  );
  return rows[0] || null;
}

// ─── SEND SINGLE TEST EMAIL ───────────────────────────────────────────────────

async function sendTestEmail({
  toEmail,
  subject,
  body,
  ctaLabel,
  ctaUrl,
  badgeText,
  emoji,
  accentColor,
  previewUserId,
  useAiPersonalize = false,
  extraHtmlBlock = '',
  apiBaseUrl = '',
}) {
  const settings = await getSettings({ includeSecret: true });
  const transporter = createTransporter(settings);

  let sampleUser = null;
  if (previewUserId) {
    sampleUser = await getEnrichedUserById(previewUserId);
  }
  if (!sampleUser) {
    sampleUser = {
      full_name: 'Aarav Sharma',
      email: toEmail,
      role: 'student',
      class_name: 'Stage 5',
      curriculum_name: 'Cambridge Primary',
      is_premium: false,
      current_streak: 4,
    };
  }

  let finalSubject = subject || 'Test Email from Mentara Learning';
  let finalBody = body || 'Hello {{first_name}},\n\nThis is a live test email from your Mentara Learning Email Marketing Studio! Your SMTP configuration is working smoothly.';

  if (useAiPersonalize) {
    const tokens = getUserTokens(sampleUser, settings);
    const aiRes = await personalizeForUser({
      baseSubject: interpolateTokens(finalSubject, tokens),
      baseBody: interpolateTokens(finalBody, tokens),
      user: sampleUser,
      context: 'test preview',
    });
    finalSubject = aiRes.subject;
    finalBody = aiRes.body;
  }

  const unsubUrl = buildUnsubscribeUrl(toEmail, settings, apiBaseUrl);
  const rendered = renderBrandedEmail({
    subject: finalSubject,
    body: finalBody,
    ctaLabel,
    ctaUrl,
    badgeText: badgeText || 'Test Preview',
    emoji: emoji || '✨',
    accentColor,
    user: sampleUser,
    settings,
    extraHtmlBlock,
    unsubscribeUrl: unsubUrl,
  });

  const info = await transporter.sendMail({
    from: getFromHeader(settings),
    to: toEmail,
    replyTo: settings.reply_to || undefined,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  });

  return { messageId: info.messageId, subject: rendered.subject, to: toEmail };
}

// ─── CAMPAIGN DISPATCHER ──────────────────────────────────────────────────────

async function dispatchCampaign({
  name,
  campaignType = 'manual',
  subject,
  bodyTemplate,
  ctaLabel = 'Explore Mentara Learning',
  ctaUrl = '',
  badgeText = '',
  emoji = '',
  accentColor = '',
  audienceFilter = {},
  recipientsOverride = null,
  useAiPersonalize = false,
  extraHtmlBlock = '',
  createdBy = null,
  apiBaseUrl = '',
  respectUnsubscribe = true,
}) {
  const settings = await getSettings({ includeSecret: true });
  const transporter = createTransporter(settings);

  const recipients = Array.isArray(recipientsOverride)
    ? recipientsOverride
    : await queryAudience(audienceFilter, { includeUnsubscribed: !respectUnsubscribe });

  const { rows: campRows } = await db.query(
    `INSERT INTO email_campaigns
      (name, campaign_type, subject, body_template, cta_label, cta_url, audience_filter, use_ai_personalize, status, total_recipients, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, 'sending', $9, $10)
     RETURNING *`,
    [
      name || subject || 'Mentara Campaign',
      campaignType,
      subject,
      bodyTemplate,
      ctaLabel,
      ctaUrl,
      JSON.stringify(audienceFilter || {}),
      Boolean(useAiPersonalize),
      recipients.length,
      createdBy,
    ]
  );

  const campaign = campRows[0];
  let sentCount = 0;
  let failedCount = 0;
  const delayMs = Math.max(0, Math.min(5000, parseInt(settings.send_delay_ms || '350', 10) || 350));

  for (let i = 0; i < recipients.length; i++) {
    const user = recipients[i];
    const tokens = getUserTokens(user, settings);
    let emailSubject = interpolateTokens(subject, tokens);
    let emailBody = interpolateTokens(bodyTemplate, tokens);

    if (useAiPersonalize) {
      const aiRes = await personalizeForUser({
        baseSubject: emailSubject,
        baseBody: emailBody,
        user,
        context: campaignType,
      });
      emailSubject = aiRes.subject;
      emailBody = aiRes.body;
    }

    const unsubUrl = respectUnsubscribe ? buildUnsubscribeUrl(user.email, settings, apiBaseUrl) : '';
    const rendered = renderBrandedEmail({
      subject: emailSubject,
      body: emailBody,
      ctaLabel,
      ctaUrl,
      badgeText,
      emoji,
      accentColor,
      user,
      settings,
      extraHtmlBlock,
      unsubscribeUrl: unsubUrl,
    });

    try {
      await transporter.sendMail({
        from: getFromHeader(settings),
        to: user.email,
        replyTo: settings.reply_to || undefined,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });

      sentCount++;
      await db.query(
        `INSERT INTO email_logs
          (campaign_id, user_id, recipient_email, recipient_name, subject, rendered_html, status, sent_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'sent', NOW())`,
        [campaign.id, user.id || null, user.email, user.full_name || '', rendered.subject, rendered.html]
      );
    } catch (err) {
      failedCount++;
      await db.query(
        `INSERT INTO email_logs
          (campaign_id, user_id, recipient_email, recipient_name, subject, rendered_html, status, error_message)
         VALUES ($1, $2, $3, $4, $5, $6, 'failed', $7)`,
        [campaign.id, user.id || null, user.email, user.full_name || '', rendered.subject, rendered.html, err.message]
      );
    }

    if (delayMs > 0 && i < recipients.length - 1) {
      await sleep(delayMs);
    }
  }

  const finalStatus = recipients.length > 0 && sentCount === 0 ? 'failed' : 'completed';
  const { rows: updated } = await db.query(
    `UPDATE email_campaigns
     SET status = $1, sent_count = $2, failed_count = $3, completed_at = NOW()
     WHERE id = $4
     RETURNING *`,
    [finalStatus, sentCount, failedCount, campaign.id]
  );

  return updated[0];
}

async function retryFailedCampaign(campaignId) {
  const settings = await getSettings({ includeSecret: true });
  const transporter = createTransporter(settings);

  const { rows: failedLogs } = await db.query(
    `SELECT * FROM email_logs WHERE campaign_id = $1 AND status = 'failed'`,
    [campaignId]
  );

  if (failedLogs.length === 0) {
    return { retried: 0, recovered: 0, stillFailed: 0 };
  }

  let recovered = 0;
  let stillFailed = 0;
  const delayMs = Math.max(0, Math.min(5000, parseInt(settings.send_delay_ms || '350', 10) || 350));

  for (let i = 0; i < failedLogs.length; i++) {
    const log = failedLogs[i];
    try {
      await transporter.sendMail({
        from: getFromHeader(settings),
        to: log.recipient_email,
        replyTo: settings.reply_to || undefined,
        subject: log.subject,
        html: log.rendered_html || `<p>${log.subject}</p>`,
      });
      recovered++;
      await db.query(
        `UPDATE email_logs SET status = 'sent', error_message = NULL, sent_at = NOW() WHERE id = $1`,
        [log.id]
      );
    } catch (err) {
      stillFailed++;
      await db.query(
        `UPDATE email_logs SET error_message = $1 WHERE id = $2`,
        [err.message, log.id]
      );
    }
    if (delayMs > 0 && i < failedLogs.length - 1) await sleep(delayMs);
  }

  // Recount campaign totals
  await db.query(
    `UPDATE email_campaigns c
     SET sent_count = (SELECT COUNT(*)::int FROM email_logs WHERE campaign_id = c.id AND status = 'sent'),
         failed_count = (SELECT COUNT(*)::int FROM email_logs WHERE campaign_id = c.id AND status = 'failed'),
         status = CASE
           WHEN (SELECT COUNT(*) FROM email_logs WHERE campaign_id = c.id AND status = 'sent') > 0 THEN 'completed'
           ELSE 'failed'
         END
     WHERE c.id = $1`,
    [campaignId]
  );

  return { retried: failedLogs.length, recovered, stillFailed };
}

// ─── AUTOMATED EVENT TRIGGERS ─────────────────────────────────────────────────

/**
 * Non-blocking welcome / login greeting trigger called from auth.controller.js
 * @param {object} user
 * @param {'register'|'login'} eventType
 */
async function triggerWelcomeOrLoginEmail(user, eventType = 'login') {
  if (!user || !user.email) return;
  if (user.role === 'admin') return; // Never email admins on routine admin logins

  try {
    const settings = await getSettings({ includeSecret: true });
    if (!settings.smtp_configured) return;

    // Check unsubscribe list
    const { rows: unsub } = await db.query(
      'SELECT 1 FROM email_unsubscribes WHERE LOWER(email) = LOWER($1)',
      [user.email]
    );
    if (unsub.length > 0) return;

    if (eventType === 'register') {
      if (settings.welcome_on_register_enabled !== 'true') return;
    } else {
      if (settings.welcome_on_login_enabled !== 'true') return;

      // Cooldown protection to prevent spamming repeat logins
      const cooldownHours = Math.max(0, parseFloat(settings.login_email_cooldown_hours || '24'));
      if (cooldownHours > 0) {
        const { rows: recent } = await db.query(
          `SELECT 1 FROM email_logs l
           JOIN email_campaigns c ON c.id = l.campaign_id
           WHERE LOWER(l.recipient_email) = LOWER($1)
             AND c.campaign_type IN ('welcome', 'login')
             AND l.status = 'sent'
             AND l.created_at >= NOW() - ($2 || ' hours')::interval
           LIMIT 1`,
          [user.email, String(cooldownHours)]
        );
        if (recent.length > 0) return;
      }
    }

    const enrichedUser = user.id ? (await getEnrichedUserById(user.id)) || user : user;
    const isRegister = eventType === 'register';

    await dispatchCampaign({
      name: isRegister
        ? `Welcome Email — ${enrichedUser.full_name || enrichedUser.email}`
        : `Welcome Back — ${enrichedUser.full_name || enrichedUser.email}`,
      campaignType: isRegister ? 'welcome' : 'login',
      subject: isRegister ? settings.welcome_subject : settings.login_subject,
      bodyTemplate: isRegister ? settings.welcome_body : settings.login_body,
      ctaLabel: isRegister ? settings.welcome_cta_label : settings.login_cta_label,
      ctaUrl: isRegister ? settings.welcome_cta_url : settings.login_cta_url,
      badgeText: isRegister ? 'Welcome to Mentara' : 'Welcome Back',
      emoji: isRegister ? '🚀' : '✨',
      recipientsOverride: [enrichedUser],
      useAiPersonalize: settings.welcome_use_ai === 'true',
      respectUnsubscribe: true,
    });
  } catch (err) {
    console.error(`[Email Trigger] ${eventType} email failed for ${user.email}:`, err.message);
  }
}

/**
 * Enqueues a newly uploaded material for smart batched email notifications
 */
async function enqueueMaterialNotification(contentRow) {
  if (!contentRow || !contentRow.id || !contentRow.topic_id) return;

  try {
    const settings = await getSettings({ includeSecret: true });
    if (settings.material_updates_enabled !== 'true') return;

    const { rows } = await db.query(
      `SELECT
         t.id AS topic_id, t.name AS topic_name,
         s.name AS subject_name,
         cl.id AS class_id, cl.name AS class_name,
         c.id AS curriculum_id, c.name AS curriculum_name
       FROM topics t
       LEFT JOIN subjects s ON s.id = t.subject_id
       LEFT JOIN classes cl ON cl.id = s.class_id
       LEFT JOIN curriculums c ON c.id = cl.curriculum_id
       WHERE t.id = $1`,
      [contentRow.topic_id]
    );

    const meta = rows[0] || {};
    await db.query(
      `INSERT INTO email_material_queue
        (content_id, topic_id, title, content_type, destination, class_id, class_name, curriculum_id, curriculum_name, subject_name, topic_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        contentRow.id,
        contentRow.topic_id,
        contentRow.title || 'New Learning Material',
        contentRow.content_type || 'note',
        contentRow.destination || 'student',
        meta.class_id || null,
        meta.class_name || null,
        meta.curriculum_id || null,
        meta.curriculum_name || null,
        meta.subject_name || null,
        meta.topic_name || null,
      ]
    );
  } catch (err) {
    console.error('[Email Trigger] Failed to enqueue material notification:', err.message);
  }
}

module.exports = {
  getSettings,
  saveSettings,
  createTransporter,
  verifySmtpConnection,
  queryAudience,
  getEnrichedUserById,
  sendTestEmail,
  dispatchCampaign,
  retryFailedCampaign,
  triggerWelcomeOrLoginEmail,
  enqueueMaterialNotification,
  signUnsubscribeToken,
  verifyUnsubscribeToken,
  buildUnsubscribeUrl,
  buildMaterialCardsHtml,
};
