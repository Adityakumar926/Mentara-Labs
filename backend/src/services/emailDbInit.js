// backend/src/services/emailDbInit.js
// Idempotent PostgreSQL schema bootstrapper + default settings & Festival Calendar seed

const db = require('../config/db');

const DEFAULT_SETTINGS = {
  // Delivery Mode: 'brevo_api' | 'resend_api' | 'smtp'
  delivery_mode: 'smtp',
  brevo_api_key: '',
  resend_api_key: '',

  // SMTP & Sender settings (falls back to process.env if blank)
  smtp_provider: 'gmail',
  smtp_host: 'smtp.gmail.com',
  smtp_port: '465',
  smtp_secure: 'true',
  smtp_user: '',
  smtp_pass: '',
  from_name: 'Mentara Learning',
  from_email: '',
  reply_to: '',
  send_delay_ms: '350',

  // Branding
  brand_name: 'Mentara Learning',
  brand_accent: '#7C3AED',
  brand_logo_url: '',
  portal_url: process.env.FRONTEND_URL || 'https://www.mentp.com',
  footer_text: 'Mentara Learning · Empowering Cambridge Primary',
  timezone: 'Asia/Kolkata',

  // Welcome & Login Automation
  welcome_on_register_enabled: 'true',
  welcome_on_login_enabled: 'false',
  login_email_cooldown_hours: '24',
  welcome_use_ai: 'true',
  welcome_subject: 'Welcome to Mentara Learning, {{first_name}}! 🚀',
  welcome_body:
    'Hi {{first_name}},\n\nWelcome to Mentara Learning! We are thrilled to have you join our learning community as a {{role}}.\n\nYour dashboard is packed with interactive 3D simulations, curated PDF notes, printable worksheets, video lessons, and smart practice exams tailored for {{curriculum}} ({{stage}}).\n\nJump in today and start building your learning streak!',
  welcome_cta_label: 'Open My Dashboard',
  welcome_cta_url: '',

  login_subject: 'Welcome back to Mentara Learning, {{first_name}}! ✨',
  login_body:
    'Hi {{first_name}},\n\nGreat to see you back on Mentara Learning! You are currently on a {{streak}}-day streak in {{stage}}.\n\nKeep the momentum going — explore your latest lessons, interactive simulations, and practice quizzes whenever you are ready.',
  login_cta_label: 'Continue Learning',
  login_cta_url: '',

  // Weekly Engagement Automation
  weekly_email_enabled: 'false',
  weekly_day_of_week: '0', // 0 = Sunday ... 6 = Saturday
  weekly_send_hour: '10',  // 10:00 AM IST
  weekly_target_roles: 'student,teacher',
  weekly_use_ai: 'true',
  weekly_subject: 'Your Weekly Mentara Boost, {{first_name}} — Keep Shining! 🌟',
  weekly_body:
    'Hi {{first_name}},\n\nA brand-new week of discovery is here! Whether you are revising concepts in {{stage}} ({{curriculum}}) or exploring a new 3D simulation, just 15 minutes a day makes a massive difference.\n\nCurrent Streak: {{streak}} days | Plan: {{plan}}\n\nLog in this week to unlock fresh notes, test your skills, and level up your mastery!',
  weekly_cta_label: 'Start This Week’s Session',
  weekly_cta_url: '',
  weekly_last_sent_key: '',

  // Festival Calendar Automation
  festival_emails_enabled: 'true',
  festival_send_hour: '9', // 9:00 AM IST
  festival_target_roles: 'student,teacher',

  // New Material Upload Alerts
  material_updates_enabled: 'false',
  material_batch_minutes: '10',
  material_use_ai: 'false',
  material_subject: 'New Study Materials Added for {{stage}}! 📚',
  material_body:
    'Hi {{first_name}},\n\nFresh learning resources have just been uploaded for {{stage}} ({{curriculum}}). Check out the newest additions below and stay ahead in your studies!',
  material_cta_label: 'View New Materials',
  material_cta_url: '',
};

