const db = require('../../config/db');
const { ensurePhoneColumn } = require('../auth.controller');
const { ensureAutoSubmitColumn } = require('../student/examsubmit.controller');

exports.getStats = async (req, res) => {
  try {
    const [students, exams, questions, premium, recentExams, weeklyActivity, allQuestions] = await Promise.all([
      db.query("SELECT COUNT(*) FROM users WHERE role IN ('student', 'teacher')"),
      db.query("SELECT COUNT(*), status FROM exams GROUP BY status"),
      db.query("SELECT COUNT(*), question_type FROM questions GROUP BY question_type"),
      db.query("SELECT COUNT(*) FROM users WHERE is_premium = true"),
      db.query(`
        SELECT e.id, e.title, e.status, e.scheduled_at, e.created_at,
               COALESCE(COUNT(es.id), 0) as submission_count,
               COALESCE(AVG(es.percentage), 0) as avg_score
        FROM exams e
        LEFT JOIN exam_submissions es ON e.id = es.exam_id
        GROUP BY e.id
        ORDER BY e.created_at DESC LIMIT 10
      `),
      db.query(`
        SELECT 
          to_char(days.day, 'Dy') AS day,
          (COALESCE(act.cnt, 0) + COALESCE(usr.cnt, 0))::int AS students,
          COALESCE(sub.cnt, 0)::int AS exams
        FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, '1 day') AS days(day)
        LEFT JOIN (
          SELECT DATE(created_at) AS act_date, COUNT(DISTINCT student_id) AS cnt 
          FROM activity_logs 
          WHERE created_at >= CURRENT_DATE - INTERVAL '6 days'
          GROUP BY DATE(created_at)
        ) act ON act.act_date = days.day::date
        LEFT JOIN (
          SELECT DATE(created_at) AS u_date, COUNT(*) AS cnt 
          FROM users 
          WHERE created_at >= CURRENT_DATE - INTERVAL '6 days'
          GROUP BY DATE(created_at)
        ) usr ON usr.u_date = days.day::date
        LEFT JOIN (
          SELECT DATE(submitted_at) AS sub_date, COUNT(*) AS cnt 
          FROM exam_submissions 
          WHERE submitted_at >= CURRENT_DATE - INTERVAL '6 days'
          GROUP BY DATE(submitted_at)
        ) sub ON sub.sub_date = days.day::date
        ORDER BY days.day ASC
      `),
      db.query(`
        SELECT q.id, q.question_text, q.question_type, q.created_at, t.name as topic_name, s.name as subject_name
        FROM questions q
        LEFT JOIN topics t ON t.id = q.topic_id
        LEFT JOIN subjects s ON s.id = t.subject_id
        ORDER BY q.created_at DESC
      `)
    ]);

    res.json({
      success: true,
      data: {
        totalStudents: parseInt(students.rows[0].count),
        examsByStatus: exams.rows,
        questionsByType: questions.rows,
        premiumUsers: parseInt(premium.rows[0].count),
        totalBatches: 0,
        recentExams: recentExams.rows,
        weeklyActivity: weeklyActivity.rows,
        allQuestions: allQuestions.rows
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getExamAttempts = async (req, res) => {
  try {
    await Promise.all([ensurePhoneColumn(), ensureAutoSubmitColumn()]);

    const statusFilter = String(req.query.status || 'all').toLowerCase();
    const search = String(req.query.search || '').trim();
    const parsedLimit = parseInt(req.query.limit || '100', 10);
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 500) : 100;

    const autoExpr = `(
      COALESCE(es.is_auto_submitted, false) = true
      OR (
        es.status = 'submitted'
        AND es.deadline_at IS NOT NULL
        AND es.submitted_at IS NOT NULL
        AND es.submitted_at >= es.deadline_at - INTERVAL '2 seconds'
      )
    )`;

    const conditions = [];
    const params = [];

    if (statusFilter === 'in_progress') {
      conditions.push(`es.status = 'in_progress'`);
    } else if (statusFilter === 'auto_submitted') {
      conditions.push(`es.status = 'submitted' AND ${autoExpr}`);
    } else if (statusFilter === 'submitted') {
      conditions.push(`es.status = 'submitted' AND NOT ${autoExpr}`);
    }

    if (search) {
      params.push(`%${search}%`);
      conditions.push(
        `(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR e.title ILIKE $${params.length} OR COALESCE(s.name, '') ILIKE $${params.length})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(limit);

    const { rows } = await db.query(
      `SELECT
         es.id,
         es.exam_id,
         es.student_id,
         es.status,
         ${autoExpr} AS is_auto_submitted,
         CASE
           WHEN es.status = 'in_progress' THEN 'in_progress'
           WHEN ${autoExpr} THEN 'auto_submitted'
           ELSE 'submitted'
         END AS attempt_state,
         es.score,
         COALESCE(es.total_marks, e.total_marks, 0) AS total_marks,
         es.percentage,
         es.passed,
         es.started_at,
         es.submitted_at,
         es.deadline_at,
         e.title AS exam_title,
         e.status AS exam_status,
         e.duration_minutes,
         e.passing_marks,
         s.name AS subject_name,
         u.full_name AS student_name,
         u.email AS student_email,
         u.phone AS student_phone,
         u.avatar_url AS student_avatar,
         u.role AS student_role,
         cl.name AS stage_name,
         c.name AS curriculum_name,
         (SELECT COUNT(*)::int FROM submission_answers sa WHERE sa.submission_id = es.id) AS answered_count,
         (SELECT COUNT(*)::int FROM exam_questions eq WHERE eq.exam_id = es.exam_id) AS total_questions
       FROM exam_submissions es
       JOIN users u ON u.id = es.student_id
       JOIN exams e ON e.id = es.exam_id
       LEFT JOIN subjects s ON s.id = e.subject_id
       LEFT JOIN classes cl ON cl.id = u.class_id
       LEFT JOIN curriculums c ON c.id = u.curriculum_id
       ${whereClause}
       ORDER BY
         CASE WHEN es.status = 'in_progress' THEN 0 ELSE 1 END ASC,
         COALESCE(es.submitted_at, es.started_at) DESC NULLS LAST
       LIMIT $${params.length}`,
      params
    );

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('[Admin getExamAttempts error]:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};