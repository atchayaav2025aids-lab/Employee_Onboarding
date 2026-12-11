import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!user) return null;

  const isHR = user.role === 'HR' || user.role === 'ADMIN';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="nav-brand">Onboarding Assistant</div>
      <div className="nav-links">
        <Link
          to={isHR ? '/hr' : '/employee'}
          className={`nav-link ${location.pathname.startsWith('/hr') || location.pathname.startsWith('/employee') ? 'active' : ''}`}
        >
          Dashboard
        </Link>
        <Link to="/handbook" className={`nav-link ${location.pathname === '/handbook' ? 'active' : ''}`}>
          AI Handbook (RAG)
        </Link>
        <Link to="/quiz" className={`nav-link ${location.pathname === '/quiz' ? 'active' : ''}`}>
          Handbook Quiz
        </Link>
        <Link to="/learning" className={`nav-link ${location.pathname === '/learning' ? 'active' : ''}`}>
          Learning Hub
        </Link>
        <span style={{ fontSize: '0.85rem', color: '#475569' }}>
          {user.name} ({user.role})
        </span>
        <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </nav>
  );
}