// Pre-seeded Indian & International Festival Calendar (editable/customizable in Admin Panel)
const DEFAULT_FESTIVALS = [
  {
    name: "New Year's Day",
    festival_date: '2027-01-01',
    emoji: '🎆',
    accent_color: '#7C3AED',
    subject_template: 'Happy New Year, {{first_name}}! Make This Your Best Learning Year 🎆',
    body_template:
      'Dear {{first_name}},\n\nWishing you and your family a joyful, healthy, and successful New Year! May this year bring curiosity, confidence, and remarkable achievements in {{stage}}.\n\nLet’s make this year extraordinary together on Mentara Learning!',
    cta_label: 'Start the Year Strong',
  },
  {
    name: 'Makar Sankranti / Pongal',
    festival_date: '2027-01-14',
    emoji: '🪁',
    accent_color: '#F59E0B',
    subject_template: 'Happy Makar Sankranti & Pongal, {{first_name}}! 🪁',
    body_template:
      'Dear {{first_name}},\n\nMay your dreams soar high like kites in the sky! Wishing you warmth, harvest blessings, and bright new beginnings on this joyous Makar Sankranti & Pongal.\n\nKeep reaching higher every day!',
    cta_label: 'Explore Mentara Learning',
  },
  {
    name: 'Republic Day',
    festival_date: '2027-01-26',
    emoji: '🇮🇳',
    accent_color: '#EA580C',
    subject_template: 'Happy Republic Day, {{first_name}}! 🇮🇳',
    body_template:
      'Dear {{first_name}},\n\nWishing you a very Happy Republic Day! Education and curiosity build the brightest future. Let’s celebrate the spirit of knowledge, unity, and excellence together.',
    cta_label: 'Visit Mentara Portal',
  },
  {
    name: 'Maha Shivaratri',
    festival_date: '2027-03-06',
    emoji: '🕉️',
    accent_color: '#6366F1',
    subject_template: 'Warm Wishes on Maha Shivaratri, {{first_name}}! 🕉️',
    body_template:
      'Dear {{first_name}},\n\nWishing you peace, focus, strength, and clarity on the auspicious occasion of Maha Shivaratri. May wisdom guide your journey ahead!',
    cta_label: 'Open Mentara Learning',
  },
  {
    name: 'Holi — Festival of Colors',
    festival_date: '2027-03-22',
    emoji: '🎨',
    accent_color: '#EC4899',
    subject_template: 'Happy Holi, {{first_name}}! Wishing You a Colorful Celebration 🎨',
    body_template:
      'Dear {{first_name}},\n\nMay your life be splashed with the brightest colors of joy, creativity, laughter, and learning success! Wishing you and your loved ones a very Happy and Safe Holi.',
    cta_label: 'Celebrate with Mentara',
  },
  {
    name: 'Eid-ul-Fitr',
    festival_date: '2027-03-10',
    emoji: '🌙',
    accent_color: '#10B981',
    subject_template: 'Eid Mubarak, {{first_name}}! 🌙✨',
    body_template:
      'Dear {{first_name}},\n\nEid Mubarak! Wishing you and your family abundant happiness, peace, prosperity, and endless blessings on this special celebration.',
    cta_label: 'Visit Mentara Learning',
  },
  {
    name: 'Good Friday & Easter',
    festival_date: '2027-03-28',
    emoji: '🐣',
    accent_color: '#06B6D4',
    subject_template: 'Warm Easter Wishes, {{first_name}}! 🐣✨',
    body_template:
      'Dear {{first_name}},\n\nWishing you hope, renewal, and joyful moments with family and friends this Easter season. May every new chapter bring fresh learning and smiles!',
    cta_label: 'Explore Mentara Learning',
  },
  {
    name: 'Independence Day',
    festival_date: '2026-08-15',
    emoji: '🇮🇳',
    accent_color: '#16A34A',
    subject_template: 'Happy Independence Day, {{first_name}}! 🇮🇳',
    body_template:
      'Dear {{first_name}},\n\nHappy Independence Day! May the spirit of freedom inspire bold ideas, fearless curiosity, and lifelong learning.',
    cta_label: 'Explore Mentara Learning',
  },
  {
    name: 'Raksha Bandhan',
    festival_date: '2026-08-28',
    emoji: '🎀',
    accent_color: '#DB2777',
    subject_template: 'Happy Raksha Bandhan, {{first_name}}! 🎀',
    body_template:
      'Dear {{first_name}},\n\nCelebrating the beautiful bond of love, care, and lifelong support! Wishing you and your family a heartwarming Raksha Bandhan.',
    cta_label: 'Visit Mentara Learning',
  },
  {
    name: 'Janmashtami',
    festival_date: '2026-09-04',
    emoji: '🦚',
    accent_color: '#2563EB',
    subject_template: 'Happy Janmashtami, {{first_name}}! 🦚✨',
    body_template:
      'Dear {{first_name}},\n\nWishing you wisdom, joy, and playful curiosity on the joyous occasion of Krishna Janmashtami!',
    cta_label: 'Visit Mentara Learning',
  },
  {
    name: "Teacher's Day",
    festival_date: '2026-09-05',
    emoji: '🍎',
    accent_color: '#7C3AED',
    subject_template: "Happy Teacher's Day, {{first_name}}! Celebrating Mentors & Learners 🍎",
    body_template:
      "Dear {{first_name}},\n\nHappy Teacher's Day! Today we celebrate every teacher who sparks curiosity and every learner who strives to grow. Thank you for being an inspiring part of the Mentara Learning family!",
    cta_label: 'Open Mentara Portal',
  },
  {
    name: 'Ganesh Chaturthi',
    festival_date: '2026-09-14',
    emoji: '🙏',
    accent_color: '#EA580C',
    subject_template: 'Happy Ganesh Chaturthi, {{first_name}}! Ganpati Bappa Morya 🙏',
    body_template:
      'Dear {{first_name}},\n\nMay Lord Ganesha bless your academic journey with wisdom, focus, and success, removing every obstacle in your path. Wishing you a joyful Ganesh Chaturthi!',
    cta_label: 'Visit Mentara Learning',
  },
  {
    name: 'Gandhi Jayanti',
    festival_date: '2026-10-02',
    emoji: '🕊️',
    accent_color: '#0D9488',
    subject_template: 'Remembering Truth & Wisdom on Gandhi Jayanti, {{first_name}} 🕊️',
    body_template:
      'Dear {{first_name}},\n\n"Live as if you were to die tomorrow. Learn as if you were to live forever." — Wishing you an inspiring Gandhi Jayanti filled with purpose and growth.',
    cta_label: 'Explore Mentara Learning',
  },
  {
    name: 'Dussehra (Vijayadashami)',
    festival_date: '2026-10-20',
    emoji: '🏹',
    accent_color: '#D97706',
    subject_template: 'Happy Dussehra, {{first_name}}! Wishing You Victory in Every Goal 🏹',
    body_template:
      'Dear {{first_name}},\n\nMay this Vijayadashami bring triumph over every challenge, clarity in your studies, and endless success in everything you pursue. Happy Dussehra!',
    cta_label: 'Continue Your Journey',
  },
  {
    name: 'Diwali — Festival of Lights',
    festival_date: '2026-11-08',
    emoji: '🪔',
    accent_color: '#F59E0B',
    subject_template: 'Happy Diwali, {{first_name}}! May Your Future Shine Bright 🪔✨',
    body_template:
      'Dear {{first_name}},\n\nWishing you and your loved ones a sparkling, joyous, and prosperous Diwali! May the light of knowledge brighten your path and illuminate every milestone ahead in {{stage}}.',
    cta_label: 'Celebrate with Mentara',
  },
  {
    name: "Children's Day",
    festival_date: '2026-11-14',
    emoji: '🎈',
    accent_color: '#06B6D4',
    subject_template: "Happy Children's Day, {{first_name}}! Keep Dreaming Big 🎈",
    body_template:
      "Dear {{first_name}},\n\nHappy Children's Day! Curiosity is your superpower — keep asking questions, exploring 3D labs, and enjoying every step of learning!",
    cta_label: 'Explore Interactive Labs',
  },
  {
    name: 'Christmas',
    festival_date: '2026-12-25',
    emoji: '🎄',
    accent_color: '#DC2626',
    subject_template: 'Merry Christmas, {{first_name}}! Warm Wishes from Mentara Learning 🎄✨',
    body_template:
      'Dear {{first_name}},\n\nMerry Christmas! Wishing you cozy holidays filled with warmth, joy, laughter, and wonderful moments with family and friends. Thank you for learning with Mentara Learning!',
    cta_label: 'Visit Mentara Portal',
  },
];

