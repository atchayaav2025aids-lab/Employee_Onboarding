const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');

let mongoServer;
let hrToken;
let empToken;
let employeeId;
let taskId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDB(mongoServer.getUri());
});

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Employee Onboarding Assistant API', () => {
  test('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('POST /api/auth/register creates HR and Employee users with personalized checklist', async () => {
    const hrRes = await request(app).post('/api/auth/register').send({
      name: 'HR Admin',
      email: 'admin@test.com',
      password: 'Password123',
      role: 'HR',
      department: 'HR',
      jobRole: 'HR Lead',
    });
    expect(hrRes.statusCode).toBe(201);
    hrToken = hrRes.body.token;
    expect(hrToken).toBeTruthy();

    const empRes = await request(app).post('/api/auth/register').send({
      name: 'Sam Engineer',
      email: 'sam.dev@test.com',
      password: 'Password123',
      role: 'EMPLOYEE',
      department: 'Engineering',
      jobRole: 'Backend Developer',
      skills: 'Node.js, MongoDB',
    });
    expect(empRes.statusCode).toBe(201);
    empToken = empRes.body.token;
    employeeId = empRes.body.user.id;
    expect(empRes.body.user.role).toBe('EMPLOYEE');
  });

  test('POST /api/auth/login authenticates valid credentials and rejects bad password', async () => {
    const okRes = await request(app).post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'Password123',
    });
    expect(okRes.statusCode).toBe(200);
    expect(okRes.body.token).toBeTruthy();

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'WrongPassword',
    });
    expect(badRes.statusCode).toBe(401);
  });

  test('Role-based access blocks employee from /api/employees', async () => {
    const forbidden = await request(app)
      .get('/api/employees')
      .set('Authorization', `Bearer ${empToken}`);
    expect(forbidden.statusCode).toBe(403);

    const allowed = await request(app)
      .get('/api/employees')
      .set('Authorization', `Bearer ${hrToken}`);
    expect(allowed.statusCode).toBe(200);
    expect(Array.isArray(allowed.body.employees)).toBe(true);
    expect(allowed.body.employees.length).toBeGreaterThanOrEqual(1);
  });

  test('Employee views tasks and updates task status -> completion percentage updates', async () => {
    const listRes = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${empToken}`);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.tasks.length).toBeGreaterThan(0);
    taskId = listRes.body.tasks[0]._id;

    const patchRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${empToken}`)
      .send({ status: 'COMPLETED' });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.task.status).toBe('COMPLETED');

    const updatedList = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${empToken}`);
    expect(updatedList.body.summary.completed).toBeGreaterThanOrEqual(1);
    expect(updatedList.body.summary.completionPercentage).toBeGreaterThan(0);
  });

  test('RAG Handbook upload, Q&A with source citations, Quiz & Learning Recommendations', async () => {
    const uploadRes = await request(app)
      .post('/api/ai/handbooks')
      .set('Authorization', `Bearer ${hrToken}`)
      .send({
        title: 'Remote & Leave Policy',
        department: 'All',
        text: 'Employees get 18 annual leave days and work hybrid 3 days in office and 2 days remote.',
      });
    expect(uploadRes.statusCode).toBe(201);
    expect(uploadRes.body.chunksCreated).toBeGreaterThanOrEqual(1);

    const askRes = await request(app)
      .post('/api/ai/ask')
      .set('Authorization', `Bearer ${empToken}`)
      .send({ question: 'How many annual leave days do employees get?' });
    expect(askRes.statusCode).toBe(200);
    expect(askRes.body.answer).toBeTruthy();
    expect(Array.isArray(askRes.body.sources)).toBe(true);
    expect(askRes.body.sources.length).toBeGreaterThan(0);

    const quizRes = await request(app)
      .post('/api/ai/quiz/generate')
      .set('Authorization', `Bearer ${empToken}`)
      .send({ sourceTitle: 'Remote & Leave Policy', numQuestions: 2 });
    expect(quizRes.statusCode).toBe(200);
    expect(Array.isArray(quizRes.body.questions)).toBe(true);

    const recRes = await request(app)
      .get('/api/ai/recommendations')
      .set('Authorization', `Bearer ${empToken}`);
    expect(recRes.statusCode).toBe(200);
    expect(Array.isArray(recRes.body.recommendations)).toBe(true);
  });

  test('Analytics dashboard & delay alerts endpoints return structured metrics', async () => {
    const hrDash = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${hrToken}`);
    expect(hrDash.statusCode).toBe(200);
    expect(hrDash.body.summary.totalEmployees).toBeGreaterThanOrEqual(1);

    const alertsRes = await request(app)
      .get('/api/analytics/alerts')
      .set('Authorization', `Bearer ${hrToken}`);
    expect(alertsRes.statusCode).toBe(200);
    expect(Array.isArray(alertsRes.body.alerts)).toBe(true);
  });
});
