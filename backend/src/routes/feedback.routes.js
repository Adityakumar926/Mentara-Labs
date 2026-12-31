const router = require('express').Router();
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const ctrl = require('../controllers/feedback.controller');

// Public or Authenticated user submission (Landing page footer + Dashboard)
router.post('/', ctrl.submitFeedback);

// Admin inbox endpoints
router.get('/admin', protect, authorize('admin'), ctrl.listFeedbackAdmin);
router.patch('/admin/:id/status', protect, authorize('admin'), ctrl.updateFeedbackStatus);
router.delete('/admin/:id', protect, authorize('admin'), ctrl.deleteFeedback);
router.post('/admin/bulk-delete', protect, authorize('admin'), ctrl.bulkDeleteFeedback);

module.exports = router;
