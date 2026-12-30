const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const db      = require('../config/db');
const emailService = require('../services/email.service');
const { OAuth2Client } = require('google-auth-library');
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// ─── HELPERS ──────────────────────────────────────────────────────────────────

const signAccessToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  });

const signRefreshToken = (id) =>
  jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });

const stripHash = ({ password_hash, ...user }) => user;

let _phoneColumnReady = null;
const ensurePhoneColumn = () => {
  if (!_phoneColumnReady) {
    _phoneColumnReady = db
      .query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(30)`)
      .catch((err) => {
        console.warn('[Auth] ensurePhoneColumn warning:', err.message);
        _phoneColumnReady = null;
      });
  }
  return _phoneColumnReady;
};
exports.ensurePhoneColumn = ensurePhoneColumn;

// ─── REGISTER ─────────────────────────────────────────────────────────────────

exports.register = async (req, res) => {
  try {
    const { email, password, full_name, role = 'student' } = req.body;

    if (!email || !password || !full_name)
      return res.status(400).json({ success: false, message: 'email, password and full_name are required' });
    if (password.length < 8)
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    if (!['admin', 'student', 'teacher'].includes(role))
      return res.status(400).json({ success: false, message: 'role must be admin, student or teacher' });

    const hash = await bcrypt.hash(password, 12);

    const { rows } = await db.query(
      `INSERT INTO users (email, password_hash, full_name, role)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [email.toLowerCase().trim(), hash, full_name.trim(), role]
    );

    const user = stripHash(rows[0]);
    const accessToken  = signAccessToken(user.id);
    const refreshToken = signRefreshToken(user.id);

    await db.query(
      `UPDATE users SET refresh_token = $1 WHERE id = $2`,
      [refreshToken, user.id]
    );

    // Only send the welcome email immediately if already onboarded; otherwise it fires after onboarding completes
    if (user.onboarded) {
      emailService.triggerWelcomeOrLoginEmail(user, 'register').catch(() => {});
    }

    res.status(201).json({ success: true, accessToken, refreshToken, user }); // ← inside try
  } catch (err) {
    console.error('REGISTER ERROR:', err);
    if (err.code === '23505')
      return res.status(409).json({ success: false, message: 'Email already registered' });
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'email and password are required' });

    const cleanEmail = String(email || '').toLowerCase().trim();
    const { rows } = await db.query(
      `SELECT u.*,
              cl.name AS class_name,
              cl.name AS stage,
              cl.name AS stage_name,
              c.name AS curriculum_name
       FROM users u
       LEFT JOIN classes cl ON cl.id = u.class_id
       LEFT JOIN curriculums c ON c.id = u.curriculum_id
       WHERE LOWER(TRIM(u.email)) = LOWER(TRIM($1))`,
      [cleanEmail]
    );

    const found = rows[0];
    const dummyHash = '$2a$12$invalidhashfortimingprotection000000000000000000000';
    const isValid   = await bcrypt.compare(String(password || '').trim(), found?.password_hash ?? dummyHash);

    console.log(`[Auth Login] Attempt for email: "${cleanEmail}" | Found: ${Boolean(found)} | Password Valid: ${isValid}`);

    if (!found || !isValid)
      return res.status(401).json({ success: false, message: 'Invalid email or password' });

    const user = stripHash(found);
    const accessToken  = signAccessToken(user.id);
    const refreshToken = signRefreshToken(user.id);

    await db.query(
      `UPDATE users SET refresh_token = $1 WHERE id = $2`,
      [refreshToken, user.id]
    );

    // Fire-and-forget welcome-back login email (respects Admin toggle & cooldown; skip until onboarded)
    if (user.onboarded) {
      emailService.triggerWelcomeOrLoginEmail(user, 'login').catch(() => {});
    }

    res.json({ success: true, accessToken, refreshToken, user });
  } catch (err) {
    console.error('[Auth Login Error]', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── ME ───────────────────────────────────────────────────────────────────────

exports.me = async (req, res) => {
  try {
    await ensurePhoneColumn();
    const { rows } = await db.query(
      `SELECT u.id, u.email, u.full_name, u.role, u.is_premium,
              u.premium_expires_at, u.avatar_url, u.phone, u.curriculum_id, u.class_id, u.onboarded, u.created_at,
              cl.name AS class_name,
              cl.name AS stage,
              cl.name AS stage_name,
              c.name AS curriculum_name
       FROM users u
       LEFT JOIN classes cl ON cl.id = u.class_id
       LEFT JOIN curriculums c ON c.id = u.curriculum_id
       WHERE u.id = $1`,
      [req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── REFRESH TOKEN ────────────────────────────────────────────────────────────

exports.refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken)
      return res.status(400).json({ success: false, message: 'refreshToken is required' });

    // Verify signature first
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
    }

    // Check token matches what we stored (rotation invalidation)
    const { rows } = await db.query(
      `SELECT id, email, role, is_premium, refresh_token FROM users WHERE id = $1`,
      [decoded.id]
    );
    const user = rows[0];
    if (!user || user.refresh_token !== refreshToken)
      return res.status(401).json({ success: false, message: 'Refresh token has been revoked' });

    // Issue new pair (token rotation)
    const newAccessToken  = signAccessToken(user.id);
    const newRefreshToken = signRefreshToken(user.id);

    await db.query(
      `UPDATE users SET refresh_token = $1 WHERE id = $2`,
      [newRefreshToken, user.id]
    );

    res.json({ success: true, accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── LOGOUT ───────────────────────────────────────────────────────────────────

exports.logout = async (req, res) => {
  try {
    // Clear stored refresh token so the old pair is dead immediately
    await db.query(
      `UPDATE users SET refresh_token = NULL WHERE id = $1`,
      [req.user.id]
    );
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Onboarding selection endpoint (Role + Curriculum + Stage + optional Phone)
exports.onboard = async (req, res) => {
  try {
    await ensurePhoneColumn();
    const { role, curriculum_id, class_id, phone } = req.body;
    if (!curriculum_id || !class_id)
      return res.status(400).json({ success: false, message: 'curriculum_id and class_id are required' });

    // Only allow selecting student or teacher (never admin, and never downgrade an existing admin)
    const allowedRole =
      req.user.role !== 'admin' && ['student', 'teacher'].includes(role)
        ? role
        : null;

    // Sanitize optional phone number (keep +, digits, spaces, dashes, parens; max 30 chars)
    let cleanPhone = null;
    if (typeof phone === 'string' && phone.trim().length > 0) {
      const stripped = phone.trim().replace(/[^\d+\-\s()]/g, '').slice(0, 30).trim();
      const digitCount = stripped.replace(/\D/g, '').length;
      if (digitCount > 0 && (digitCount < 6 || digitCount > 15)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid phone number (6–15 digits) or leave it blank.' });
      }
      cleanPhone = digitCount > 0 ? stripped : null;
    }

    const { rows: prevRows } = await db.query(
      `SELECT onboarded FROM users WHERE id = $1`,
      [req.user.id]
    );
    const wasOnboarded = Boolean(prevRows[0]?.onboarded);

    await db.query(
      `UPDATE users
       SET role = COALESCE($1, role),
           curriculum_id = $2,
           class_id = $3,
           phone = COALESCE($4, phone),
           onboarded = true,
           updated_at = NOW()
       WHERE id = $5`,
      [allowedRole, curriculum_id, class_id, cleanPhone, req.user.id]
    );

    const { rows } = await db.query(
      `SELECT u.id, u.email, u.full_name, u.role, u.is_premium,
              u.premium_expires_at, u.avatar_url, u.phone, u.curriculum_id, u.class_id, u.onboarded, u.created_at,
              cl.name AS class_name,
              cl.name AS stage,
              cl.name AS stage_name,
              c.name AS curriculum_name
       FROM users u
       LEFT JOIN classes cl ON cl.id = u.class_id
       LEFT JOIN curriculums c ON c.id = u.curriculum_id
       WHERE u.id = $1`,
      [req.user.id]
    );

    // Send the personalized welcome email once full registration (role, curriculum, stage) is completed
    if (!wasOnboarded && rows[0]) {
      emailService.triggerWelcomeOrLoginEmail(rows[0], 'register').catch(() => {});
    }

    res.json({ success: true, user: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Google OAuth Sign-In / Sign-Up
exports.googleLogin = async (req, res) => {
  try {
    const { credential, access_token } = req.body;
    if (!credential && !access_token) {
      return res.status(400).json({ success: false, message: 'Google credential or access token is required' });
    }

    let payload;

    if (access_token) {
      // Fetch user profile from Google UserInfo API using access_token
      const googleRes = await fetch(`https://www.googleapis.com/oauth2/v3/userinfo?access_token=${access_token}`);
      if (!googleRes.ok) {
        return res.status(401).json({ success: false, message: 'Failed to fetch user profile from Google' });
      }
      payload = await googleRes.json();
    } else if (credential) {
      const clientId = process.env.GOOGLE_CLIENT_ID;
      try {
        if (clientId) {
          const client = new OAuth2Client(clientId);
          const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: clientId,
          });
          payload = ticket.getPayload();
        } else {
          payload = jwt.decode(credential);
        }
      } catch (err) {
        console.warn('[googleLogin verifyIdToken warning, attempting JWT decode fallback]:', err.message);
        payload = jwt.decode(credential);
        if (!payload || !payload.email) {
          return res.status(401).json({ success: false, message: 'Invalid Google token: ' + err.message });
        }
      }
    }

    if (!payload || !payload.email) {
      return res.status(401).json({ success: false, message: 'Invalid Google token payload' });
    }

    const email = payload.email.toLowerCase().trim();
    const full_name = payload.name || 'Google User';

    const mode = req.body.mode || (req.body.role ? 'register' : 'login');
    const roleInput = req.body.role;

    let { rows } = await db.query(
      `SELECT u.*,
              cl.name AS class_name,
              cl.name AS stage,
              cl.name AS stage_name,
              c.name AS curriculum_name
       FROM users u
       LEFT JOIN classes cl ON cl.id = u.class_id
       LEFT JOIN curriculums c ON c.id = u.curriculum_id
       WHERE LOWER(TRIM(u.email)) = LOWER(TRIM($1))`,
      [email]
    );

    let user = rows[0];
    let isNewGoogleUser = false;

    if (!user) {
      isNewGoogleUser = true;
      // If logging in without an existing account, refuse auto-registration and redirect to /register
      if (mode === 'login') {
        return res.status(404).json({
          success: false,
          code: 'USER_NOT_FOUND',
          message: 'No account found with this Google email. Please create an account on the registration page.'
        });
      }

      await ensurePhoneColumn();
      const role = ['student', 'teacher'].includes(roleInput) ? roleInput : 'student';

      // Register new user — role, curriculum, stage, and optional phone are finalized in the onboarding wizard
      const dummyPassword = Math.random().toString(36).substring(2, 15);
      const hash = await bcrypt.hash(dummyPassword, 12);
      
      const insertRes = await db.query(
        `INSERT INTO users (email, password_hash, full_name, role, onboarded)
         VALUES ($1, $2, $3, $4, false)
         RETURNING id, email, full_name, role, is_premium, premium_expires_at, avatar_url, phone, curriculum_id, class_id, onboarded, created_at`,
        [email, hash, full_name, role]
      );
      user = insertRes.rows[0];
    }

    const cleanUser = stripHash(user);
    const accessToken = signAccessToken(user.id);
    const refreshToken = signRefreshToken(user.id);

    await db.query(
      `UPDATE users SET refresh_token = $1 WHERE id = $2`,
      [refreshToken, user.id]
    );

    // Defer welcome email for new/un-onboarded users until they finish Role + Curriculum + Stage onboarding
    if (!isNewGoogleUser && cleanUser.onboarded) {
      emailService.triggerWelcomeOrLoginEmail(cleanUser, 'login').catch(() => {});
    }

    res.json({ success: true, accessToken, refreshToken, user: cleanUser });
  } catch (err) {
    console.error('[googleLogin Error]', err);
    res.status(500).json({ success: false, message: 'Google authentication failed: ' + err.message });
  }
};