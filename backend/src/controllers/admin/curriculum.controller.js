const db = require('../../config/db');
const emailService = require('../../services/email.service');

// ─── CURRICULUMS ─────────────────────────────────────────────────────────────

exports.getAll = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT
        c.*,
        (SELECT COUNT(*)::int FROM classes cl WHERE cl.curriculum_id = c.id) AS class_count,
        (SELECT COUNT(*)::int FROM subjects s JOIN classes cl ON cl.id = s.class_id WHERE cl.curriculum_id = c.id) AS subject_count,
        (SELECT COUNT(*)::int FROM users u WHERE u.curriculum_id = c.id AND u.role IN ('student', 'teacher')) AS student_count
      FROM curriculums c
      ORDER BY c.created_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getAllSubjects = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT s.*, cl.name AS class_name, c.name AS curriculum_name, cl.curriculum_id
       FROM subjects s
       LEFT JOIN classes cl ON s.class_id = cl.id
       LEFT JOIN curriculums c ON cl.curriculum_id = c.id
       ORDER BY c.name, cl.order_index, s.order_index`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT c.*,
              json_agg(
                json_build_object(
                  'id', cl.id, 'name', cl.name,
                  'description', cl.description,
                  'order_index', cl.order_index
                ) ORDER BY cl.order_index
              ) FILTER (WHERE cl.id IS NOT NULL) AS classes
       FROM curriculums c
       LEFT JOIN classes cl ON cl.curriculum_id = c.id
       WHERE c.id = $1
       GROUP BY c.id`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Curriculum not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, description, thumbnail_url } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Name is required' });

    const { rows } = await db.query(
      `INSERT INTO curriculums (name, description, thumbnail_url, created_by)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, description, thumbnail_url, req.user.id]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { name, description, thumbnail_url, is_active } = req.body;
    const { rows } = await db.query(
      `UPDATE curriculums
       SET name          = COALESCE($1, name),
           description   = COALESCE($2, description),
           thumbnail_url = COALESCE($3, thumbnail_url),
           is_active     = COALESCE($4, is_active)
       WHERE id = $5 RETURNING *`,
      [name, description, thumbnail_url, is_active, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Curriculum not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM curriculums WHERE id = $1', [req.params.id]
    );
    if (!rowCount) return res.status(404).json({ success: false, message: 'Curriculum not found' });
    res.json({ success: true, message: 'Curriculum deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── SUBJECTS ─────────────────────────────────────────────────────────────────

exports.createSubject = async (req, res) => {
  try {
    const { name, description } = req.body;
    const { classId } = req.params;
    if (!name) return res.status(400).json({ success: false, message: 'Name is required' });

    const { rows: orderRows } = await db.query(
      `SELECT COALESCE(MAX(order_index), -1) + 1 AS next_order
       FROM subjects WHERE class_id = $1`,
      [classId]
    );
    const { rows } = await db.query(
      `INSERT INTO subjects (class_id, name, description, order_index)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [classId, name, description, orderRows[0].next_order]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateSubject = async (req, res) => {
  try {
    const { name, description, order_index } = req.body;
    const { rows } = await db.query(
      `UPDATE subjects
       SET name        = COALESCE($1, name),
           description = COALESCE($2, description),
           order_index = COALESCE($3, order_index)
       WHERE id = $4 RETURNING *`,
      [name, description, order_index, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Subject not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.reorderSubjects = async (req, res) => {
  const client = await db.pool.connect();
  try {
    const { order } = req.body;
    await client.query('BEGIN');
    for (const item of order) {
      await client.query(
        'UPDATE subjects SET order_index = $1 WHERE id = $2',
        [item.order_index, item.id]
      );
    }
    await client.query('COMMIT');
    res.json({ success: true, message: 'Order updated' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: err.message });
  } finally {
    client.release();
  }
};

exports.deleteSubject = async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM subjects WHERE id = $1', [req.params.id]
    );
    if (!rowCount) return res.status(404).json({ success: false, message: 'Subject not found' });
    res.json({ success: true, message: 'Subject deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── CONTENT — READ ───────────────────────────────────────────────────────────

exports.getSubjectContent = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT
         c.*,
         a.html_content
       FROM content c
       LEFT JOIN animations a ON a.id = c.animation_id
       WHERE c.topic_id = $1
       ORDER BY c.order_index ASC`,
      [req.params.topicId]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── CONTENT — NOTE UPLOAD ────────────────────────────────────────────────────
// POST /admin/subjects/:subjectId/content/note
// multipart/form-data: file (PDF), title, is_premium

exports.uploadNote = async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ success: false, message: 'No file uploaded' });

    const { title, is_premium, destination } = req.body;
    if (!title)
      return res.status(400).json({ success: false, message: 'title is required' });

    const targetDestination = ['shared', 'student', 'teacher'].includes(destination) ? destination : 'shared';
    const { buildCloudinaryPath } = require('../../utils/cloudinaryPathBuilder');
    const folder = await buildCloudinaryPath({
      topicId: req.params.topicId,
      contentType: 'notes',
      destination: targetDestination
    });

    const cloudinaryService = require('../../services/cloudinary.service');
    const result = await cloudinaryService.uploadImage(req.file.buffer, folder, {
      resource_type: 'raw',
      public_id: `${Date.now()}-${req.file.originalname.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_')}`,
      use_filename: false,
    });
    const file_url = result.url;

    const { rows: orderRows } = await db.query(
      `SELECT COALESCE(MAX(order_index), -1) + 1 AS next_order
       FROM content WHERE topic_id = $1`,
      [req.params.topicId]
    );

    const { rows } = await db.query(
      `INSERT INTO content
         (topic_id, title, content_type, file_url, is_premium, order_index, destination)
       VALUES ($1, $2, 'note', $3, $4, $5, $6)
       RETURNING *`,
      [req.params.topicId, title, file_url, is_premium === 'true', orderRows[0].next_order, targetDestination]
    );

    emailService.enqueueMaterialNotification(rows[0]).catch(() => {});

    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('[uploadNote]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── CONTENT — NOTE REPLACE ───────────────────────────────────────────────────
// PUT /admin/content/:id/note
// multipart/form-data: file (PDF, optional), title (optional), is_premium (optional)

exports.replaceNote = async (req, res) => {
  try {
    const { title, is_premium } = req.body;

    const { rows: existing } = await db.query(
      `SELECT file_url FROM content WHERE id = $1 AND content_type = 'note'`,
      [req.params.id]
    );

    if (!existing[0])
      return res.status(404).json({ success: false, message: 'Note not found' });

    let file_url = existing[0].file_url;

    if (req.file) {
      const cloudinaryService = require('../../services/cloudinary.service');
      const result = await cloudinaryService.uploadImage(req.file.buffer, 'mentara-labs/notes', {
        resource_type: 'raw',
        public_id: `${Date.now()}-${req.file.originalname.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_')}`,
        use_filename: false,
      });
      file_url = result.url;

      // Clean up the old note file on Cloudinary
      if (existing[0].file_url && existing[0].file_url.includes('cloudinary')) {
        const match = existing[0].file_url.match(/\/upload\/(?:v\d+\/)?([^\s?]+)$/);
        if (match) {
          cloudinaryService.deleteImage(match[1], { resource_type: 'raw' }).catch(() => {});
        }
      }
    }

    const { rows } = await db.query(
      `UPDATE content
       SET title      = COALESCE($1, title),
           file_url   = $2,
           is_premium = COALESCE($3, is_premium)
       WHERE id = $4
       RETURNING *`,
      [title ?? null, file_url, is_premium !== undefined ? is_premium === 'true' : null, req.params.id]
    );

    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── CONTENT — WORKSHEET UPLOAD ───────────────────────────────────────────────
// POST /admin/subjects/:subjectId/content/worksheet
// multipart/form-data: file (image — jpg/png/webp), title, is_premium

exports.uploadWorksheet = async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ success: false, message: 'No file uploaded' });

    const { title, is_premium, destination } = req.body;
    if (!title)
      return res.status(400).json({ success: false, message: 'title is required' });

    const targetDestination = ['shared', 'student', 'teacher'].includes(destination) ? destination : 'shared';
    const { buildCloudinaryPath } = require('../../utils/cloudinaryPathBuilder');
    const folder = await buildCloudinaryPath({
      topicId: req.params.topicId,
      contentType: 'worksheets',
      destination: targetDestination
    });

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(req.file.mimetype))
      return res.status(400).json({ success: false, message: 'Only JPG, PNG, or WebP images are accepted' });

    const cloudinaryService = require('../../services/cloudinary.service');
    const result = await cloudinaryService.uploadImage(req.file.buffer, folder, {
      resource_type: 'image',
      public_id: `${Date.now()}-${req.file.originalname.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_')}`,
      use_filename: false,
    });
    const file_url = result.url;

    const { rows: orderRows } = await db.query(
      `SELECT COALESCE(MAX(order_index), -1) + 1 AS next_order
       FROM content WHERE topic_id = $1`,
      [req.params.topicId]
    );

    const { rows } = await db.query(
      `INSERT INTO content
         (topic_id, title, content_type, file_url, is_premium, order_index, destination)
       VALUES ($1, $2, 'worksheet', $3, $4, $5, $6)
       RETURNING *`,
      [req.params.topicId, title, file_url, is_premium === 'true', orderRows[0].next_order, targetDestination]
    );

    emailService.enqueueMaterialNotification(rows[0]).catch(() => {});

    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('[uploadWorksheet]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── CONTENT — WORKSHEET REPLACE ─────────────────────────────────────────────
// PUT /admin/content/:id/worksheet
// multipart/form-data: file (image, optional), title (optional), is_premium (optional)

exports.replaceWorksheet = async (req, res) => {
  try {
    const { title, is_premium } = req.body;

    const { rows: existing } = await db.query(
      `SELECT file_url FROM content WHERE id = $1 AND content_type = 'worksheet'`,
      [req.params.id]
    );

    if (!existing[0])
      return res.status(404).json({ success: false, message: 'Worksheet not found' });

    let file_url = existing[0].file_url;

    if (req.file) {
      const allowed = ['image/jpeg', 'image/png', 'image/webp'];
      if (!allowed.includes(req.file.mimetype))
        return res.status(400).json({ success: false, message: 'Only JPG, PNG, or WebP images are accepted' });

      const cloudinaryService = require('../../services/cloudinary.service');
      const result = await cloudinaryService.uploadImage(req.file.buffer, 'mentara-labs/worksheets', {
        resource_type: 'image',
        public_id: `${Date.now()}-${req.file.originalname.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_')}`,
        use_filename: false,
      });
      file_url = result.url;

      // Clean up the old worksheet file on Cloudinary
      if (existing[0].file_url && existing[0].file_url.includes('cloudinary')) {
        const match = existing[0].file_url.match(/\/upload\/(?:v\d+\/)?([^\s?.]+)(?:\.[a-z0-9]+)?$/i);
        if (match) {
          cloudinaryService.deleteImage(match[1]).catch(() => {});
        }
      }
    }

    const { rows } = await db.query(
      `UPDATE content
       SET title      = COALESCE($1, title),
           file_url   = $2,
           is_premium = COALESCE($3, is_premium)
       WHERE id = $4
       RETURNING *`,
      [title ?? null, file_url, is_premium !== undefined ? is_premium === 'true' : null, req.params.id]
    );

    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── CONTENT — DIRECT VIDEO UPLOAD (Cloudinary) ──────────────────────────────────
// POST /admin/topics/:topicId/content/video
// multipart/form-data: file (video), title, is_premium, destination

exports.uploadVideoFile = async (req, res) => {
  try {
    const { title, is_premium, destination } = req.body;
    if (!req.file)
      return res.status(400).json({ success: false, message: 'Video file is required' });
    if (!title)
      return res.status(400).json({ success: false, message: 'title is required' });

    const targetDestination = ['shared', 'student', 'teacher'].includes(destination) ? destination : 'shared';
    const { buildCloudinaryPath } = require('../../utils/cloudinaryPathBuilder');
    const folder = await buildCloudinaryPath({
      topicId: req.params.topicId,
      contentType: 'videos',
      destination: targetDestination
    });

    const cloudinaryService = require('../../services/cloudinary.service');
    const result = await cloudinaryService.uploadVideo(req.file.buffer, folder, {
      resource_type: 'video',
      public_id: `${Date.now()}-${req.file.originalname.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_')}`,
      use_filename: false,
    });
    const file_url = result.url;

    const { rows: orderRows } = await db.query(
      `SELECT COALESCE(MAX(order_index), -1) + 1 AS next_order
       FROM content WHERE topic_id = $1`,
      [req.params.topicId]
    );

    const { rows } = await db.query(
      `INSERT INTO content
         (topic_id, title, content_type, file_url, is_premium, order_index, destination)
       VALUES ($1, $2, 'video', $3, $4, $5, $6)
       RETURNING *`,
      [req.params.topicId, title, file_url, is_premium === 'true' || is_premium === true, orderRows[0].next_order, targetDestination]
    );

    emailService.enqueueMaterialNotification(rows[0]).catch(() => {});

    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('[uploadVideoFile]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── CONTENT — MUX DIRECT UPLOAD (step 1) ────────────────────────────────────
// POST /admin/topics/:topicId/content/video/upload-url
// Body: { title, is_premium }

exports.createMuxUpload = async (req, res) => {
  try {
    const { title, is_premium, destination } = req.body;
    if (!title)
      return res.status(400).json({ success: false, message: 'title is required' });

    const targetDestination = ['shared', 'student', 'teacher'].includes(destination) ? destination : 'shared';

    const muxService = require('../../services/mux.service');
    const { uploadUrl, uploadId } = await muxService.createUploadUrl();

    const { rows: orderRows } = await db.query(
      `SELECT COALESCE(MAX(order_index), -1) + 1 AS next_order
       FROM content WHERE topic_id = $1`,
      [req.params.topicId]
    );

    const { rows } = await db.query(
      `INSERT INTO content
         (topic_id, title, content_type, mux_upload_id, is_premium, order_index, destination)
       VALUES ($1, $2, 'video', $3, $4, $5, $6)
       RETURNING *`,
      [req.params.topicId, title, uploadId, is_premium === 'true' || is_premium === true, orderRows[0].next_order, targetDestination]
    );

    res.status(201).json({
      success: true,
      uploadUrl,
      uploadId,
      content_id: rows[0].id,
    });
  } catch (err) {
    console.error('[createMuxUpload]', err.message);
    return res.status(422).json({
      success: false,
      useFallback: true,
      message: 'Mux service is unconfigured or unavailable. Switching to direct video upload...',
    });
  }
};

// ─── CONTENT — MUX CONFIRM (step 2) ──────────────────────────────────────────
// POST /admin/content/:id/video/confirm
// Body: { upload_id }

exports.confirmMuxUpload = async (req, res) => {
  try {
    const { upload_id } = req.body;
    if (!upload_id)
      return res.status(400).json({ success: false, message: 'upload_id is required' });

    const muxClient = require('../../config/mux');

    let assetId;
    for (let attempt = 0; attempt < 10; attempt++) {
      const upload = await muxClient.video.uploads.retrieve(upload_id);
      if (upload.asset_id) { assetId = upload.asset_id; break; }
      await new Promise((r) => setTimeout(r, 3000));
    }

    if (!assetId)
      return res.status(202).json({
        success: false,
        processing: true,
        message: 'Mux is still processing. Try confirming again in a few seconds.',
      });

    const asset = await muxClient.video.assets.retrieve(assetId);
    const playbackId = asset.playback_ids?.[0]?.id;

    if (!playbackId)
      return res.status(202).json({
        success: false,
        processing: true,
        message: 'Asset is still being prepared. Try confirming again shortly.',
      });

    const { rows } = await db.query(
      `UPDATE content
       SET mux_asset_id    = $1,
           mux_playback_id = $2
       WHERE id = $3
       RETURNING *`,
      [assetId, playbackId, req.params.id]
    );

    if (!rows[0])
      return res.status(404).json({ success: false, message: 'Content row not found' });

    emailService.enqueueMaterialNotification(rows[0]).catch(() => {});

    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── CONTENT — GENERIC ADD (animations only) ──────────────────────────────────
// POST /admin/subjects/:subjectId/content
// For notes use /content/note, for videos use /content/video/upload-url,
// for worksheets use /content/worksheet.

exports.addContent = async (req, res) => {
  try {
    const { title, content_type, animation_id, is_premium, destination, target_tab } = req.body;
    const topic_id = req.params.topicId;

    if (content_type !== 'animation') {
      const hint =
        content_type === 'note'
          ? 'POST /api/admin/topics/:topicId/content/note'
          : content_type === 'video'
            ? 'POST /api/admin/topics/:topicId/content/video/upload-url'
            : content_type === 'worksheet'
              ? 'POST /api/admin/topics/:topicId/content/worksheet'
              : 'the dedicated note/video/worksheet upload endpoints';
      return res.status(400).json({
        success: false,
        message: `Use ${hint} for ${content_type || 'this content type'} uploads.`,
      });
    }

    if (!title)
      return res.status(400).json({ success: false, message: 'title is required' });
    if (!animation_id)
      return res.status(400).json({ success: false, message: 'animation_id is required' });

    const targetDestination = ['shared', 'student', 'teacher'].includes(destination) ? destination : 'shared';
    const assignedTab = (target_tab === 'notes' || target_tab === 'study_adventure') ? 'notes' : 'simulators';

    const { rows: orderRows } = await db.query(
      `SELECT COALESCE(MAX(order_index), -1) + 1 AS next_order
       FROM content WHERE topic_id = $1`,
      [topic_id]
    );
    const { rows } = await db.query(
      `INSERT INTO content
         (topic_id, title, content_type, animation_id, is_premium, order_index, destination, target_tab)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [topic_id, title, content_type, animation_id, is_premium, orderRows[0].next_order, targetDestination, assignedTab]
    );

    // Sync animations.target_tab to match content.target_tab so both tables stay consistent.
    // This prevents the student dashboard fallback query from using a stale animations.target_tab.
    if (animation_id) {
      await db.query(
        `UPDATE animations SET target_tab = $1 WHERE id = $2`,
        [assignedTab, animation_id]
      );
    }

    emailService.enqueueMaterialNotification(rows[0]).catch(() => {});

    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── CONTENT — GENERIC UPDATE ─────────────────────────────────────────────────

exports.updateContent = async (req, res) => {
  try {
    const { title, is_premium, order_index, target_tab } = req.body;
    let query = 'UPDATE content SET ';
    const updates = [];
    const params = [];

    if (title !== undefined) {
      params.push(title);
      updates.push(`title = $${params.length}`);
    }
    if (is_premium !== undefined) {
      params.push(is_premium);
      updates.push(`is_premium = $${params.length}`);
    }
    if (order_index !== undefined) {
      params.push(order_index);
      updates.push(`order_index = $${params.length}`);
    }

    let assignedTab;
    if (target_tab !== undefined) {
      assignedTab = (target_tab === 'notes' || target_tab === 'study_adventure') ? 'notes' : 'simulators';
      params.push(assignedTab);
      updates.push(`target_tab = $${params.length}`);
    }

    if (updates.length === 0) {
      const { rows } = await db.query('SELECT * FROM content WHERE id = $1', [req.params.id]);
      return res.json({ success: true, data: rows[0] });
    }

    params.push(req.params.id);
    query += updates.join(', ') + ` WHERE id = $${params.length} RETURNING *`;

    const { rows } = await db.query(query, params);
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Content not found' });

    // Sync animations.target_tab whenever content.target_tab changes.
    // This keeps both tables consistent and prevents the student dashboard from
    // picking up a stale target_tab from the animations table via the fallback query.
    if (assignedTab !== undefined && rows[0].animation_id) {
      await db.query(
        `UPDATE animations SET target_tab = $1 WHERE id = $2`,
        [assignedTab, rows[0].animation_id]
      );
    }

    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


// ─── CONTENT — DELETE ─────────────────────────────────────────────────────────

const cleanupContentStorage = async (item) => {
  if (!item) return;

  if (item.content_type === 'note' && item.file_url) {
    try {
      if (item.file_url.includes('cloudinary')) {
        const match = item.file_url.match(/\/upload\/(?:v\d+\/)?([^\s?]+)$/);
        if (match) {
          const cloudinaryService = require('../../services/cloudinary.service');
          await cloudinaryService.deleteImage(match[1], { resource_type: 'raw' });
        }
      } else {
        const b2Service = require('../../services/b2.service');
        const key = new URL(item.file_url).pathname.slice(1);
        await b2Service.deleteFile(key);
      }
    } catch (_) { /* Non-fatal */ }
  }

  if (item.content_type === 'worksheet' && item.file_url) {
    try {
      if (item.file_url.includes('cloudinary')) {
        const match = item.file_url.match(/\/upload\/(?:v\d+\/)?([^\s?.]+)(?:\.[a-z0-9]+)?$/i);
        if (match) {
          const cloudinaryService = require('../../services/cloudinary.service');
          await cloudinaryService.deleteImage(match[1]);
        }
      }
    } catch (_) { /* Non-fatal */ }
  }

  if (item.content_type === 'video' && item.mux_asset_id) {
    try {
      const muxService = require('../../services/mux.service');
      await muxService.deleteAsset(item.mux_asset_id);
    } catch (_) { /* Non-fatal */ }
  }
};

exports.deleteContent = async (req, res) => {
  try {
    const { rows: existing } = await db.query(
      `SELECT content_type, file_url, mux_asset_id FROM content WHERE id = $1`,
      [req.params.id]
    );

    await cleanupContentStorage(existing[0]);

    const { rowCount } = await db.query(
      'DELETE FROM content WHERE id = $1', [req.params.id]
    );
    if (!rowCount) return res.status(404).json({ success: false, message: 'Content not found' });
    res.json({ success: true, message: 'Content deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.bulkDeleteContent = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'ids must be a non-empty array' });
    }

    const uniqueIds = [...new Set(ids.filter(Boolean))];
    if (uniqueIds.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid content IDs provided' });
    }

    const { rows: existing } = await db.query(
      `SELECT id, content_type, file_url, mux_asset_id FROM content WHERE id = ANY($1)`,
      [uniqueIds]
    );

    if (existing.length > 0) {
      await Promise.allSettled(existing.map((item) => cleanupContentStorage(item)));
    }

    const { rowCount } = await db.query(
      'DELETE FROM content WHERE id = ANY($1)',
      [uniqueIds]
    );

    res.json({
      success: true,
      deletedCount: rowCount,
      message: `${rowCount} material${rowCount === 1 ? '' : 's'} deleted`,
    });
  } catch (err) {
    console.error('bulkDeleteContent error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── CONTENT — REORDER ───────────────────────────────────────────────────────
// PUT /admin/topics/:topicId/content/reorder
// Body: { order: [ { id: '...', order_index: 0 }, ... ] }

exports.reorderContent = async (req, res) => {
  const client = await db.pool.connect();
  try {
    const { order } = req.body;
    const { topicId } = req.params;

    if (!Array.isArray(order)) {
      return res.status(400).json({ success: false, message: 'order must be an array' });
    }

    await client.query('BEGIN');
    for (const item of order) {
      if (item && item.id !== undefined && item.order_index !== undefined) {
        await client.query(
          'UPDATE content SET order_index = $1 WHERE id = $2 AND topic_id = $3',
          [item.order_index, item.id, topicId]
        );
      }
    }
    await client.query('COMMIT');
    res.json({ success: true, message: 'Content sequence updated successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: err.message });
  } finally {
    client.release();
  }
};