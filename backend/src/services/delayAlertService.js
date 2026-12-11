const OnboardingTask = require('../models/OnboardingTask');

async function getOverdueAndDelayAlerts() {
  const now = new Date();
  const tasks = await OnboardingTask.find({ status: { $ne: 'COMPLETED' } })
    .populate('employee', 'name email department jobRole')
    .sort({ dueDate: 1 })
    .lean();

  const alerts = [];

  for (const task of tasks) {
    const due = new Date(task.dueDate);
    const msDiff = now - due;
    const daysOverdue = Math.floor(msDiff / (1000 * 60 * 60 * 24));
    const ageDays = Math.floor((now - new Date(task.createdAt)) / (1000 * 60 * 60 * 24));

    if (daysOverdue > 0) {
      alerts.push({
        taskId: task._id,
        severity: daysOverdue >= 3 ? 'HIGH' : 'MEDIUM',
        reason: `Overdue by ${daysOverdue} day(s)`,
        daysOverdue,
        taskTitle: task.title,
        status: task.status,
        dueDate: task.dueDate,
        employee: task.employee,
      });
    } else if (task.status === 'PENDING' && ageDays >= 5) {
      alerts.push({
        taskId: task._id,
        severity: 'LOW',
        reason: `Pending for ${ageDays} days without progress`,
        daysOverdue: 0,
        taskTitle: task.title,
        status: task.status,
        dueDate: task.dueDate,
        employee: task.employee,
      });
    }
  }

  return {
    totalAlerts: alerts.length,
    highSeverityCount: alerts.filter((a) => a.severity === 'HIGH').length,
    alerts,
  };
}

module.exports = { getOverdueAndDelayAlerts };
