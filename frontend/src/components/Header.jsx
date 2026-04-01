import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Target, User, LogOut } from 'lucide-react';
import './Header.css';

export default function Header() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  if (!user) return null;

  return (
    <nav className="glass-nav" style={{ position: 'sticky', top: 0, zIndex: 100 }}>
      <Link to="/dashboard" className="brand">
        <Target className="brand-icon" />
        <span>Fairway Impact</span>
      </Link>
      <div className="nav-links">
        {user.role === 'admin' ? (
          <>
            <Link to='/admin'>Admin</Link>
          </>
        ) : (
          <>
            <Link to="/scores">Submit Score</Link>
            <Link to="/charities">Charities</Link>
            <Link to="/dashboard?tab=subscription">Subscription</Link>
            <Link to="/dashboard?tab=draw-entry">Draw Entry</Link>
            <Link to="/dashboard?tab=winnings">Winnings</Link>
          </>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginLeft: '1rem' }}>
          <Link to="/dashboard?tab=profile" style={{ color: 'var(--text-muted)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '5px' }}><User size={18} /> {user.name}</Link>
        </div>
      </div>
    </nav>
  );
}
