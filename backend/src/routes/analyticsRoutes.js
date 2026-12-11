const express = require('express');
const { getDashboardAnalytics, getDelayAlerts } = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { cacheResponse } = require('../middleware/cacheMiddleware');

const router = express.Router();

router.use(protect);
router.get('/dashboard', cacheResponse('dashboard:', 90), getDashboardAnalytics);
router.get('/alerts', authorize('HR', 'ADMIN'), getDelayAlerts);

module.exports = router;
