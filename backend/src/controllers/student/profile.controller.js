const db     = require('../../config/db');
const bcrypt = require('bcryptjs');
const { computeStudentStreak } = require('./streak.controller');
const { ensurePhoneColumn } = require('../auth.controller');

// ─── PROFILE ──────────────────────────────────────────────────────────────────

exports.getProfile = async (req, res) => {
  try {
    await ensurePhoneColumn();
    await computeStudentStreak(req.user.id);
    const { rows } = await db.query(
      `SELECT
         u.id, u.email, u.full_name, u.role, u.phone,
         u.is_premium, u.premium_expires_at, u.avatar_url, u.created_at,
         cl.name AS class_name,
         c.name AS curriculum_name,
         s.current_streak, s.longest_streak, s.last_activity_date,
         (SELECT COUNT(DISTINCT activity_date) FROM activity_logs WHERE student_id = u.id) AS total_active_days,
         (SELECT COUNT(*)                      FROM exam_submissions WHERE student_id = u.id) AS exams_taken,
         (SELECT ROUND(AVG(percentage),2)      FROM exam_submissions WHERE student_id = u.id) AS avg_exam_score
       FROM users u
       LEFT JOIN classes cl ON cl.id = u.class_id
       LEFT JOIN curriculums c ON c.id = u.curriculum_id
       LEFT JOIN streaks s ON s.student_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * PUT /student/profile
 *
 * Text-only profile fields. The avatar is no longer accepted as a URL here —
 * it's handled exclusively by the dedicated POST /student/profile/avatar
 * endpoint below, which takes a real multipart file upload.
 */
exports.updateProfile = async (req, res) => {
  try {
    await ensurePhoneColumn();
    const { full_name, phone } = req.body;
    let cleanPhone = null;
    if (phone !== undefined && typeof phone === 'string' && phone.trim().length > 0) {
      const stripped = phone.trim().replace(/[^\d+\-\s()]/g, '').slice(0, 30).trim();
      const digitCount = stripped.replace(/\D/g, '').length;
      if (digitCount < 6 || digitCount > 15) {
        return res.status(400).json({ success: false, message: 'Please enter a valid phone number (6–15 digits) or leave it blank.' });
      }
      cleanPhone = stripped;
    }
    const { rows } = await db.query(
      `UPDATE users
       SET full_name  = COALESCE($1, full_name),
           phone      = CASE WHEN $2::boolean THEN $3 ELSE phone END,
           updated_at = NOW()
       WHERE id = $4
       RETURNING id, email, full_name, phone, avatar_url, is_premium`,
      [full_name ?? null, phone !== undefined, cleanPhone, req.user.id]
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * POST /student/profile/avatar
 *
 * Dedicated endpoint for avatar uploads — handles multipart, pushes to Cloudinary.
 * Route already wires: upload('image').single('avatar'), handleUploadError
 * before this controller (see student.routes.js — no changes needed there).
 */
exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const cloudinaryService = require('../../services/cloudinary.service');

    // Look up user full_name and existing avatar
    const { rows: existing } = await db.query(
      `SELECT full_name, avatar_url FROM users WHERE id = $1`,
      [req.user.id]
    );
    const userObj = existing[0] || {};
    const oldAvatarUrl = userObj.avatar_url;
    const cleanUserName = (userObj.full_name || 'User').trim().replace(/[\/\?\<\>\\:\*\|"']/g, '-').replace(/\s+/g, ' ');
    const avatarFolder = `Users/${cleanUserName}/avatars`;

    const { url, publicId } = await cloudinaryService.uploadImage(
      req.file.buffer,
      avatarFolder,
      {
        // Auto-crop to a square face thumbnail
        transformation: [{ width: 256, height: 256, crop: 'fill', gravity: 'face' }],
        // Tag with user ID so you can clean up old avatars later
        tags: [`user_${req.user.id}`],
      }
    );

    // Persist the new avatar URL
    const { rows } = await db.query(
      `UPDATE users
       SET avatar_url = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, email, full_name, avatar_url`,
      [url, req.user.id]
    );

    // Best-effort cleanup of the previous Cloudinary asset (non-blocking, won't fail the request)
    if (oldAvatarUrl && oldAvatarUrl.includes('cloudinary')) {
      const match = oldAvatarUrl.match(/\/upload\/v\d+\/(.+)\.[a-z]+$/i);
      if (match) {
        cloudinaryService.deleteImage(match[1]).catch(() => {});
      }
    }

    res.json({ success: true, data: rows[0], cloudinary_public_id: publicId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PASSWORD ─────────────────────────────────────────────────────────────────

exports.changePassword = async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password)
      return res.status(400).json({ success: false, message: 'Both passwords are required' });
    if (new_password.length < 8)
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters' });

    const { rows } = await db.query(
      `SELECT password_hash FROM users WHERE id = $1`, [req.user.id]
    );
    const valid = await bcrypt.compare(current_password, rows[0].password_hash);
    if (!valid)
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });

    const hash = await bcrypt.hash(new_password, 12);
    await db.query(
      `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
      [hash, req.user.id]
    );
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PROGRESS OVERVIEW ────────────────────────────────────────────────────────

exports.getProgress = async (req, res) => {
  try {
    const studentId = req.user.id;
    const curriculumId = req.user.curriculum_id;
    const classId = req.user.class_id || null;
    const destination = req.user.role === 'teacher' ? 'teacher' : 'student';

    const [curriculumsResult, exams, recentActivity] = await Promise.all([
      curriculumId ? db.query(
        `SELECT
           c.id, c.name,
           (
             SELECT COUNT(*) 
             FROM subjects s
             JOIN classes cl ON cl.id = s.class_id
             WHERE ($3::uuid IS NULL AND cl.curriculum_id = $2) OR (s.class_id = $3)
           )::integer AS total_subjects,
           (
             SELECT COUNT(DISTINCT al.content_id)::integer
             FROM activity_logs al
             JOIN content ct ON ct.id = al.content_id
             JOIN topics t ON t.id = ct.topic_id
             JOIN subjects s ON s.id = t.subject_id
             JOIN classes cl ON cl.id = s.class_id
             WHERE al.student_id = $1 
               AND (($3::uuid IS NULL AND cl.curriculum_id = $2) OR (s.class_id = $3))
               AND al.activity_type IN ('study', 'video', 'animation')
               AND ct.destination IN ('shared', $4)
           ) AS studied_content,
           (
             SELECT COUNT(*)::integer
             FROM exams e
             JOIN subjects s ON s.id = e.subject_id
             JOIN classes cl ON cl.id = s.class_id
             WHERE (($3::uuid IS NULL AND cl.curriculum_id = $2) OR (s.class_id = $3)) AND e.status = 'live'
           ) AS total_exams,
           (
             SELECT COUNT(DISTINCT es.id)::integer
             FROM exam_submissions es
             JOIN exams e ON e.id = es.exam_id
             JOIN subjects s ON s.id = e.subject_id
             JOIN classes cl ON cl.id = s.class_id
             WHERE es.student_id = $1 AND (($3::uuid IS NULL AND cl.curriculum_id = $2) OR (s.class_id = $3))
           ) AS completed_exams,
           (
             SELECT ROUND(AVG(es.percentage), 2)::float
             FROM exam_submissions es
             JOIN exams e ON e.id = es.exam_id
             JOIN subjects s ON s.id = e.subject_id
             JOIN classes cl ON cl.id = s.class_id
             WHERE es.student_id = $1 AND (($3::uuid IS NULL AND cl.curriculum_id = $2) OR (s.class_id = $3))
           ) AS avg_exam_score
         FROM curriculums c
         WHERE c.id = $2`,
        [studentId, curriculumId, classId, destination]
      ) : Promise.resolve({ rows: [] }),
      db.query(
        `SELECT
           e.title, es.score, es.total_marks,
           es.percentage, es.submitted_at
         FROM exam_submissions es
         JOIN exams e ON e.id = es.exam_id
         WHERE es.student_id = $1
         ORDER BY es.submitted_at DESC LIMIT 10`,
        [studentId]
      ),
      db.query(
        `SELECT
           activity_date::text AS date,
           array_agg(DISTINCT activity_type) AS types
         FROM activity_logs
         WHERE student_id = $1
           AND activity_date >= NOW() - INTERVAL '7 days'
         GROUP BY activity_date
         ORDER BY activity_date DESC`,
        [studentId]
      ),
    ]);

    res.json({
      success: true,
      data: {
        curriculums:    curriculumsResult.rows,
        recent_exams:   exams.rows,
        last_7_days:    recentActivity.rows,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Note: Free test upgrade has been removed. All premium upgrades must go through Razorpay /api/payment/verify