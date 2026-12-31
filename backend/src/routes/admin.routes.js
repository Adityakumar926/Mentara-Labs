// src/routes/admin.routes.js
const express = require('express');
const router  = express.Router();

const { protect }   = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { authLimiter } = require('../middleware/ratelimit.middleware');
const { upload, handleUploadError } = require('../middleware/upload.middleware');

const dashCtrl  = require('../controllers/admin/dashboard.controller');
const currCtrl  = require('../controllers/admin/curriculum.controller');
const classCtrl = require('../controllers/admin/class.controller');
const topicCtrl = require('../controllers/admin/topic.controller');
const qCtrl     = require('../controllers/admin/question.controller');
const qGenCtrl  = require('../controllers/admin/questionGenerator.controller');
const examCtrl  = require('../controllers/admin/exam.controller');
const animCtrl  = require('../controllers/admin/animation.controller');
const hierarchyCtrl = require('../controllers/admin/hierarchy.controller');
const certificatesCtrl = require('../controllers/certificates.controller');

// All admin routes require auth
router.use(protect);

// Allow admin, teacher, and student for Question Generator and Subject read operations.
const authorizeReadOrWrite = (req, res, next) => {
  if (req.path.includes('/question-generator') || req.path.includes('/subjects') || req.path.includes('/hierarchy')) {
    return authorize('admin', 'teacher', 'student')(req, res, next);
  }
  if (req.method === 'GET') {
    return authorize('admin', 'teacher')(req, res, next);
  } else {
    return authorize('admin')(req, res, next);
  }
};
router.use(authorizeReadOrWrite);

// ─── HIERARCHY ────────────────────────────────────────────────────────────────
router.get('/hierarchy', hierarchyCtrl.getTree);

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
router.get('/dashboard',     dashCtrl.getStats);
router.get('/exam-attempts', dashCtrl.getExamAttempts);

// ─── CURRICULUMS ──────────────────────────────────────────────────────────────
router.get('/curriculums',        currCtrl.getAll);
router.get('/curriculums/:id',    currCtrl.getOne);
router.post('/curriculums',       currCtrl.create);
router.put('/curriculums/:id',    currCtrl.update);
router.delete('/curriculums/:id', currCtrl.delete);

// ─── CLASSES ──────────────────────────────────────────────────────────────────
router.get('/curriculums/:curriculumId/classes', classCtrl.getAll);
router.get('/classes/:id',                       classCtrl.getOne);
router.post('/curriculums/:curriculumId/classes', classCtrl.create);
router.put('/classes/:id',                        classCtrl.update);
router.delete('/classes/:id',                     classCtrl.delete);

// ─── SUBJECTS ─────────────────────────────────────────────────────────────────
router.get('/subjects',                        currCtrl.getAllSubjects);
router.post('/classes/:classId/subjects',      currCtrl.createSubject);
router.put('/classes/:classId/subjects/reorder', currCtrl.reorderSubjects);
router.put('/subjects/:id',                    currCtrl.updateSubject);
router.delete('/subjects/:id',                 currCtrl.deleteSubject);

// ─── TOPICS ───────────────────────────────────────────────────────────────────
router.get('/subjects/:subjectId/topics',         topicCtrl.getAll);
router.get('/topics/:id',                         topicCtrl.getOne);
router.post('/subjects/:subjectId/topics',         topicCtrl.create);
router.put('/topics/:id',                         topicCtrl.update);
router.delete('/topics/:id',                      topicCtrl.delete);
router.put('/subjects/:subjectId/topics/reorder', topicCtrl.reorder);

// ─── CONTENT ──────────────────────────────────────────────────────────────────
router.get('/topics/:topicId/content', currCtrl.getSubjectContent);
router.put('/topics/:topicId/content/reorder', currCtrl.reorderContent);

// Animation-only generic add. upload().none() parses multipart field-only bodies
// (no file expected) so Express doesn't crash when the frontend sends multipart.
// NOTE: For notes use /content/note, for videos use /content/video/upload-url.
router.post(
  '/topics/:topicId/content',
  upload('image').none(),
  handleUploadError,
  currCtrl.addContent
);

