const jwt = require('jsonwebtoken');
const User = require('../models/User');
const OnboardingTask = require('../models/OnboardingTask');
const { generatePersonalizedTasks } = require('../services/taskTemplateService');
const cache = require('../config/redis');
const env = require('../config/env');

const signToken = (id, role) =>
  jwt.sign({ id, role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

const register = async (req, res, next) => {
  try {
    const { name, email, password, role, department, jobRole, skills } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const assignedRole = ['HR', 'ADMIN', 'EMPLOYEE'].includes(role) ? role : 'EMPLOYEE';

    const user = await User.create({
      name,
      email,
      password,
      role: assignedRole,
      department: department || 'General',
      jobRole: jobRole || 'New Hire',
      skills: Array.isArray(skills)
        ? skills
        : typeof skills === 'string' && skills.trim()
        ? skills.split(',').map((s) => s.trim())
        : [],
    });

    if (user.role === 'EMPLOYEE') {
      const personalizedTasks = generatePersonalizedTasks({
        department: user.department,
        jobRole: user.jobRole,
        employeeId: user._id,
      });
      await OnboardingTask.insertMany(personalizedTasks);
    }

    await cache.delByPrefix('dashboard:');

    const token = signToken(user._id, user.role);
    return res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        jobRole: user.jobRole,
        skills: user.skills,
      },
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user._id, user.role);
    return res.status(200).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        jobRole: user.jobRole,
        skills: user.skills,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    return res.status(200).json({ user: req.user });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe };
