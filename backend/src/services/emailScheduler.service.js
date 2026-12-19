// backend/src/services/emailScheduler.service.js
// Background 60s scheduler for Festival Calendar Wishes, Weekly Engagement Digests, and Batched Material Upload Alerts

const db = require('../config/db');
const emailService = require('./email.service');
const { buildMaterialCardsHtml } = require('./emailTemplate.service');

let isTicking = false;
let timerHandle = null;

function getLocalDateParts(timezone = 'Asia/Kolkata') {
  const now = new Date();
  let tz = timezone || 'Asia/Kolkata';
  try {
    // Validate timezone
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
  } catch (_) {
    tz = 'Asia/Kolkata';
  }

  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  });

  const parts = {};
  for (const p of fmt.formatToParts(now)) {
    parts[p.type] = p.value;
  }

  const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const year = parseInt(parts.year, 10);
  const month = parseInt(parts.month, 10);
  const day = parseInt(parts.day, 10);
  const hour = parseInt(parts.hour === '24' ? '0' : parts.hour, 10);
  const minute = parseInt(parts.minute, 10);
  const dayOfWeek = weekdayMap[parts.weekday] ?? now.getDay();

  // Compute ISO-like week key YYYY-Www from local Y/M/D
  const localUtc = new Date(Date.UTC(year, month - 1, day));
  const dayNum = localUtc.getUTCDay() || 7;
  localUtc.setUTCDate(localUtc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(localUtc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((localUtc - yearStart) / 86400000) + 1) / 7);
  const weekKey = `${localUtc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;

  return { year, month, day, hour, minute, dayOfWeek, weekKey, dateStr: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` };
}

async function runFestivalCheck(settings, local) {
  if (settings.festival_emails_enabled !== 'true') return;
  const sendHour = parseInt(settings.festival_send_hour || '9', 10);
  if (local.hour < sendHour) return;

  const { rows: dueFestivals } = await db.query(
    `SELECT * FROM email_festivals
     WHERE is_enabled = true
       AND EXTRACT(MONTH FROM festival_date) = $1
       AND EXTRACT(DAY FROM festival_date) = $2
       AND (last_sent_year IS NULL OR last_sent_year < $3)
     ORDER BY created_at ASC`,
    [local.month, local.day, local.year]
  );

  if (dueFestivals.length === 0) return;

  const roles = String(settings.festival_target_roles || 'student,teacher')
    .split(',')
    .map((r) => r.trim())
    .filter(Boolean);

  for (const fest of dueFestivals) {
    // Lock immediately before sending to guarantee no duplicate runs across ticks
    await db.query(
      'UPDATE email_festivals SET last_sent_year = $1, updated_at = NOW() WHERE id = $2',
      [local.year, fest.id]
    );

    console.log(`[Email Scheduler] Dispatching festival wish: ${fest.name} (${local.dateStr})`);
    try {
      await emailService.dispatchCampaign({
        name: `Festival Wish: ${fest.name} (${local.year})`,
        campaignType: 'festival',
        subject: fest.subject_template,
        bodyTemplate: fest.body_template,
        ctaLabel: fest.cta_label || 'Explore Mentara Learning',
        ctaUrl: fest.cta_url || '',
        badgeText: fest.name,
        emoji: fest.emoji || '🎉',
        accentColor: fest.accent_color || settings.brand_accent || '#7C3AED',
        audienceFilter: { roles },
        useAiPersonalize: Boolean(fest.use_ai_personalize),
      });
    } catch (err) {
      console.error(`[Email Scheduler] Festival send failed for ${fest.name}:`, err.message);
    }
  }
}

async function runWeeklyDigestCheck(settings, local) {
  if (settings.weekly_email_enabled !== 'true') return;

  const targetDay = parseInt(settings.weekly_day_of_week || '0', 10);
  const targetHour = parseInt(settings.weekly_send_hour || '10', 10);

  if (local.dayOfWeek !== targetDay || local.hour < targetHour) return;
  if (settings.weekly_last_sent_key === local.weekKey) return;

  // Persist week lock before dispatching
  await emailService.saveSettings({ weekly_last_sent_key: local.weekKey });

  const roles = String(settings.weekly_target_roles || 'student,teacher')
    .split(',')
    .map((r) => r.trim())
    .filter(Boolean);

  console.log(`[Email Scheduler] Dispatching Weekly Attention Digest (${local.weekKey})`);
  try {
    await emailService.dispatchCampaign({
      name: `Weekly Learning Digest (${local.weekKey})`,
      campaignType: 'weekly',
      subject: settings.weekly_subject,
      bodyTemplate: settings.weekly_body,
      ctaLabel: settings.weekly_cta_label || 'Start This Week’s Session',
      ctaUrl: settings.weekly_cta_url || '',
      badgeText: 'Weekly Boost',
      emoji: '🌟',
      audienceFilter: { roles },
      useAiPersonalize: settings.weekly_use_ai === 'true',
    });
  } catch (err) {
    console.error('[Email Scheduler] Weekly digest failed:', err.message);
  }
}

