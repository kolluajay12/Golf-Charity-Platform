import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Target, ArrowRight, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import './Auth.css';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'user' });
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    // Auth Integration
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const loadingToastId = toast.loading(isLogin ? 'Signing in...' : 'Creating account...');

    try {
      const res = await fetch(`https://golf-charity-platform-2-ub7e.onrender.com${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.msg || 'Authentication failed');

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      if (!isLogin) {
        // Automatically mock a subscription for a new user
        try {
          await fetch(`https://golf-charity-platform-2-ub7e.onrender.com/api/auth/subscribe`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-auth-token': data.token
            },
            body: JSON.stringify({ plan: 'monthly' })
          });
        } catch (e) {
          console.error('Subscription error', e);
        }
      }

      toast.success(isLogin ? 'Welcome back!' : 'Account created successfully!', { id: loadingToastId });

      const isSubscribed = data.user.subscription?.status === 'active';
      if (data.user.role === 'admin') {
        navigate('/admin');
      } else if (isSubscribed) {
        navigate('/dashboard');
      } else {
        navigate('/subscribe');
      }
    } catch (err) {
      toast.error(err.message, { id: loadingToastId });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <Link to="/" className="back-home">
        <Target className="brand-icon" /> Fairway Impact
      </Link>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="auth-card glass-panel"
      >
        <h2>{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
        <p className="auth-subtitle">
          {isLogin ? 'Sign in to log your scores and see your impact.' : 'Join the movement to play for a purpose.'}
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          {!isLogin && (
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
          )}
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={e => setFormData({ ...formData, password: e.target.value })}
            />
          </div>

          {!isLogin && (
            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem' }}>
              <input
                type="checkbox"
                id="adminCheck"
                checked={formData.role === 'admin'}
                onChange={e => setFormData({ ...formData, role: e.target.checked ? 'admin' : 'user' })}
                style={{ width: 'auto' }}
              />
              <label htmlFor="adminCheck" style={{ marginBottom: 0 }}>Register as Administrator</label>
            </div>
          )}

          <button type="submit" className="btn-primary auth-submit" disabled={isLoading} style={{ marginTop: '1.5rem', opacity: isLoading ? 0.7 : 1 }}>
            {isLoading ? <Loader2 size={18} className="spinner" /> : (isLogin ? 'Sign In' : 'Sign Up')}
            {!isLoading && <ArrowRight size={18} />}
          </button>
        </form>

        <p className="auth-switch">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button type="button" onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </motion.div>
    </div>
  );
}