router.put('/content/:id',         currCtrl.updateContent);
router.delete('/content/:id',      currCtrl.deleteContent);
router.post('/content/bulk-delete', currCtrl.bulkDeleteContent);

// Notes (PDF) → Cloudinary
router.post(
  '/topics/:topicId/content/note',
  upload('note').single('file'),
  handleUploadError,
  currCtrl.uploadNote
);
router.put(
  '/content/:id/note',
  upload('note').single('file'),
  handleUploadError,
  currCtrl.replaceNote
);

// Videos → Direct upload (Cloudinary) or Mux direct upload
router.post(
  '/topics/:topicId/content/video',
  upload('video').single('file'),
  handleUploadError,
  currCtrl.uploadVideoFile
);
router.post('/topics/:topicId/content/video/upload-url', currCtrl.createMuxUpload);
router.post('/content/:id/video/confirm',                 currCtrl.confirmMuxUpload);

// Worksheets (image) → Cloudinary
router.post(
  '/topics/:topicId/content/worksheet',
  upload('image').single('file'),
  handleUploadError,
  currCtrl.uploadWorksheet
);
router.put(
  '/content/:id/worksheet',
  upload('image').single('file'),
  handleUploadError,
  currCtrl.replaceWorksheet
);

// ─── QUESTIONS ────────────────────────────────────────────────────────────────
router.get('/questions',               qCtrl.getAll);
router.post('/questions',              qCtrl.create);
router.post(
  '/questions/image',
  upload('image').single('file'),
  handleUploadError,
  qCtrl.uploadImage
);
router.post(
  '/questions/audio',
  upload('audio').single('file'),
  handleUploadError,
  qCtrl.uploadAudio
);
router.post(
  '/questions/bulk-upload',
  upload('image').array('images', 500),
  handleUploadError,
  qCtrl.bulkUploadImages
);
router.put('/questions/:id',           qCtrl.update);
router.delete('/questions/:id',        qCtrl.delete);
router.patch('/questions/:id/star',    qCtrl.toggleStar);
router.patch('/questions/:id/premium', qCtrl.togglePremium);

// ─── QUESTION GENERATOR (RAG + AI) ───────────────────────────────────────────
router.post(
  '/question-generator/upload',
  upload('note').single('file'),
  handleUploadError,
  qGenCtrl.uploadDocument
);
router.get('/question-generator/documents',        qGenCtrl.getDocuments);
router.delete('/question-generator/documents/:id', qGenCtrl.deleteDocument);
router.post('/question-generator/generate',        qGenCtrl.generateQuestions);
router.post('/question-generator/save-bulk',       qGenCtrl.saveBulkQuestions);

// ─── EXAMS ────────────────────────────────────────────────────────────────────
router.get('/exams',     examCtrl.getAll);
router.post('/exams',    examCtrl.create);
router.get('/exams/:id', examCtrl.getOne);
router.put('/exams/:id', examCtrl.update);
router.delete('/exams/:id', examCtrl.delete);
router.post('/exams/:id/duplicate', examCtrl.duplicate);

// Exam questions management
router.post('/exams/:id/questions',               examCtrl.addQuestions);
router.delete('/exams/:id/questions/:questionId', examCtrl.removeQuestion);
router.put('/exams/:id/questions/reorder',        examCtrl.reorderQuestions);

// Exam lifecycle
router.post('/exams/:id/schedule', examCtrl.schedule);
router.post('/exams/:id/live',     examCtrl.goLive);
router.post('/exams/:id/end',      examCtrl.endExam);

// Exam results
router.get('/exams/:id/results',            examCtrl.getResults);
router.get('/exams/:id/results/:studentId', examCtrl.getStudentResult);

// ─── ANIMATIONS ───────────────────────────────────────────────────────────────
router.get('/animations',               animCtrl.getAll);
router.post('/animations',              animCtrl.create);
router.post('/animations/upsert',       animCtrl.upsert);
router.get('/animations/:id',           animCtrl.getOne);
router.put('/animations/:id',           animCtrl.update);
router.delete('/animations/:id',        animCtrl.delete);
router.patch('/animations/:id/star',    animCtrl.toggleStar);
router.patch('/animations/:id/premium', animCtrl.togglePremium);
router.get('/animations/:id/preview',   animCtrl.preview);