async function runMaterialQueueFlush(settings) {
  if (settings.material_updates_enabled !== 'true') return;

  const batchMinutes = Math.max(0, parseInt(settings.material_batch_minutes ?? '10', 10));

  const { rows: pending } = await db.query(
    `SELECT * FROM email_material_queue WHERE processed = false ORDER BY created_at ASC`
  );

  if (pending.length === 0) return;

  // Wait until oldest queued upload has aged past the batch window so bulk uploads group cleanly into 1 email
  const oldestTs = new Date(pending[0].created_at).getTime();
  const ageMinutes = (Date.now() - oldestTs) / 60000;
  if (batchMinutes > 0 && ageMinutes < batchMinutes) {
    return;
  }

  // Mark rows processed upfront to prevent duplicate sends
  const ids = pending.map((r) => r.id);
  await db.query('UPDATE email_material_queue SET processed = true WHERE id = ANY($1)', [ids]);

  // Group uploads by stage/class + destination
  const groups = new Map();
  for (const row of pending) {
    const key = `${row.class_id || 'general'}::${row.destination || 'student'}`;
    if (!groups.has(key)) {
      groups.set(key, {
        class_id: row.class_id,
        class_name: row.class_name || 'Your Stage',
        curriculum_name: row.curriculum_name || 'Mentara Learning',
        destination: row.destination || 'student',
        items: [],
      });
    }
    groups.get(key).items.push(row);
  }

  for (const group of groups.values()) {
    try {
      let audienceFilter = {};
      if (group.destination === 'teacher') {
        audienceFilter = { roles: ['teacher'] };
      } else if (group.destination === 'shared') {
        audienceFilter = group.class_id
          ? { roles: ['student', 'teacher'], class_id: group.class_id }
          : { roles: ['student', 'teacher'] };
      } else {
        audienceFilter = group.class_id
          ? { roles: ['student'], class_id: group.class_id }
          : { roles: ['student'] };
      }

      const recipients = await emailService.queryAudience(audienceFilter);
      if (recipients.length === 0) continue;

      const cardsHtml = buildMaterialCardsHtml(group.items, settings.brand_accent || '#7C3AED');

      console.log(
        `[Email Scheduler] Sending material update (${group.items.length} item(s)) for ${group.class_name} to ${recipients.length} user(s)`
      );

      await emailService.dispatchCampaign({
        name: `New Materials: ${group.class_name} (${group.items.length} item${group.items.length === 1 ? '' : 's'})`,
        campaignType: 'material_update',
        subject: settings.material_subject || `New Study Materials Added for {{stage}}! 📚`,
        bodyTemplate:
          settings.material_body ||
          `Hi {{first_name}},\n\nFresh learning resources have just been uploaded for {{stage}} ({{curriculum}}). Check out the newest additions below!`,
        ctaLabel: settings.material_cta_label || 'View New Materials',
        ctaUrl: settings.material_cta_url || '',
        badgeText: `${group.items.length} New Resource${group.items.length === 1 ? '' : 's'}`,
        emoji: '📚',
        audienceFilter,
        recipientsOverride: recipients,
        useAiPersonalize: settings.material_use_ai === 'true',
        extraHtmlBlock: cardsHtml,
      });
    } catch (err) {
      console.error(`[Email Scheduler] Material digest failed for ${group.class_name}:`, err.message);
    }
  }
}

async function tick() {
  if (isTicking) return;
  isTicking = true;

  try {
    const settings = await emailService.getSettings({ includeSecret: true });
    if (!settings.smtp_configured) return;

    const local = getLocalDateParts(settings.timezone || 'Asia/Kolkata');

    await runFestivalCheck(settings, local);
    await runWeeklyDigestCheck(settings, local);
    await runMaterialQueueFlush(settings);
  } catch (err) {
    console.error('[Email Scheduler] Tick error:', err.message);
  } finally {
    isTicking = false;
  }
}

function startEmailScheduler() {
  if (timerHandle) return;
  console.log('[Email Scheduler] Started (60s interval — festivals, weekly digests & material alerts)');
  // Run first check shortly after startup (15s delay so DB pool & migrations settle)
  setTimeout(() => tick(), 15000);
  timerHandle = setInterval(() => tick(), 60 * 1000);
}

function stopEmailScheduler() {
  if (timerHandle) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
}

module.exports = {
  startEmailScheduler,
  stopEmailScheduler,
  tick,
  getLocalDateParts,
};
