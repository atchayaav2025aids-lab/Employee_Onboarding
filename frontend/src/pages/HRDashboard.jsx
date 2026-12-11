import React, { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function HRDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [empForm, setEmpForm] = useState({
    name: '',
    email: '',
    password: 'Welcome@123',
    department: 'Engineering',
    jobRole: 'Frontend Developer',
    skills: 'React, Git',
  });

  const [taskForm, setTaskForm] = useState({
    employeeId: '',
    title: '',
    description: '',
    category: 'General',
    dueDate: '',
  });

  const loadAll = async () => {
    try {
      const [dashRes, empRes, alertRes] = await Promise.all([
        axiosClient.get('/analytics/dashboard'),
        axiosClient.get('/employees'),
        axiosClient.get('/analytics/alerts'),
      ]);
      setAnalytics(dashRes.data);
      setEmployees(empRes.data.employees || []);
      setAlerts(alertRes.data.alerts || []);
      if (empRes.data.employees?.length && !taskForm.employeeId) {
        setTaskForm((prev) => ({ ...prev, employeeId: empRes.data.employees[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load HR dashboard');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const res = await axiosClient.post('/employees', empForm);
      setMessage(`Added ${res.data.employee.name} with ${res.data.assignedTasksCount} smart tasks.`);
      setEmpForm({ ...empForm, name: '', email: '' });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add employee');
    }
  };

  const handleDeleteEmployee = async (id) => {
    try {
      await axiosClient.delete(`/employees/${id}`);
      setMessage('Employee removed.');
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleAssignSmartChecklist = async (id) => {
    try {
      const res = await axiosClient.post(`/tasks/assign-smart/${id}`);
      setMessage(res.data.message);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign smart checklist');
    }
  };

  const handleAssignTask = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await axiosClient.post('/tasks', taskForm);
      setMessage('Custom onboarding task assigned.');
      setTaskForm({ ...taskForm, title: '', description: '' });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign task');
    }
  };

  return (
    <div className="container">
      <h2 style={{ marginBottom: 14 }}>HR / Admin Onboarding Command Center</h2>
      {message && <div className="alert-banner alert-success">{message}</div>}
      {error && <div className="alert-banner alert-error">{error}</div>}

      {analytics && (
        <div className="grid-4">
          <div className="card">
            <div className="stat-label">Active New Hires</div>
            <div className="stat-value">{analytics.summary.totalEmployees}</div>
          </div>
          <div className="card">
            <div className="stat-label">Overall Completion</div>
            <div className="stat-value">{analytics.summary.overallCompletion}%</div>
          </div>
          <div className="card">
            <div className="stat-label">Completed Tasks</div>
            <div className="stat-value">
              {analytics.summary.completedTasks} / {analytics.summary.totalTasks}
            </div>
          </div>
          <div className="card">
            <div className="stat-label">Overdue Tasks</div>
            <div className="stat-value" style={{ color: 'var(--danger)' }}>
              {analytics.summary.overdueTasks}
            </div>
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: 10 }}>Add New Employee (Smart Checklist)</h3>
          <form onSubmit={handleAddEmployee}>
            <div className="form-group">
              <label>Full Name</label>
              <input
                value={empForm.name}
                onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Work Email</label>
              <input
                type="email"
                value={empForm.email}
                onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                required
              />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label>Department</label>
                <input
                  value={empForm.department}
                  onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Job Role</label>
                <input
                  value={empForm.jobRole}
                  onChange={(e) => setEmpForm({ ...empForm, jobRole: e.target.value })}
                />
              </div>
            </div>
            <button className="btn btn-primary" type="submit">
              Create & Auto-Assign Tasks
            </button>
          </form>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 10 }}>Assign Custom Onboarding Task</h3>
          <form onSubmit={handleAssignTask}>
            <div className="form-group">
              <label>Employee</label>
              <select
                value={taskForm.employeeId}
                onChange={(e) => setTaskForm({ ...taskForm, employeeId: e.target.value })}
              >
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.name} ({emp.department})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Task Title</label>
              <input
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                required
              />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label>Category</label>
                <select
                  value={taskForm.category}
                  onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
                >
                  <option value="General">General</option>
                  <option value="Technical">Technical</option>
                  <option value="HR Policy">HR Policy</option>
                  <option value="Compliance">Compliance</option>
                  <option value="Learning">Learning</option>
                </select>
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                />
              </div>
            </div>
            <button className="btn btn-primary" type="submit">
              Assign Task
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 10 }}>Employee Onboarding Progress</h3>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department & Role</th>
                <th>Progress</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp._id}>
                  <td>
                    <strong>{emp.name}</strong>
                    <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{emp.email}</div>
                  </td>
                  <td>
                    {emp.department} — {emp.jobRole}
                  </td>
                  <td style={{ minWidth: 160 }}>
                    <strong>{emp.completionPercentage}%</strong> ({emp.completedTasks}/{emp.totalTasks})
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${emp.completionPercentage}%` }} />
                    </div>
                  </td>
                  <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleAssignSmartChecklist(emp._id)}
                    >
                      + Smart Checklist
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDeleteEmployee(emp._id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: 10 }}>Department-Wise Progress</h3>
          <table>
            <thead>
              <tr>
                <th>Department</th>
                <th>Hires</th>
                <th>Completion</th>
              </tr>
            </thead>
            <tbody>
              {(analytics?.departmentProgress || []).map((dept) => (
                <tr key={dept.department}>
                  <td>{dept.department}</td>
                  <td>{dept.employees}</td>
                  <td>{dept.completionPercentage}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 10 }}>Smart Delay & Overdue Alerts ({alerts.length})</h3>
          {alerts.length === 0 ? (
            <p style={{ color: 'var(--muted)' }}>No overdue or stalled tasks detected.</p>
          ) : (
            alerts.map((a) => (
              <div key={a.taskId} className="alert-banner alert-error" style={{ marginBottom: 8 }}>
                <strong>{a.employee?.name || 'Employee'}</strong>: {a.taskTitle} — <em>{a.reason}</em>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
