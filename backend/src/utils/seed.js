const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const OnboardingTask = require('../models/OnboardingTask');
const { generatePersonalizedTasks } = require('../services/taskTemplateService');
const { ingestHandbook } = require('../services/aiService');

const SAMPLE_HANDBOOK = `
Company Employee Handbook (2026 Edition)

1. Working Hours & Hybrid Policy:
Standard working hours are Monday through Friday, 9:00 AM to 6:00 PM local time, with a 1-hour lunch break.
Most roles follow a hybrid schedule: 3 days in-office and 2 days remote, coordinated with your team lead.

2. Leave & Time Off:
Full-time employees receive 18 paid annual leave days per year (pro-rated for joiners), plus national/company holidays.
Sick leave should be reported to your manager and HR before 10:00 AM on the day of absence.

3. IT Equipment, Security & Onboarding:
New hires receive a company laptop and access credentials on or before day one.
Enable Two-Factor Authentication (2FA) on email and GitHub/workspace accounts within 24 hours.
Never share passwords or commit secrets/API keys to version control.

4. Probation & Performance Check-ins:
New employees complete a 90-day onboarding and probation period with 30-60-90 day feedback check-ins.
`;

const seed = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB for seeding...');

    await User.deleteMany({});
    await OnboardingTask.deleteMany({});

    const hrUser = await User.create({
      name: 'Meera Nair (HR Lead)',
      email: 'hr@company.com',
      password: 'HrPass@123',
      role: 'HR',
      department: 'Human Resources',
      jobRole: 'HR Manager',
      skills: ['People Ops', 'Compliance', 'Onboarding'],
    });

    const devEmp = await User.create({
      name: 'Alex Rivera',
      email: 'alex.dev@company.com',
      password: 'EmpPass@123',
      role: 'EMPLOYEE',
      department: 'Engineering',
      jobRole: 'Frontend Developer',
      skills: ['React', 'JavaScript', 'Git'],
    });

    const hrEmp = await User.create({
      name: 'Priya Sharma',
      email: 'priya.hr@company.com',
      password: 'EmpPass@123',
      role: 'EMPLOYEE',
      department: 'HR',
      jobRole: 'HR Coordinator',
      skills: ['Coordination', 'Documentation'],
    });

    const devTasks = generatePersonalizedTasks({
      department: devEmp.department,
      jobRole: devEmp.jobRole,
      employeeId: devEmp._id,
      assignedBy: hrUser._id,
    });
    // Mark first task completed and make one task past due to demonstrate overdue alert
    devTasks[0].status = 'COMPLETED';
    devTasks[0].completedAt = new Date();
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 3);
    devTasks[1].dueDate = pastDate;

    const hrTasks = generatePersonalizedTasks({
      department: hrEmp.department,
      jobRole: hrEmp.jobRole,
      employeeId: hrEmp._id,
      assignedBy: hrUser._id,
    });

    await OnboardingTask.insertMany([...devTasks, ...hrTasks]);

    await ingestHandbook({
      title: 'Employee Handbook 2026',
      department: 'All',
      text: SAMPLE_HANDBOOK,
      uploadedBy: hrUser._id,
    });

    console.log('✅ Seed completed successfully!');
    console.log('HR Login: hr@company.com / HrPass@123');
    console.log('Employee Login (Dev): alex.dev@company.com / EmpPass@123');
  } catch (err) {
    console.error('❌ Seed error:', err);
  } finally {
    await disconnectDB();
  }
};

seed();
