const User = require('../models/User');
const OnboardingTask = require('../models/OnboardingTask');
const { generatePersonalizedTasks } = require('../services/taskTemplateService');
const cache = require('../config/redis');

const listEmployees = async (req, res, next) => {
  try {
    const employees = await User.find({ role: 'EMPLOYEE' }).select('-password').sort({ createdAt: -1 }).lean();
    const tasks = await OnboardingTask.find().lean();

    const tasksByEmp = new Map();
    for (const t of tasks) {
      const key = String(t.employee);
      if (!tasksByEmp.has(key)) tasksByEmp.set(key, []);
      tasksByEmp.get(key).push(t);
    }

    const enriched = employees.map((emp) => {
      const empTasks = tasksByEmp.get(String(emp._id)) || [];
      const total = empTasks.length;
      const completed = empTasks.filter((t) => t.status === 'COMPLETED').length;
      const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;
      return {
        ...emp,
        totalTasks: total,
        completedTasks: completed,
        completionPercentage,
      };
    });

    return res.status(200).json({ employees: enriched });
  } catch (err) {
    next(err);
  }
};

const createEmployee = async (req, res, next) => {
  try {
    const { name, email, password, department, jobRole, skills, autoAssignChecklist = true } = req.body;
    if (!name || !email) {
      return res.status(400).json({ message: 'Name and email are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'Employee with this email already exists' });
    }

    const employee = await User.create({
      name,
      email,
      password: password || 'Welcome@123',
      role: 'EMPLOYEE',
      department: department || 'General',
      jobRole: jobRole || 'Associate',
      skills: Array.isArray(skills)
        ? skills
        : typeof skills === 'string' && skills.trim()
        ? skills.split(',').map((s) => s.trim())
        : [],
    });

    let createdTasks = [];
    if (autoAssignChecklist) {
      const templates = generatePersonalizedTasks({
        department: employee.department,
        jobRole: employee.jobRole,
        employeeId: employee._id,
        assignedBy: req.user._id,
      });
      createdTasks = await OnboardingTask.insertMany(templates);
    }

    await cache.delByPrefix('dashboard:');

    return res.status(201).json({
      employee: {
        id: employee._id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
        department: employee.department,
        jobRole: employee.jobRole,
        skills: employee.skills,
      },
      assignedTasksCount: createdTasks.length,
    });
  } catch (err) {
    next(err);
  }
};

const updateEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, department, jobRole, skills } = req.body;

    const employee = await User.findById(id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    if (name !== undefined) employee.name = name;
    if (email !== undefined) employee.email = email.toLowerCase();
    if (department !== undefined) employee.department = department;
    if (jobRole !== undefined) employee.jobRole = jobRole;
    if (skills !== undefined) {
      employee.skills = Array.isArray(skills)
        ? skills
        : String(skills)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    await employee.save();
    await cache.delByPrefix('dashboard:');

    return res.status(200).json({
      employee: {
        id: employee._id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
        department: employee.department,
        jobRole: employee.jobRole,
        skills: employee.skills,
      },
    });
  } catch (err) {
    next(err);
  }
};

const deleteEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const employee = await User.findByIdAndDelete(id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    await OnboardingTask.deleteMany({ employee: id });
    await cache.delByPrefix('dashboard:');

    return res.status(200).json({ message: 'Employee and assigned tasks deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { listEmployees, createEmployee, updateEmployee, deleteEmployee };
