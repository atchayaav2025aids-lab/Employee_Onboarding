import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    completed: 0,
    pending: 0,
    inProgress: 0,
    overdue: 0,
    completionPercentage: 0,
  });

  const loadTasks = async () => {
    const res = await axiosClient.get('/tasks');
    setTasks(res.data.tasks || []);
    if (res.data.summary) setSummary(res.data.summary);
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const handleStatusChange = async (taskId, status) => {
    await axiosClient.patch(`/tasks/${taskId}/status`, { status });
    await loadTasks();
  };

  return (
    <div className="container">
      <div className="card">
        <h2>Welcome, {user?.name}</h2>
        <p style={{ color: 'var(--muted)' }}>
          {user?.department} • {user?.jobRole}
        </p>
        <div style={{ marginTop: 12 }}>
          <strong>Onboarding Completion: {summary.completionPercentage}%</strong> ({summary.completed} of {summary.total} tasks completed)
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${summary.completionPercentage}%` }} />
          </div>
        </div>
      </div>

      <div className="grid-4">
        <div className="card">
          <div className="stat-label">Pending</div>
          <div className="stat-value">{summary.pending}</div>
        </div>
        <div className="card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.inProgress}</div>
        </div>
        <div className="card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{summary.completed}</div>
        </div>
        <div className="card">
          <div className="stat-label">Overdue Alerts</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>
            {summary.overdue}
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 10 }}>My Onboarding Checklist</h3>
        <table>
          <thead>
            <tr>
              <th>Task</th>
              <th>Category</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Update</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task._id}>
                <td>
                  <strong>{task.title}</strong>
                  {task.description && <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>{task.description}</div>}
                </td>
                <td>{task.category}</td>
                <td>
                  {new Date(task.dueDate).toLocaleDateString()}
                  {task.isOverdue && (
                    <div>
                      <span className="badge badge-overdue">Overdue</span>
                    </div>
                  )}
                </td>
                <td>
                  <span
                    className={`badge ${
                      task.status === 'COMPLETED'
                        ? 'badge-completed'
                        : task.status === 'IN_PROGRESS'
                        ? 'badge-progress'
                        : 'badge-pending'
                    }`}
                  >
                    {task.status}
                  </span>
                </td>
                <td>
                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(task._id, e.target.value)}
                    style={{ width: 'auto' }}
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 8 }}>Company Resources & AI Tools</h3>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/handbook" className="btn btn-primary">
            Ask AI Handbook Assistant
          </Link>
          <Link to="/quiz" className="btn btn-secondary">
            Take Handbook Quiz
          </Link>
          <Link to="/learning" className="btn btn-secondary">
            View Learning Recommendations
          </Link>
        </div>
      </div>
    </div>
  );
}
