// backend/src/controllers/admin/emailMarketing.controller.js
// Admin REST API controller for Mentara Learning Email Marketing & Automation Studio

const db = require('../../config/db');
const emailService = require('../../services/email.service');
const { STARTER_TEMPLATES, renderBrandedEmail, buildMaterialCardsHtml } = require('../../services/emailTemplate.service');
const { generateCampaignDraft } = require('../../services/aiEmail.service');

function getApiBaseUrl(req) {
  if (process.env.BACKEND_URL) return process.env.BACKEND_URL.replace(/\/$/, '');
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.get('host');
  return host ? `${proto}://${host}` : '';
}

// ─── STATS & OVERVIEW ─────────────────────────────────────────────────────────

exports.getStats = async (req, res) => {
  try {
    const [sentRes, campRes, unsubRes, queueRes, nextFestRes, settings] = await Promise.all([
      db.query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'sent')::int AS total_sent,
           COUNT(*) FILTER (WHERE status = 'failed')::int AS total_failed,
           COUNT(*) FILTER (WHERE status = 'sent' AND sent_at >= NOW() - INTERVAL '7 days')::int AS sent_7d
         FROM email_logs`
      ),
      db.query(`SELECT COUNT(*)::int AS total_campaigns FROM email_campaigns`),
      db.query(`SELECT COUNT(*)::int AS total_unsubscribes FROM email_unsubscribes`),
      db.query(`SELECT COUNT(*)::int AS queued_materials FROM email_material_queue WHERE processed = false`),
      db.query(
        `SELECT id, name, festival_date, emoji, accent_color
         FROM email_festivals
         WHERE is_enabled = true
         ORDER BY
           CASE
             WHEN (EXTRACT(MONTH FROM festival_date) * 100 + EXTRACT(DAY FROM festival_date))
                  >= (EXTRACT(MONTH FROM CURRENT_DATE) * 100 + EXTRACT(DAY FROM CURRENT_DATE))
             THEN 0 ELSE 1
           END,
           EXTRACT(MONTH FROM festival_date),
           EXTRACT(DAY FROM festival_date)
         LIMIT 1`
      ),
      emailService.getSettings({ includeSecret: false }),
    ]);

    const activeAutomations = [
      settings.welcome_on_register_enabled === 'true',
      settings.welcome_on_login_enabled === 'true',
      settings.weekly_email_enabled === 'true',
      settings.festival_emails_enabled === 'true',
      settings.material_updates_enabled === 'true',
    ].filter(Boolean).length;

    const totalSent = sentRes.rows[0]?.total_sent ?? 0;
    const totalFailed = sentRes.rows[0]?.total_failed ?? 0;
    const totalAttempts = totalSent + totalFailed;
    const deliveryRate = totalAttempts > 0 ? Math.round((totalSent / totalAttempts) * 100) : 100;

    res.json({
      success: true,
      data: {
        total_sent: totalSent,
        total_failed: totalFailed,
        sent_7d: sentRes.rows[0]?.sent_7d ?? 0,
        delivery_rate: deliveryRate,
        total_campaigns: campRes.rows[0]?.total_campaigns ?? 0,
        total_unsubscribes: unsubRes.rows[0]?.total_unsubscribes ?? 0,
        queued_materials: queueRes.rows[0]?.queued_materials ?? 0,
        active_automations: activeAutomations,
        smtp_configured: settings.smtp_configured,
        next_festival: nextFestRes.rows[0] || null,
        starter_templates: STARTER_TEMPLATES,
      },
    });
  } catch (err) {
    console.error('email getStats error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── SETTINGS & SMTP ──────────────────────────────────────────────────────────

exports.getSettings = async (req, res) => {
  try {
    const settings = await emailService.getSettings({ includeSecret: false });
    res.json({ success: true, data: settings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const payload = { ...(req.body || {}) };
    // Auto-record public API base URL for unsubscribe links if not explicitly provided
    if (!payload.api_base_url) {
      const derived = getApiBaseUrl(req);
      if (derived) payload.api_base_url = derived;
    }
    const updated = await emailService.saveSettings(payload);
    res.json({ success: true, data: updated, message: 'Email settings saved' });
  } catch (err) {
    console.error('email updateSettings error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.verifySmtp = async (req, res) => {
  try {
    const result = await emailService.verifySmtpConnection(req.body || null);
    res.json({
      success: true,
      data: result,
      message: `SMTP connection verified (${result.host} as ${result.user})`,
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: `SMTP verification failed: ${err.message}`,
    });
  }
};

exports.sendTest = async (req, res) => {
  try {
    const {
      to_email,
      subject,
      body,
      cta_label,
      cta_url,
      badge_text,
      emoji,
      accent_color,
      preview_user_id,
      use_ai_personalize,
      include_sample_materials,
    } = req.body || {};

    if (!to_email || !String(to_email).includes('@')) {
      return res.status(400).json({ success: false, message: 'A valid recipient test email is required' });
    }

    const extraHtmlBlock = include_sample_materials
      ? buildMaterialCardsHtml(
          [
            { title: 'Fractions & Decimals Interactive Adventure', content_type: 'animation', subject_name: 'Mathematics', topic_name: 'Numbers' },
            { title: 'Forces & Motion Revision Notes', content_type: 'note', subject_name: 'Science', topic_name: 'Physics' },
          ],
          accent_color || '#7C3AED'
        )
      : '';

    const result = await emailService.sendTestEmail({
      toEmail: String(to_email).trim(),
      subject,
      body,
      ctaLabel: cta_label,
      ctaUrl: cta_url,
      badgeText: badge_text,
      emoji,
      accentColor: accent_color,
      previewUserId: preview_user_id,
      useAiPersonalize: Boolean(use_ai_personalize),
      extraHtmlBlock,
      apiBaseUrl: getApiBaseUrl(req),
    });

    res.json({ success: true, data: result, message: `Test email sent to ${result.to}` });
  } catch (err) {
    console.error('email sendTest error:', err);
    res.status(400).json({ success: false, message: err.message });
  }
};

// ─── AUDIENCE & LIVE PREVIEW ──────────────────────────────────────────────────

exports.previewAudience = async (req, res) => {
  try {
    const filter = req.body || {};
    const users = await emailService.queryAudience(filter);
    res.json({
      success: true,
      data: {
        count: users.length,
        sample: users.slice(0, 50),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.renderPreview = async (req, res) => {
  try {
    const {
      subject,
      body,
      cta_label,
      cta_url,
      badge_text,
      emoji,
      accent_color,
      preview_user_id,
      include_sample_materials,
    } = req.body || {};

    const settings = await emailService.getSettings({ includeSecret: false });
    let user = null;
    if (preview_user_id) {
      user = await emailService.getEnrichedUserById(preview_user_id);
    }
    if (!user) {
      user = {
        full_name: 'Aarav Sharma',
        email: 'aarav@example.com',
        role: 'student',
        class_name: 'Stage 5',
        curriculum_name: 'Cambridge Primary',
        is_premium: false,
        current_streak: 5,
      };
    }

    const extraHtmlBlock = include_sample_materials
      ? buildMaterialCardsHtml(
          [
            { title: 'Fractions & Decimals Interactive Adventure', content_type: 'animation', subject_name: 'Mathematics', topic_name: 'Numbers' },
            { title: 'Forces & Motion Revision Notes', content_type: 'note', subject_name: 'Science', topic_name: 'Physics' },
          ],
          accent_color || settings.brand_accent || '#7C3AED'
        )
      : '';

    const unsubUrl = emailService.buildUnsubscribeUrl(user.email, settings, getApiBaseUrl(req)) || '#unsubscribe-preview';
    const rendered = renderBrandedEmail({
      subject,
      body,
      ctaLabel: cta_label,
      ctaUrl: cta_url,
      badgeText: badge_text,
      emoji,
      accentColor: accent_color,
      user,
      settings,
      extraHtmlBlock,
      unsubscribeUrl: unsubUrl,
    });

    res.json({ success: true, data: rendered });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── AI COPYWRITER ────────────────────────────────────────────────────────────

exports.generateAiDraft = async (req, res) => {
  try {
    const { prompt, tone, campaign_type, audience_summary } = req.body || {};
    if (!prompt || !String(prompt).trim()) {
      return res.status(400).json({ success: false, message: 'Please enter a campaign goal or prompt for AI' });
    }

    const draft = await generateCampaignDraft({
      prompt: String(prompt).trim(),
      tone: tone || 'Engaging & Warm',
      campaignType: campaign_type || 'marketing',
      audienceSummary: audience_summary || 'Platform Students & Teachers',
    });

    res.json({ success: true, data: draft });
  } catch (err) {
    console.error('email generateAiDraft error:', err);
    res.status(500).json({ success: false, message: `AI draft failed: ${err.message}` });
  }
};

// ─── CAMPAIGNS & LOGS ─────────────────────────────────────────────────────────

exports.getCampaigns = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT c.*, u.full_name AS creator_name
       FROM email_campaigns c
       LEFT JOIN users u ON u.id = c.created_by
       ORDER BY c.created_at DESC
       LIMIT 100`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getCampaignLogs = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT id, campaign_id, user_id, recipient_email, recipient_name, subject, status, error_message, sent_at, created_at
       FROM email_logs
       WHERE campaign_id = $1
       ORDER BY created_at DESC`,
      [req.params.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.sendCampaign = async (req, res) => {
  try {
    const {
      name,
      subject,
      body,
      cta_label,
      cta_url,
      badge_text,
      emoji,
      accent_color,
      audience_filter,
      use_ai_personalize,
    } = req.body || {};

    if (!subject || !String(subject).trim() || !body || !String(body).trim()) {
      return res.status(400).json({ success: false, message: 'Subject and email body are required' });
    }

    const recipients = await emailService.queryAudience(audience_filter || {});
    if (recipients.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No matching subscribed recipients found for this audience filter',
      });
    }

    const campaign = await emailService.dispatchCampaign({
      name: name || subject,
      campaignType: 'manual',
      subject: String(subject).trim(),
      bodyTemplate: String(body).trim(),
      ctaLabel: cta_label || 'Explore Mentara Learning',
      ctaUrl: cta_url || '',
      badgeText: badge_text || '',
      emoji: emoji || '',
      accentColor: accent_color || '',
      audienceFilter: audience_filter || {},
      recipientsOverride: recipients,
      useAiPersonalize: Boolean(use_ai_personalize),
      createdBy: req.user?.id || null,
      apiBaseUrl: getApiBaseUrl(req),
    });

    res.json({
      success: true,
      data: campaign,
      message: `Campaign finished: ${campaign.sent_count} sent, ${campaign.failed_count} failed`,
    });
  } catch (err) {
    console.error('email sendCampaign error:', err);
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.retryCampaign = async (req, res) => {
  try {
    const result = await emailService.retryFailedCampaign(req.params.id);
    res.json({
      success: true,
      data: result,
      message: `Retried ${result.retried}: ${result.recovered} delivered, ${result.stillFailed} failed`,
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ─── FESTIVAL CALENDAR CRUD ───────────────────────────────────────────────────

exports.getFestivals = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT * FROM email_festivals
       ORDER BY EXTRACT(MONTH FROM festival_date), EXTRACT(DAY FROM festival_date), name`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createFestival = async (req, res) => {
  try {
    const {
      name,
      festival_date,
      emoji = '🎉',
      accent_color = '#7C3AED',
      subject_template,
      body_template,
      cta_label = 'Explore Mentara Learning',
      cta_url = '',
      use_ai_personalize = false,
      is_enabled = true,
    } = req.body || {};

    if (!name || !festival_date || !subject_template || !body_template) {
      return res.status(400).json({
        success: false,
        message: 'name, festival_date, subject_template, and body_template are required',
      });
    }

    const { rows } = await db.query(
      `INSERT INTO email_festivals
        (name, festival_date, emoji, accent_color, subject_template, body_template, cta_label, cta_url, use_ai_personalize, is_enabled)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        name.trim(),
        festival_date,
        emoji || '🎉',
        accent_color || '#7C3AED',
        subject_template.trim(),
        body_template.trim(),
        cta_label || 'Explore Mentara Learning',
        cta_url || '',
        Boolean(use_ai_personalize),
        Boolean(is_enabled),
      ]
    );
    res.status(201).json({ success: true, data: rows[0], message: 'Festival added to calendar' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateFestival = async (req, res) => {
  try {
    const {
      name,
      festival_date,
      emoji,
      accent_color,
      subject_template,
      body_template,
      cta_label,
      cta_url,
      use_ai_personalize,
      is_enabled,
    } = req.body || {};

    const { rows } = await db.query(
      `UPDATE email_festivals
       SET name = COALESCE($1, name),
           festival_date = COALESCE($2, festival_date),
           emoji = COALESCE($3, emoji),
           accent_color = COALESCE($4, accent_color),
           subject_template = COALESCE($5, subject_template),
           body_template = COALESCE($6, body_template),
           cta_label = COALESCE($7, cta_label),
           cta_url = COALESCE($8, cta_url),
           use_ai_personalize = COALESCE($9, use_ai_personalize),
           is_enabled = COALESCE($10, is_enabled),
           updated_at = NOW()
       WHERE id = $11
       RETURNING *`,
      [
        name,
        festival_date,
        emoji,
        accent_color,
        subject_template,
        body_template,
        cta_label,
        cta_url,
        use_ai_personalize,
        is_enabled,
        req.params.id,
      ]
    );

    if (!rows[0]) return res.status(404).json({ success: false, message: 'Festival not found' });
    res.json({ success: true, data: rows[0], message: 'Festival updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteFestival = async (req, res) => {
  try {
    const { rowCount } = await db.query('DELETE FROM email_festivals WHERE id = $1', [req.params.id]);
    if (!rowCount) return res.status(404).json({ success: false, message: 'Festival not found' });
    res.json({ success: true, message: 'Festival deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.sendFestivalNow = async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM email_festivals WHERE id = $1', [req.params.id]);
    const fest = rows[0];
    if (!fest) return res.status(404).json({ success: false, message: 'Festival not found' });

    const settings = await emailService.getSettings({ includeSecret: false });
    const roles = String(settings.festival_target_roles || 'student,teacher')
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean);

    const campaign = await emailService.dispatchCampaign({
      name: `Festival Wish: ${fest.name}`,
      campaignType: 'festival',
      subject: fest.subject_template,
      bodyTemplate: fest.body_template,
      ctaLabel: fest.cta_label || 'Explore Mentara Learning',
      ctaUrl: fest.cta_url || '',
      badgeText: fest.name,
      emoji: fest.emoji || '🎉',
      accentColor: fest.accent_color || '#7C3AED',
      audienceFilter: { roles },
      useAiPersonalize: Boolean(fest.use_ai_personalize),
      createdBy: req.user?.id || null,
      apiBaseUrl: getApiBaseUrl(req),
    });

    await db.query(
      'UPDATE email_festivals SET last_sent_year = EXTRACT(YEAR FROM NOW())::int, updated_at = NOW() WHERE id = $1',
      [fest.id]
    );

    res.json({
      success: true,
      data: campaign,
      message: `Festival wish sent: ${campaign.sent_count} delivered, ${campaign.failed_count} failed`,
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ─── UNSUBSCRIBES MANAGEMENT ──────────────────────────────────────────────────

exports.getUnsubscribes = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT eu.email, eu.reason, eu.unsubscribed_at, u.full_name, u.role
       FROM email_unsubscribes eu
       LEFT JOIN users u ON LOWER(u.email) = LOWER(eu.email)
       ORDER BY eu.unsubscribed_at DESC`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.removeUnsubscribe = async (req, res) => {
  try {
    const email = decodeURIComponent(req.params.email || '').trim().toLowerCase();
    await db.query('DELETE FROM email_unsubscribes WHERE LOWER(email) = LOWER($1)', [email]);
    res.json({ success: true, message: `${email} re-subscribed to marketing emails` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