let initialized = false;

async function initEmailTables() {
  if (initialized) return;

  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS email_settings (
        key        TEXT PRIMARY KEY,
        value      TEXT NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS email_festivals (
        id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name                TEXT NOT NULL,
        festival_date       DATE NOT NULL,
        emoji               TEXT DEFAULT '🎉',
        accent_color        TEXT DEFAULT '#7C3AED',
        subject_template    TEXT NOT NULL,
        body_template       TEXT NOT NULL,
        cta_label           TEXT DEFAULT 'Explore Mentara Learning',
        cta_url             TEXT DEFAULT '',
        use_ai_personalize  BOOLEAN DEFAULT FALSE,
        is_enabled          BOOLEAN DEFAULT TRUE,
        last_sent_year      INT,
        created_at          TIMESTAMPTZ DEFAULT NOW(),
        updated_at          TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS email_campaigns (
        id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name                TEXT NOT NULL,
        campaign_type       TEXT NOT NULL DEFAULT 'manual',
        subject             TEXT NOT NULL,
        body_template       TEXT NOT NULL,
        cta_label           TEXT,
        cta_url             TEXT,
        audience_filter     JSONB DEFAULT '{}'::jsonb,
        use_ai_personalize  BOOLEAN DEFAULT FALSE,
        status              TEXT DEFAULT 'completed',
        total_recipients    INT DEFAULT 0,
        sent_count          INT DEFAULT 0,
        failed_count        INT DEFAULT 0,
        created_by          UUID REFERENCES users(id) ON DELETE SET NULL,
        created_at          TIMESTAMPTZ DEFAULT NOW(),
        completed_at        TIMESTAMPTZ
      );
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS email_logs (
        id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        campaign_id      UUID REFERENCES email_campaigns(id) ON DELETE CASCADE,
        user_id          UUID REFERENCES users(id) ON DELETE SET NULL,
        recipient_email  TEXT NOT NULL,
        recipient_name   TEXT,
        subject          TEXT NOT NULL,
        rendered_html    TEXT,
        status           TEXT NOT NULL DEFAULT 'pending',
        error_message    TEXT,
        sent_at          TIMESTAMPTZ,
        created_at       TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await db.query(`
      CREATE INDEX IF NOT EXISTS idx_email_logs_campaign_id ON email_logs(campaign_id);
      CREATE INDEX IF NOT EXISTS idx_email_logs_user_created ON email_logs(user_id, created_at DESC);
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS email_material_queue (
        id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        content_id       UUID NOT NULL,
        topic_id         UUID NOT NULL,
        title            TEXT NOT NULL,
        content_type     TEXT NOT NULL,
        destination      TEXT DEFAULT 'student',
        class_id         UUID,
        class_name       TEXT,
        curriculum_id    UUID,
        curriculum_name  TEXT,
        subject_name     TEXT,
        topic_name       TEXT,
        processed        BOOLEAN DEFAULT FALSE,
        created_at       TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS email_unsubscribes (
        email            TEXT PRIMARY KEY,
        user_id          UUID REFERENCES users(id) ON DELETE SET NULL,
        reason           TEXT,
        unsubscribed_at  TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Seed default settings idempotently (never overwrite admin customizations)
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      await db.query(
        `INSERT INTO email_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING`,
        [key, String(value)]
      );
    }

    // Remove legacy "& IBDP Learners Worldwide" wording if still saved in DB
    await db.query(
      `UPDATE email_settings
       SET value = TRIM(REGEXP_REPLACE(value, '\\s*&\\s*IBDP\\s+Learners\\s+Worldwide', '', 'gi'))
       WHERE key = 'footer_text' AND value ~* 'IBDP\\s+Learners\\s+Worldwide'`
    );

    // Seed festivals only if the calendar is currently empty
    const { rows: festCount } = await db.query('SELECT COUNT(*)::int AS cnt FROM email_festivals');
    if (festCount[0]?.cnt === 0) {
      for (const f of DEFAULT_FESTIVALS) {
        await db.query(
          `INSERT INTO email_festivals
            (name, festival_date, emoji, accent_color, subject_template, body_template, cta_label, is_enabled)
           VALUES ($1, $2, $3, $4, $5, $6, $7, true)`,
          [f.name, f.festival_date, f.emoji, f.accent_color, f.subject_template, f.body_template, f.cta_label]
        );
      }
      console.log(`[Email DB] Seeded ${DEFAULT_FESTIVALS.length} default festivals into calendar`);
    }

    initialized = true;
    console.log('[Email DB] Email marketing tables initialized');
  } catch (err) {
    console.error('[Email DB] Failed to initialize email marketing tables:', err.message);
  }
}

module.exports = {
  initEmailTables,
  DEFAULT_SETTINGS,
  DEFAULT_FESTIVALS,
};
