const pdfParse = require('pdf-parse');
const HandbookChunk = require('../models/HandbookChunk');
const QuizAttempt = require('../models/QuizAttempt');
const {
  ingestHandbook,
  askHandbookAssistant,
  generateHandbookQuiz,
  recommendLearningResources,
} = require('../services/aiService');

const uploadHandbook = async (req, res, next) => {
  try {
    let textContent = req.body.text || '';
    let title = req.body.title || 'Company Handbook';
    const department = req.body.department || 'All';

    if (req.file) {
      if (!req.body.title) {
        title = req.file.originalname.replace(/\.[^/.]+$/, '');
      }
      if (req.file.mimetype === 'application/pdf' || req.file.originalname.toLowerCase().endsWith('.pdf')) {
        const parsed = await pdfParse(req.file.buffer);
        textContent = parsed.text || '';
      } else {
        textContent = req.file.buffer.toString('utf-8');
      }
    }

    if (!textContent || !textContent.trim()) {
      return res.status(400).json({ message: 'Provide handbook text or upload a non-empty PDF/TXT file' });
    }

    const result = await ingestHandbook({
      title,
      department,
      text: textContent,
      uploadedBy: req.user._id,
    });

    return res.status(201).json({
      message: 'Handbook indexed for RAG search',
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

const listHandbooks = async (req, res, next) => {
  try {
    const docs = await HandbookChunk.aggregate([
      {
        $group: {
          _id: '$sourceTitle',
          department: { $first: '$department' },
          chunks: { $sum: 1 },
          updatedAt: { $max: '$updatedAt' },
        },
      },
      { $sort: { updatedAt: -1 } },
    ]);

    return res.status(200).json({
      handbooks: docs.map((d) => ({
        title: d._id,
        department: d.department,
        chunks: d.chunks,
        updatedAt: d.updatedAt,
      })),
    });
  } catch (err) {
    next(err);
  }
};

const queryAssistant = async (req, res, next) => {
  try {
    const { question } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ message: 'Question is required' });
    }
    const result = await askHandbookAssistant(question.trim());
    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

const createQuiz = async (req, res, next) => {
  try {
    const { sourceTitle, numQuestions = 4 } = req.body;
    const questions = await generateHandbookQuiz(sourceTitle, Number(numQuestions) || 4);
    return res.status(200).json({
      sourceTitle: sourceTitle || 'Company Handbook',
      questions,
    });
  } catch (err) {
    next(err);
  }
};

const submitQuiz = async (req, res, next) => {
  try {
    const { sourceTitle = 'Company Handbook', questions = [] } = req.body;
    let score = 0;
    const evaluated = questions.map((q) => {
      const isCorrect = q.userAnswer && q.userAnswer === q.correctAnswer;
      if (isCorrect) score++;
      return {
        question: q.question,
        options: q.options || [],
        correctAnswer: q.correctAnswer,
        userAnswer: q.userAnswer || '',
        sourceCitation: q.sourceCitation || sourceTitle,
      };
    });

    const attempt = await QuizAttempt.create({
      employee: req.user._id,
      sourceTitle,
      questions: evaluated,
      score,
      total: evaluated.length,
    });

    return res.status(201).json({ attempt });
  } catch (err) {
    next(err);
  }
};

const getLearningRecommendations = async (req, res, next) => {
  try {
    const recommendations = await recommendLearningResources({
      department: req.user.department,
      jobRole: req.user.jobRole,
      skills: req.user.skills,
    });
    return res.status(200).json({
      profile: {
        department: req.user.department,
        jobRole: req.user.jobRole,
        skills: req.user.skills,
      },
      recommendations,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  uploadHandbook,
  listHandbooks,
  queryAssistant,
  createQuiz,
  submitQuiz,
  getLearningRecommendations,
};
