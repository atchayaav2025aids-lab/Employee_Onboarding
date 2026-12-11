const express = require('express');
const {
  createTask,
  assignSmartChecklist,
  getTasks,
  updateTaskStatus,
  deleteTask,
} = require('../controllers/taskController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/', getTasks);
router.post('/', authorize('HR', 'ADMIN'), createTask);
router.post('/assign-smart/:employeeId', authorize('HR', 'ADMIN'), assignSmartChecklist);
router.patch('/:id/status', updateTaskStatus);
router.delete('/:id', authorize('HR', 'ADMIN'), deleteTask);

module.exports = router;
