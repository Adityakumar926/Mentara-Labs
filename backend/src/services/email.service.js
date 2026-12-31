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
  if (process.env.EMAIL_DELIVERY_MODE) merged.delivery_mode = process.env.EMAIL_DELIVERY_MODE;
  if (process.env.BREVO_API_KEY) merged.brevo_api_key = process.env.BREVO_API_KEY;
  if (process.env.RESEND_API_KEY) merged.resend_api_key = process.env.RESEND_API_KEY;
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
          'brevo_api_key',
          'resend_api_key',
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
        if (!['smtp_user', 'smtp_pass', 'brevo_api_key', 'resend_api_key'].includes(r.key)) {
          merged[r.key] = r.value;
        }
      }
    }
  } catch (err) {
    console.warn('[Email Service] Could not load email_settings from DB:', err.message);
  }

  const mode = merged.delivery_mode || 'smtp';
  const senderEmail = String(merged.from_email || merged.smtp_user || '').trim();
  let isConfigured = false;
  if (mode === 'brevo_api') {
    isConfigured = Boolean(merged.brevo_api_key && senderEmail);
  } else if (mode === 'resend_api') {
    isConfigured = Boolean(merged.resend_api_key && senderEmail);
  } else {
    isConfigured = Boolean(merged.smtp_host && merged.smtp_user && merged.smtp_pass);
  }

  const meta = {
    smtp_pass_configured: Boolean(merged.smtp_pass),
    brevo_api_key_configured: Boolean(merged.brevo_api_key),
    resend_api_key_configured: Boolean(merged.resend_api_key),
    smtp_configured: isConfigured,
  };

  if (!includeSecret) {
    return {
      ...merged,
      smtp_pass: '',
      brevo_api_key: '',
      resend_api_key: '',
      ...meta,
    };
  }

  return {
    ...merged,
    ...meta,
  };
}