const { ensurePhoneColumn } = require('../controllers/auth.controller');

// ─── STUDENTS / USERS ─────────────────────────────────────────────────────────
router.get('/students', async (req, res) => {
  const db = require('../config/db');
  try {
    await ensurePhoneColumn();
    const search = req.query.search;
    const isPremiumQuery = req.query.is_premium;
    const role = req.query.role;

    const conditions = [];
    const params = [];

    // Filter by role if specified and not 'all'
    if (role && role !== 'all') {
      params.push(role);
      conditions.push(`u.role = $${params.length}`);
    }

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR COALESCE(u.phone, '') ILIKE $${params.length})`);
    }

    if (isPremiumQuery !== undefined && isPremiumQuery !== '' && isPremiumQuery !== null) {
      params.push(isPremiumQuery === 'true');
      conditions.push(`u.is_premium = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let paginationClause = '';
    // If limit is explicitly specified as a number and not 'all' or '0', apply pagination
    if (req.query.limit && req.query.limit !== 'all' && req.query.limit !== '0') {
      let page  = parseInt(req.query.page  ?? '1',  10);
      let limit = parseInt(req.query.limit, 10);
      if (!Number.isFinite(page)  || page  < 1) page  = 1;
      if (!Number.isFinite(limit) || limit < 1) limit = 100;

      const offset = (page - 1) * limit;
      params.push(limit, offset);
      paginationClause = `LIMIT $${params.length - 1} OFFSET $${params.length}`;
    }

    const { rows } = await db.query(
      `SELECT 
         u.id, u.email, u.full_name, u.phone, u.role, u.is_premium, u.premium_expires_at, 
         u.avatar_url, u.onboarded, u.created_at,
         u.class_id, u.curriculum_id,
         cl.name AS class_name,
         c.name AS curriculum_name
       FROM users u
       LEFT JOIN classes cl ON cl.id = u.class_id
       LEFT JOIN curriculums c ON c.id = u.curriculum_id
       ${whereClause}
       ORDER BY u.created_at DESC
       ${paginationClause}`,
      params
    );

    const { rows: allClasses } = await db.query(
      `SELECT cl.id, cl.name, cl.curriculum_id, c.name AS curriculum_name 
       FROM classes cl 
       LEFT JOIN curriculums c ON c.id = cl.curriculum_id 
       ORDER BY c.name, cl.name`
    );

    res.json({ success: true, data: rows, classes: allClasses, total: rows.length });
  } catch (err) {
    console.error('admin getStudents error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/students/:id/details', async (req, res) => {
  const db = require('../config/db');
  try {
    await ensurePhoneColumn();
    const userId = req.params.id;
    const { rows: userRows } = await db.query(
      `SELECT u.id, u.email, u.full_name, u.phone, u.role, u.is_premium, u.premium_expires_at, 
              u.avatar_url, u.onboarded, u.created_at,
              cl.name AS class_name,
              c.name AS curriculum_name
       FROM users u
       LEFT JOIN classes cl ON cl.id = u.class_id
       LEFT JOIN curriculums c ON c.id = u.curriculum_id
       WHERE u.id = $1`,
      [userId]
    );
    if (!userRows[0]) return res.status(404).json({ success: false, message: 'User not found' });

    // streaks
    let streak = { current_streak: 0, total_active_days: 0 };
    try {
      const { computeStudentStreak } = require('../controllers/student/streak.controller');
      if (computeStudentStreak) streak = await computeStudentStreak(userId);
    } catch (_) {}

    // exam history
    let examHistory = [];
    try {
      const { rows: examRows } = await db.query(
        `SELECT er.id, er.score, er.max_score, er.passed, er.submitted_at, er.created_at, e.title AS exam_title
         FROM exam_results er
         LEFT JOIN exams e ON e.id = er.exam_id
         WHERE er.student_id = $1
         ORDER BY er.submitted_at DESC NULLS LAST, er.created_at DESC
         LIMIT 20`,
        [userId]
      );
      examHistory = examRows;
    } catch (_) {}

    res.json({
      success: true,
      data: {
        user: userRows[0],
        streak,
        examHistory,
        activityLogs: [],
        progress: []
      }
    });
  } catch (err) {
    console.error('admin getStudentDetails error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/all-classes', async (req, res) => {
  const db = require('../config/db');
  try {
    const { rows } = await db.query(
      `SELECT cl.id, cl.name, cl.curriculum_id, c.name AS curriculum_name 
       FROM classes cl 
       LEFT JOIN curriculums c ON c.id = cl.curriculum_id 
       ORDER BY c.name, cl.name`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('admin getAllClasses error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/students/:id', async (req, res) => {
  const db = require('../config/db');
  try {
    const { role, class_id } = req.body;
    const userId = req.params.id;

    const fields = [];
    const params = [];

    if (role !== undefined) {
      if (['student', 'teacher'].includes(role)) {
        params.push(role);
        fields.push(`role = $${params.length}`);
      }
    }

    if (class_id !== undefined) {
      if (!class_id || class_id === 'none') {
        fields.push(`class_id = NULL`);
      } else {
        const { rows: classRows } = await db.query('SELECT curriculum_id FROM classes WHERE id = $1', [class_id]);
        params.push(class_id);
        fields.push(`class_id = $${params.length}`);
        if (classRows[0]?.curriculum_id) {
          params.push(classRows[0].curriculum_id);
          fields.push(`curriculum_id = $${params.length}`);
        }
      }
    }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields provided to update' });
    }

    fields.push('updated_at = NOW()');
    params.push(userId);

    const query = `
      UPDATE users 
      SET ${fields.join(', ')}
      WHERE id = $${params.length}
      RETURNING id, email, full_name, role, class_id, curriculum_id, is_premium, premium_expires_at, updated_at
    `;

    const { rows } = await db.query(query, params);
    if (!rows[0]) return res.status(404).json({ success: false, message: 'User not found' });

    const { rows: fullUser } = await db.query(
      `SELECT u.id, u.email, u.full_name, u.phone, u.role, u.is_premium, u.premium_expires_at, 
              u.avatar_url, u.onboarded, u.created_at,
              cl.name AS class_name,
              c.name AS curriculum_name
       FROM users u
       LEFT JOIN classes cl ON cl.id = u.class_id
       LEFT JOIN curriculums c ON c.id = u.curriculum_id
       WHERE u.id = $1`,
      [userId]
    );

    res.json({ success: true, data: fullUser[0] });
  } catch (err) {
    console.error('Update student error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/students/:id', async (req, res) => {
  const db = require('../config/db');
  const pool = db.pool || db;
  let client;
  try {
    client = await pool.connect();
    const userId = req.params.id;
    await client.query('BEGIN');

    // Remove dependent records
    await client.query('DELETE FROM user_progress WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM classroom_members WHERE student_id = $1', [userId]);
    await client.query('DELETE FROM notifications WHERE student_id = $1', [userId]);
    await client.query('DELETE FROM streaks WHERE student_id = $1', [userId]);
    await client.query('DELETE FROM certificates WHERE student_id = $1', [userId]);
    await client.query('DELETE FROM activity_logs WHERE student_id = $1', [userId]);

    // Exam submissions & answers
    const { rows: subs } = await client.query('SELECT id FROM exam_submissions WHERE student_id = $1', [userId]);
    if (subs.length > 0) {
      const subIds = subs.map(s => s.id);
      await client.query('DELETE FROM submission_answers WHERE submission_id = ANY($1)', [subIds]);
      await client.query('DELETE FROM exam_submissions WHERE student_id = $1', [userId]);
    }

    // Teacher records: classrooms.teacher_id is NOT NULL, so a teacher's classrooms
    // must be removed (members, exams, materials, announcements cascade with them).
    await client.query('DELETE FROM classroom_announcements WHERE author_id = $1', [userId]);
    await client.query('DELETE FROM classroom_invitations WHERE invited_by = $1', [userId]);
    await client.query('DELETE FROM classrooms WHERE teacher_id = $1', [userId]);

    // Safety net: resolve any remaining foreign keys pointing at users(id) that do not
    // already CASCADE / SET NULL (e.g. created_by / uploaded_by columns). Nullable
    // columns are detached (SET NULL) so shared content is preserved; NOT NULL
    // columns have their rows removed.
    const { rows: fkRefs } = await client.query(`
      SELECT c.conrelid::regclass::text AS tbl,
             quote_ident(a.attname)     AS col,
             a.attnotnull               AS not_null
      FROM pg_constraint c
      JOIN pg_attribute a
        ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
      WHERE c.contype = 'f'
        AND c.confrelid = 'public.users'::regclass
        AND array_length(c.conkey, 1) = 1
        AND c.confdeltype IN ('a', 'r')
    `);
    for (const ref of fkRefs) {
      if (ref.not_null) {
        await client.query(`DELETE FROM ${ref.tbl} WHERE ${ref.col} = $1`, [userId]);
      } else {
        await client.query(`UPDATE ${ref.tbl} SET ${ref.col} = NULL WHERE ${ref.col} = $1`, [userId]);
      }
    }

    // Finally delete from users table
    const { rows: delRows } = await client.query('DELETE FROM users WHERE id = $1 RETURNING id, full_name, email', [userId]);
    if (!delRows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await client.query('COMMIT');
    res.json({ success: true, message: `User ${delRows[0].full_name || delRows[0].email} removed successfully` });
  } catch (err) {
    if (client) {
      try { await client.query('ROLLBACK'); } catch (_) { /* ignore */ }
    }
    console.error('Delete student error:', err);
    const message = err.code === '23503'
      ? 'This user is still linked to other records and could not be removed. Please try again or contact support.'
      : err.message;
    res.status(500).json({ success: false, message });
  } finally {
    if (client) client.release();
  }
});

router.patch('/students/:id/premium', async (req, res) => {
  const db = require('../config/db');
  try {
    const { is_premium, premium_expires_at } = req.body;
    const { rows } = await db.query(
      `UPDATE users
       SET is_premium = $1, premium_expires_at = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING id, email, full_name, is_premium, premium_expires_at`,
      [is_premium, premium_expires_at, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

const settingsCtrl = require('../controllers/admin/settings.controller');
const classroomCtrl = require('../controllers/classroom.controller');
router.get('/settings', settingsCtrl.getSettings);
router.put('/settings', settingsCtrl.updateSetting);
router.get('/classroom-settings', classroomCtrl.getAdminClassroomSettings);
router.put('/classroom-settings', classroomCtrl.updateAdminClassroomSettings);

// ─── CERTIFICATES ─────────────────────────────────────────────────────────────
router.get('/certificates', certificatesCtrl.getAdminCertificates);

// ─── EMAIL MARKETING & AUTOMATION STUDIO ──────────────────────────────────────
const emailCtrl = require('../controllers/admin/emailMarketing.controller');
router.get('/email/stats',                emailCtrl.getStats);
router.get('/email/settings',             emailCtrl.getSettings);
router.put('/email/settings',             emailCtrl.updateSettings);
router.post('/email/verify-smtp',         emailCtrl.verifySmtp);
router.post('/email/test',                emailCtrl.sendTest);
router.post('/email/audience-preview',    emailCtrl.previewAudience);
router.post('/email/render-preview',      emailCtrl.renderPreview);
router.post('/email/ai-draft',            emailCtrl.generateAiDraft);
router.get('/email/campaigns',            emailCtrl.getCampaigns);
router.get('/email/campaigns/:id/logs',   emailCtrl.getCampaignLogs);
router.post('/email/campaigns/send',      emailCtrl.sendCampaign);
router.post('/email/campaigns/:id/retry', emailCtrl.retryCampaign);
router.get('/email/festivals',            emailCtrl.getFestivals);
router.post('/email/festivals',           emailCtrl.createFestival);
router.put('/email/festivals/:id',        emailCtrl.updateFestival);
router.delete('/email/festivals/:id',     emailCtrl.deleteFestival);
router.post('/email/festivals/:id/send-now', emailCtrl.sendFestivalNow);
router.get('/email/unsubscribes',         emailCtrl.getUnsubscribes);
router.delete('/email/unsubscribes/:email', emailCtrl.removeUnsubscribe);

module.exports = router;