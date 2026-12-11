const express = require('express');
const multer = require('multer');
const {
  uploadHandbook,
  listHandbooks,
  queryAssistant,
  createQuiz,
  submitQuiz,
  getLearningRecommendations,
} = require('../controllers/aiController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.use(protect);
router.get('/handbooks', listHandbooks);
router.post('/handbooks', authorize('HR', 'ADMIN'), upload.single('file'), uploadHandbook);
router.post('/ask', queryAssistant);
router.post('/quiz/generate', createQuiz);
router.post('/quiz/submit', submitQuiz);
router.get('/recommendations', getLearningRecommendations);

module.exports = router;
