const OnboardingTask = require('../models/OnboardingTask');
const User = require('../models/User');
const { generatePersonalizedTasks } = require('../services/taskTemplateService');
const cache = require('../config/redis');

const createTask = async (req, res, next) => {
  try {
    const { employeeId, title, description, category, dueDate } = req.body;
    if (!employeeId || !title) {
      return res.status(400).json({ message: 'employeeId and title are required' });
    }

    const employee = await User.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ message: 'Target employee not found' });
    }

    const defaultDue = new Date();
    defaultDue.setDate(defaultDue.getDate() + 5);

    const task = await OnboardingTask.create({
      employee: employee._id,
      assignedBy: req.user._id,
      title,
      description: description || '',
      category: category || 'General',
      status: 'PENDING',
      dueDate: dueDate ? new Date(dueDate) : defaultDue,
    });

    await cache.delByPrefix('dashboard:');
    return res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
};

const assignSmartChecklist = async (req, res, next) => {
  try {
    const { employeeId } = req.params;
    const employee = await User.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const taskDocs = generatePersonalizedTasks({
      department: employee.department,
      jobRole: employee.jobRole,
      employeeId: employee._id,
      assignedBy: req.user._id,
    });

    const created = await OnboardingTask.insertMany(taskDocs);
    await cache.delByPrefix('dashboard:');

    return res.status(201).json({
      message: `Assigned ${created.length} personalized tasks for ${employee.department} - ${employee.jobRole}`,
      tasks: created,
    });
  } catch (err) {
    next(err);
  }
};

const getTasks = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'EMPLOYEE') {
      filter.employee = req.user._id;
    } else if (req.query.employeeId) {
      filter.employee = req.query.employeeId;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const tasks = await OnboardingTask.find(filter)
      .populate('employee', 'name email department jobRole')
      .sort({ dueDate: 1 })
      .lean();

    const now = new Date();
    const formatted = tasks.map((t) => ({
      ...t,
      isOverdue: t.status !== 'COMPLETED' && new Date(t.dueDate) < now,
    }));

    const total = formatted.length;
    const completed = formatted.filter((t) => t.status === 'COMPLETED').length;
    const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    return res.status(200).json({
      tasks: formatted,
      summary: {
        total,
        completed,
        pending: formatted.filter((t) => t.status === 'PENDING').length,
        inProgress: formatted.filter((t) => t.status === 'IN_PROGRESS').length,
        overdue: formatted.filter((t) => t.isOverdue).length,
        completionPercentage,
      },
    });
  } catch (err) {
    next(err);
  }
};

const updateTaskStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['PENDING', 'IN_PROGRESS', 'COMPLETED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    const task = await OnboardingTask.findById(id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (req.user.role === 'EMPLOYEE' && String(task.employee) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Cannot update another employee’s task' });
    }

    task.status = status;
    task.completedAt = status === 'COMPLETED' ? new Date() : null;
    await task.save();

    await cache.delByPrefix('dashboard:');
    return res.status(200).json({ task });
  } catch (err) {
    next(err);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const task = await OnboardingTask.findByIdAndDelete(id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    await cache.delByPrefix('dashboard:');
    return res.status(200).json({ message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { createTask, assignSmartChecklist, getTasks, updateTaskStatus, deleteTask };
