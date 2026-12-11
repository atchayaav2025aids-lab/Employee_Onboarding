const User = require('../models/User');
const OnboardingTask = require('../models/OnboardingTask');
const { getOverdueAndDelayAlerts } = require('../services/delayAlertService');

const getDashboardAnalytics = async (req, res, next) => {
  try {
    if (req.user.role === 'EMPLOYEE') {
      const tasks = await OnboardingTask.find({ employee: req.user._id }).lean();
      const now = new Date();
      const total = tasks.length;
      const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
      const pending = tasks.filter((t) => t.status === 'PENDING').length;
      const inProgress = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
      const overdue = tasks.filter((t) => t.status !== 'COMPLETED' && new Date(t.dueDate) < now).length;
      const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;

      return res.status(200).json({
        role: 'EMPLOYEE',
        summary: { total, completed, pending, inProgress, overdue, completionPercentage },
      });
    }

    // HR / ADMIN analytics
    const employees = await User.find({ role: 'EMPLOYEE' }).lean();
    const tasks = await OnboardingTask.find().populate('employee', 'department').lean();
    const now = new Date();

    const totalEmployees = employees.length;
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
    const overdueTasks = tasks.filter((t) => t.status !== 'COMPLETED' && new Date(t.dueDate) < now).length;
    const overallCompletion = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Department-wise progress
    const deptMap = new Map();
    for (const emp of employees) {
      const dept = emp.department || 'General';
      if (!deptMap.has(dept)) {
        deptMap.set(dept, { department: dept, employees: 0, totalTasks: 0, completedTasks: 0 });
      }
      deptMap.get(dept).employees += 1;
    }

    for (const t of tasks) {
      const dept = t.employee?.department || 'General';
      if (!deptMap.has(dept)) {
        deptMap.set(dept, { department: dept, employees: 0, totalTasks: 0, completedTasks: 0 });
      }
      const entry = deptMap.get(dept);
      entry.totalTasks += 1;
      if (t.status === 'COMPLETED') entry.completedTasks += 1;
    }

    const departmentProgress = Array.from(deptMap.values()).map((d) => ({
      ...d,
      completionPercentage: d.totalTasks > 0 ? Math.round((d.completedTasks / d.totalTasks) * 100) : 0,
    }));

    return res.status(200).json({
      role: req.user.role,
      summary: {
        totalEmployees,
        totalTasks,
        completedTasks,
        overdueTasks,
        overallCompletion,
      },
      departmentProgress,
    });
  } catch (err) {
    next(err);
  }
};

const getDelayAlerts = async (req, res, next) => {
  try {
    const data = await getOverdueAndDelayAlerts();
    return res.status(200).json(data);
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboardAnalytics, getDelayAlerts };
