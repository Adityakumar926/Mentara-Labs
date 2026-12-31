import api from './client';

// ── AUTH ──────────────────────────────────────────────────────────────────────
export const authApi = {
  register:     (data)  => api.post('/auth/register', data),
  login:        (data)  => api.post('/auth/login', data),
  googleLogin:  (data)  => api.post('/auth/google', data),
  logout:       ()      => api.post('/auth/logout'),
  me:           ()      => api.get('/auth/me'),
  onboard:      (data)  => api.post('/auth/onboarding', data),
  refreshToken: (token) => api.post('/auth/refresh-token', { refreshToken: token }),
};

// ── ADMIN ─────────────────────────────────────────────────────────────────────
export const adminApi = {
  // Dashboard
  getDashboard:    ()       => api.get('/admin/dashboard'),
  getExamAttempts: (params) => api.get('/admin/exam-attempts', { params }),

  // Curriculums
  getCurriculums:   ()         => api.get('/admin/curriculums'),
  getHierarchy:     ()         => api.get('/admin/hierarchy'),
  getCurriculum:    (id)       => api.get(`/admin/curriculums/${id}`),
  createCurriculum: (data)     => api.post('/admin/curriculums', data),
  updateCurriculum: (id, data) => api.put(`/admin/curriculums/${id}`, data),
  deleteCurriculum: (id)       => api.delete(`/admin/curriculums/${id}`),

  // Classes
  getClasses:       (currId)   => api.get(`/admin/curriculums/${currId}/classes`),
  getClass:         (id)       => api.get(`/admin/classes/${id}`),
  createClass:      (currId, data) => api.post(`/admin/curriculums/${currId}/classes`, data),
  updateClass:      (id, data) => api.put(`/admin/classes/${id}`, data),
  deleteClass:      (id)       => api.delete(`/admin/classes/${id}`),

  // Subjects
  getSubjects:     ()                  => api.get('/admin/subjects'),
  createSubject:   (classId, data)     => api.post(`/admin/classes/${classId}/subjects`, data),
  updateSubject:   (id, data)          => api.put(`/admin/subjects/${id}`, data),
  deleteSubject:   (id)                => api.delete(`/admin/subjects/${id}`),
  reorderSubjects: (classId, order)    => api.put(`/admin/classes/${classId}/subjects/reorder`, { order }),

  // Topics
  getTopics:       (subId)   => api.get(`/admin/subjects/${subId}/topics`),
  getTopic:         (id)      => api.get(`/admin/topics/${id}`),
  createTopic:      (subId, data) => api.post(`/admin/subjects/${subId}/topics`, data),
  updateTopic:      (id, data) => api.put(`/admin/topics/${id}`, data),
  deleteTopic:      (id)       => api.delete(`/admin/topics/${id}`),
  reorderTopics:    (subId, order) => api.put(`/admin/subjects/${subId}/topics/reorder`, { order }),

  // Content
  getSubjectContent: (topicId)       => api.get(`/admin/topics/${topicId}/content`),
  addContent:        (topicId, data) => api.post(`/admin/topics/${topicId}/content`, data),
  updateContent:     (id, data)        => api.put(`/admin/content/${id}`, data),
  deleteContent:     (id)              => api.delete(`/admin/content/${id}`),
  bulkDeleteContent: (ids)             => api.post('/admin/content/bulk-delete', { ids }),
  reorderContent:    (topicId, order)  => api.put(`/admin/topics/${topicId}/content/reorder`, { order }),

  // Content — Notes (PDF upload to Cloudinary)
  uploadNote:  (topicId, formData) => api.post(`/admin/topics/${topicId}/content/note`, formData),
  replaceNote: (contentId, formData) => api.put(`/admin/content/${contentId}/note`, formData),

  // Content — Worksheets (image upload to Cloudinary)
  uploadWorksheet:  (topicId, formData) => api.post(`/admin/topics/${topicId}/content/worksheet`, formData),
  replaceWorksheet: (contentId, formData) => api.put(`/admin/content/${contentId}/worksheet`, formData),

  // Content — Videos (Direct upload & Mux flow)
  uploadVideo:      (topicId, formData, onUploadProgress) => api.post(`/admin/topics/${topicId}/content/video`, formData, { headers: { 'Content-Type': 'multipart/form-data' }, onUploadProgress }),
  createMuxUpload:  (topicId, data) => api.post(`/admin/topics/${topicId}/content/video/upload-url`, data),
  confirmMuxUpload: (contentId, data) => api.post(`/admin/content/${contentId}/video/confirm`, data),

  // Questions
  getQuestions:          (params)   => api.get('/admin/questions', { params }),
  createQuestion:        (data)     => api.post('/admin/questions', data),
  updateQuestion:        (id, data) => api.put(`/admin/questions/${id}`, data),
  deleteQuestion:        (id)       => api.delete(`/admin/questions/${id}`),
  toggleQuestionStar:    (id)       => api.patch(`/admin/questions/${id}/star`),
  toggleQuestionPremium: (id)       => api.patch(`/admin/questions/${id}/premium`),
  uploadQuestionImage:   (file)     => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/admin/questions/image', fd);
  },
  uploadQuestionAudio:   (file)     => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/admin/questions/audio', fd);
  },
  bulkUploadQuestions: (formData, onUploadProgress) => {
    return api.post('/admin/questions/bulk-upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
  },

  // Question Generator (RAG + AI)
  uploadRagDocument: (formData) => api.post('/admin/question-generator/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 }),
  getRagDocuments:   ()         => api.get('/admin/question-generator/documents'),
  deleteRagDocument: (id)       => api.delete(`/admin/question-generator/documents/${id}`),
  generateQuestions: (data)     => api.post('/admin/question-generator/generate', data, { timeout: 120000 }),
  saveBulkQuestions: (data)     => api.post('/admin/question-generator/save-bulk', data, { timeout: 120000 }),

  // Exams
  getExams:           (params)   => api.get('/admin/exams', { params }),
  getExam:            (id)       => api.get(`/admin/exams/${id}`),
  createExam:         (data)     => api.post('/admin/exams', data),
  updateExam:         (id, data) => api.put(`/admin/exams/${id}`, data),
  deleteExam:         (id)       => api.delete(`/admin/exams/${id}`),
  duplicateExam:      (id)       => api.post(`/admin/exams/${id}/duplicate`),
  addExamQuestions:    (id, data)  => api.post(`/admin/exams/${id}/questions`, data),
  removeExamQuestion:  (id, qId)   => api.delete(`/admin/exams/${id}/questions/${qId}`),
  reorderExamQuestions:(id, order) => api.put(`/admin/exams/${id}/questions/reorder`, { order }),
  scheduleExam:        (id, data)  => api.post(`/admin/exams/${id}/schedule`, data),
  goLiveExam:         (id)       => api.post(`/admin/exams/${id}/live`),
  endExam:            (id)       => api.post(`/admin/exams/${id}/end`),
  getExamResults:     (id)       => api.get(`/admin/exams/${id}/results`),
  getStudentResult:   (examId, studentId) => api.get(`/admin/exams/${examId}/results/${studentId}`),

  // Animations
  upsertAnimation:        (data)     => api.post('/admin/animations/upsert', data),
  getAnimations:          (params)   => api.get('/admin/animations', { params }),
  getAnimation:           (id)       => api.get(`/admin/animations/${id}`),
  createAnimation:        (data)     => api.post('/admin/animations', data),
  updateAnimation:        (id, data) => api.put(`/admin/animations/${id}`, data),
  deleteAnimation:        (id)       => api.delete(`/admin/animations/${id}`),
  toggleAnimationStar:    (id)       => api.patch(`/admin/animations/${id}/star`),
  toggleAnimationPremium: (id)       => api.patch(`/admin/animations/${id}/premium`),
  previewAnimation:       (id)       => api.get(`/admin/animations/${id}/preview`),


  // Students & Users
  getStudents:          (params)   => api.get('/admin/students', { params }),
  getStudentDetails:    (id)       => api.get(`/admin/students/${id}/details`),
  updateStudent:        (id, data) => api.patch(`/admin/students/${id}`, data),
  deleteStudent:        (id)       => api.delete(`/admin/students/${id}`),
  toggleStudentPremium: (id, data) => api.patch(`/admin/students/${id}/premium`, data),
  getAllClasses:        ()         => api.get('/admin/all-classes'),

  // Settings
  getSettings:          ()         => api.get('/admin/settings'),
  updateSetting:        (data)     => api.put('/admin/settings', data),
  getCertificates:      (params)   => api.get('/admin/certificates', { params }),

  // Email Marketing & Automation Studio
  getEmailStats:           ()         => api.get('/admin/email/stats'),
  getEmailSettings:        ()         => api.get('/admin/email/settings'),
  updateEmailSettings:     (data)     => api.put('/admin/email/settings', data),
  verifyEmailSmtp:         (data)     => api.post('/admin/email/verify-smtp', data),
  sendTestEmail:           (data)     => api.post('/admin/email/test', data),
  previewEmailAudience:    (filter)   => api.post('/admin/email/audience-preview', filter),
  renderEmailPreview:      (data)     => api.post('/admin/email/render-preview', data),
  generateAiEmailDraft:    (data)     => api.post('/admin/email/ai-draft', data),
  getEmailCampaigns:       ()         => api.get('/admin/email/campaigns'),
  getEmailCampaignLogs:    (id)       => api.get(`/admin/email/campaigns/${id}/logs`),
  sendEmailCampaign:       (data)     => api.post('/admin/email/campaigns/send', data),
  retryEmailCampaign:      (id)       => api.post(`/admin/email/campaigns/${id}/retry`),
  getEmailFestivals:       ()         => api.get('/admin/email/festivals'),
  createEmailFestival:     (data)     => api.post('/admin/email/festivals', data),
  updateEmailFestival:     (id, data) => api.put(`/admin/email/festivals/${id}`, data),
  deleteEmailFestival:     (id)       => api.delete(`/admin/email/festivals/${id}`),
  sendEmailFestivalNow:    (id)       => api.post(`/admin/email/festivals/${id}/send-now`),
  getEmailUnsubscribes:    ()         => api.get('/admin/email/unsubscribes'),
  removeEmailUnsubscribe:  (email)    => api.delete(`/admin/email/unsubscribes/${encodeURIComponent(email)}`),
};

// ── STUDENT ───────────────────────────────────────────────────────────────────
const isConfidentialIbdp = (name) => String(name || '').trim().toLowerCase().includes('ibdp');

export const studentApi = {

  getScheduledExams: () => api.get('/student/exams/scheduled'),
  getExploreContents: async () => {
    const res = await api.get('/student/explore');
    if (Array.isArray(res?.data?.data)) {
      res.data.data = res.data.data.filter(item => !isConfidentialIbdp(item.curriculum_name));
    }
    return res;
  },

  getLiveExams: () => api.get('/student/exams'),

  // Profile
  getProfile:     ()     => api.get('/student/profile'),
  updateProfile:  (data) => api.put('/student/profile', data),
  upgradePremium: ()     => api.post('/student/profile/upgrade-premium'),
  uploadAvatar:   (file) => {
    const fd = new FormData();
    fd.append('avatar', file);
    return api.post('/student/profile/avatar', fd);
  },
  changePassword: (data) => api.patch('/student/change-password', data),
  getProgress:    ()     => api.get('/student/progress'),

  // Streak & Activity
  logActivity: (data)   => api.post('/student/activity', data),
  getCalendar: (params) => api.get('/student/streak/calendar', { params }),
  getHeatmap:  (params) => api.get('/student/streak/heatmap', { params }),

  // Courses (Confidential IBDP curriculum is hidden from standard student/teacher views)
  getIbdpHierarchy:      ()          => api.get('/student/hierarchy'),
  getHierarchy:          async ()    => {
    const res = await api.get('/student/hierarchy');
    if (Array.isArray(res?.data?.data)) {
      res.data.data = res.data.data.filter(c => !isConfidentialIbdp(c.name));
    }
    return res;
  },
  getCurriculums:        async ()    => {
    const res = await api.get('/student/curriculums');
    if (Array.isArray(res?.data?.data)) {
      res.data.data = res.data.data.filter(c => !isConfidentialIbdp(c.name));
    }
    return res;
  },
  getAllCurriculums:     async ()    => {
    const res = await api.get('/student/all-curriculums');
    if (Array.isArray(res?.data?.data)) {
      res.data.data = res.data.data.filter(c => !isConfidentialIbdp(c.name));
    }
    return res;
  },
  getCurriculumClasses:  (currId)    => api.get(`/student/curriculums/${currId}/classes`),
  getCurriculumSubjects: async (currId, params) => {
    const res = await api.get(`/student/curriculums/${currId}/subjects`, { params });
    if ((!currId || currId === 'all' || currId === 'default' || currId === 'null') && Array.isArray(res?.data?.data)) {
      res.data.data = res.data.data.filter(s => !isConfidentialIbdp(s.curriculum_name));
    }
    return res;
  },
  getSubjectTopics:      (subjectId) => api.get(`/student/subjects/${subjectId}/topics`),
  getTopicContent:       (topicId)   => api.get(`/student/topics/${topicId}/content`),
  getNoteUrl:            (contentId) => api.get(`/student/content/${contentId}/note-url`),
  getVideoToken:         (contentId) => api.get(`/student/content/${contentId}/video-token`),
  getAnimation:          (animId)    => api.get(`/student/animations/${animId}`),
  // Worksheet — image URL is stored directly on the content row, no extra fetch needed.
  // The file_url is returned as part of getSubjectContent; this helper is kept for
  // premium-gate enforcement (mirrors the note-url pattern).
  getWorksheetUrl:       (contentId) => api.get(`/student/content/${contentId}/worksheet-url`),

  // Progress
  trackResource:         (data)      => api.post('/student/progress/resource', data),
  trackVideo:            (data)      => api.post('/student/progress/video', data),
  getProgressSummary:    ()          => api.get('/student/progress/summary'),

  // Questions
  getMyQuestions: (params) => api.get('/student/questions', { params }),

  // Notifications
  getNotifications:         (params) => api.get('/student/notifications', { params }),
  markNotificationRead:     (id)     => api.patch(`/student/notifications/${id}/read`),
  markAllNotificationsRead: ()       => api.patch('/student/notifications/read-all'),

  // Exams
  startExam:       (examId, data)               => api.post(`/student/exams/${examId}/start`, data),
  getExamQuestions:(examId)                     => api.get(`/student/exams/${examId}/questions`),
  saveAnswer:      (examId, submissionId, data) => api.post(`/student/exams/${examId}/submissions/${submissionId}/answers`, data),
  savePhotoAnswer: (examId, submissionId, questionId, file) => {
    const fd = new FormData();
    fd.append('question_id', questionId);
    fd.append('photo', file);
    return api.post(`/student/exams/${examId}/submissions/${submissionId}/answers/photo`, fd);
  },
  submitExam:   (examId, submissionId, data) => api.post(`/student/exams/${examId}/submissions/${submissionId}/submit`, data || {}),
  getMyResult:  (examId)               => api.get(`/student/exams/${examId}/result`),
  getAllResults: ()                     => api.get('/student/results'),

  // Settings
  getSettings:   ()                     => api.get('/student/settings'),
  getCertificates: ()                   => api.get('/student/certificates'),
};

// ── AI VOICE TUTOR ────────────────────────────────────────────────────────────
export const aiApi = {
  voiceTutor: (message, history, examContext) => api.post('/ai/voice-tutor', { message, history, examContext }),
};

// ── CLASSROOMS ────────────────────────────────────────────────────────────────
export const classroomApi = {
  // Public join landing info & verification
  getJoinInfo: (code) => api.get(`/classrooms/join-info/${code}`),
  verifyJoinEmail: (data) => api.post('/classrooms/verify-join-email', data),
  joinClassroom: (code, token) => api.post(`/classrooms/join/${code}${token ? `?token=${token}` : ''}`),

  // Teacher Classroom Management
  createClassroom: (data) => api.post('/classrooms', data),
  getClassrooms: () => api.get('/classrooms'),
  getClassroom: (id) => api.get(`/classrooms/${id}`),
  updateClassroom: (id, data) => api.put(`/classrooms/${id}`, data),
  archiveClassroom: (id) => api.post(`/classrooms/${id}/archive`),

  // Invitations & Members
  sendInvitation: (id, email) => api.post(`/classrooms/${id}/invitations`, { email }),
  removeStudent: (id, studentId) => api.delete(`/classrooms/${id}/students/${studentId}`),

  // Content Assignments (Teacher)
  assignExams: (id, data) => api.post(`/classrooms/${id}/exams`, data),
  unassignExam: (id, examId) => api.delete(`/classrooms/${id}/exams/${examId}`),
  assignMaterials: (id, data) => api.post(`/classrooms/${id}/materials`, data),
  unassignMaterial: (id, materialId) => api.delete(`/classrooms/${id}/materials/${materialId}`),
  createAssignment: (id, data) => api.post(`/classrooms/${id}/assignments`, data),
  createAnnouncement: (id, data) => api.post(`/classrooms/${id}/announcements`, data),

  // Isolated Student Endpoints
  getStudentClassrooms: () => api.get('/classrooms/student/list'),
  getStudentClassroomDetail: (id) => api.get(`/classrooms/student/${id}`),
  getStudentClassroomExams: (id) => api.get(`/classrooms/student/${id}/exams`),
  getStudentClassroomMaterials: (id) => api.get(`/classrooms/student/${id}/materials`),
  getStudentClassroomAssignments: (id) => api.get(`/classrooms/student/${id}/assignments`),
  getStudentClassroomAnnouncements: (id) => api.get(`/classrooms/student/${id}/announcements`),

  // Admin Settings
  getClassroomSettings: () => api.get('/admin/classroom-settings'),
  updateClassroomSettings: (data) => api.put('/admin/classroom-settings', data),
};

// ── DISCOVER YOUR THINKING STYLE (LEARNING COMPASS ASSESSMENT) ───────────────
export const assessmentApi = {
  submitAssessment: (payload) => api.post('/assessment/submit', payload),
  getHistory:       ()        => api.get('/assessment/history'),
  getMyResults:     ()        => api.get('/assessment/my-results'),
};

// ── USER FEEDBACK (LANDING PAGE + DASHBOARD + ADMIN INBOX) ──────────────────
export const feedbackApi = {
  submit:       (payload)     => api.post('/feedback', payload),
  listAdmin:    ()            => api.get('/feedback/admin'),
  updateStatus: (id, status)  => api.patch(`/feedback/admin/${id}/status`, { status }),
  deleteItem:   (id)          => api.delete(`/feedback/admin/${id}`),
  bulkDelete:   (ids)         => api.post('/feedback/admin/bulk-delete', { ids }),
};