async function saveSettings(updates = {}) {
  if (!updates || typeof updates !== 'object') return getSettings();

  const ignoredKeys = new Set([
    'smtp_pass_configured',
    'brevo_api_key_configured',
    'resend_api_key_configured',
    'smtp_configured',
  ]);
  const secretKeys = new Set(['smtp_pass', 'brevo_api_key', 'resend_api_key']);

  const entries = Object.entries(updates).filter(
    ([key, val]) => val !== undefined && !ignoredKeys.has(key)
  );

  for (const [key, rawVal] of entries) {
    // Do not wipe stored secrets if the frontend sends an empty string
    if (secretKeys.has(key) && String(rawVal || '').trim() === '') {
      continue;
    }
    // Never overwrite a live production api_base_url with localhost
    if (key === 'api_base_url' && String(rawVal || '').includes('localhost')) {
      const { rows } = await db.query("SELECT value FROM email_settings WHERE key = 'api_base_url'");
      if (rows[0]?.value && !rows[0].value.includes('localhost')) {
        continue;
      }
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

// ─── TRANSPORTS (BREVO HTTP API · RESEND HTTP API · NODEMAILER SMTP) ──────────

function createTransporter(settings) {
  const host = String(settings.smtp_host || '').trim();
  const port = parseInt(settings.smtp_port || '465', 10) || 465;
  const secure = String(settings.smtp_secure ?? (port === 465 ? 'true' : 'false')) === 'true';
  const user = String(settings.smtp_user || '').trim();
  const pass = String(settings.smtp_pass || '');

  if (!host || !user || !pass) {
    throw new Error('SMTP is not configured yet. Please set SMTP Host, Email Username, and App Password in Settings.');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    family: 4,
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

async function sendViaBrevoApi({ settings, to, toName, subject, html, text }) {
  const apiKey = String(settings.brevo_api_key || '').trim();
  const senderEmail = String(settings.from_email || settings.smtp_user || '').trim();
  const senderName = String(settings.from_name || settings.brand_name || 'Mentara Learning').trim();

  if (!apiKey) throw new Error('Brevo API Key is not configured yet.');
  if (!senderEmail) throw new Error('Verified From Email Address is required for Brevo HTTP API.');

  const payload = {
    sender: { name: senderName, email: senderEmail },
    to: [{ email: to, ...(toName ? { name: toName } : {}) }],
    subject,
    htmlContent: html,
    ...(text ? { textContent: text } : {}),
    ...(settings.reply_to && String(settings.reply_to).trim()
      ? { replyTo: { email: String(settings.reply_to).trim(), name: senderName } }
      : {}),
  };

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.code || `Brevo API error (${res.status})`);
  }

  return { messageId: data.messageId || `brevo-${Date.now()}` };
}

async function sendViaResendApi({ settings, to, subject, html, text }) {
  const apiKey = String(settings.resend_api_key || '').trim();
  const fromHeader = getFromHeader(settings);

  if (!apiKey) throw new Error('Resend API Key is not configured yet.');
  if (!fromHeader || !fromHeader.includes('@')) {
    throw new Error('Verified From Email Address is required for Resend HTTP API.');
  }

  const payload = {
    from: fromHeader,
    to: [to],
    subject,
    html,
    ...(text ? { text } : {}),
    ...(settings.reply_to && String(settings.reply_to).trim()
      ? { reply_to: String(settings.reply_to).trim() }
      : {}),
  };

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.name || `Resend API error (${res.status})`);
  }

  return { messageId: data.id || `resend-${Date.now()}` };
}

async function sendEmailMessage({ settings, to, toName = '', subject, html, text = '', transporter = null }) {
  const mode = settings.delivery_mode || 'smtp';

  if (mode === 'brevo_api') {
    return sendViaBrevoApi({ settings, to, toName, subject, html, text });
  }
  if (mode === 'resend_api') {
    return sendViaResendApi({ settings, to, subject, html, text });
  }

  const activeTransporter = transporter || createTransporter(settings);
  const info = await activeTransporter.sendMail({
    from: getFromHeader(settings),
    to,
    replyTo: settings.reply_to || undefined,
    subject,
    html,
    text,
  });
  return { messageId: info.messageId };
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
        brevo_api_key:
          overrideSettings.brevo_api_key && String(overrideSettings.brevo_api_key).trim()
            ? overrideSettings.brevo_api_key
            : current.brevo_api_key,
        resend_api_key:
          overrideSettings.resend_api_key && String(overrideSettings.resend_api_key).trim()
            ? overrideSettings.resend_api_key
            : current.resend_api_key,
      }
    : current;

  const mode = merged.delivery_mode || 'smtp';

  if (mode === 'brevo_api') {
    const apiKey = String(merged.brevo_api_key || '').trim();
    const senderEmail = String(merged.from_email || merged.smtp_user || '').trim();
    if (!apiKey) throw new Error('Please enter your Brevo API Key (xkeysib-...)');
    if (!senderEmail || !senderEmail.includes('@')) {
      throw new Error('Please enter your verified From Email Address');
    }

    // Try /v3/account first; restricted Transactional-only keys may return 403 there, so fallback to transactional events endpoint
    const accRes = await fetch('https://api.brevo.com/v3/account', {
      headers: { accept: 'application/json', 'api-key': apiKey },
    });
    if (accRes.ok) {
      const acc = await accRes.json().catch(() => ({}));
      return {
        ok: true,
        mode: 'brevo_api',
        label: `Brevo HTTP API connected (${acc.email || senderEmail})`,
      };
    }
    if (accRes.status === 401) {
      throw new Error('Invalid Brevo API key. Please check your xkeysib-... key.');
    }

    // Fallback check for restricted keys with Transactional email = All
    const txRes = await fetch('https://api.brevo.com/v3/smtp/statistics/events?limit=1', {
      headers: { accept: 'application/json', 'api-key': apiKey },
    });
    if (txRes.ok) {
      return {
        ok: true,
        mode: 'brevo_api',
        label: `Brevo Transactional HTTP API verified (Sender: ${senderEmail})`,
      };
    }
    const txErr = await txRes.json().catch(() => ({}));
    throw new Error(txErr?.message || `Brevo verification failed (HTTP ${txRes.status})`);
  }

  if (mode === 'resend_api') {
    const apiKey = String(merged.resend_api_key || '').trim();
    const senderEmail = String(merged.from_email || merged.smtp_user || '').trim();
    if (!apiKey) throw new Error('Please enter your Resend API Key (re_...)');
    if (!senderEmail || !senderEmail.includes('@')) {
      throw new Error('Please enter your verified From Email Address');
    }

    const res = await fetch('https://api.resend.com/domains', {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (res.ok || res.status === 403) {
      // 403 can happen on sending-only keys (still valid auth; 401 means invalid key)
      return {
        ok: true,
        mode: 'resend_api',
        label: `Resend HTTP API connected (Sender: ${senderEmail})`,
      };
    }
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.message || `Resend verification failed (HTTP ${res.status})`);
  }

  const transporter = createTransporter(merged);
  try {
    await transporter.verify();
    return {
      ok: true,
      mode: 'smtp',
      host: merged.smtp_host,
      user: merged.smtp_user,
      label: `SMTP connection verified (${merged.smtp_host} as ${merged.smtp_user})`,
    };
  } catch (err) {
    if (String(err.message || '').toLowerCase().includes('timeout')) {
      throw new Error(
        `${err.message}. Note: Render Free Tier blocks outbound SMTP ports (465/587) — switch Delivery Method above to "Brevo HTTP API" or "Resend HTTP API" for instant HTTPS delivery.`
      );
    }
    throw err;
  }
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
  const transporter = (settings.delivery_mode || 'smtp') === 'smtp' ? createTransporter(settings) : null;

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

  const info = await sendEmailMessage({
    settings,
    transporter,
    to: toEmail,
    toName: sampleUser.full_name || '',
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
  const transporter = (settings.delivery_mode || 'smtp') === 'smtp' ? createTransporter(settings) : null;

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
      await sendEmailMessage({
        settings,
        transporter,
        to: user.email,
        toName: user.full_name || '',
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
  const transporter = (settings.delivery_mode || 'smtp') === 'smtp' ? createTransporter(settings) : null;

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
      await sendEmailMessage({
        settings,
        transporter,
        to: log.recipient_email,
        toName: log.recipient_name || '',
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
  sendEmailMessage,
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
