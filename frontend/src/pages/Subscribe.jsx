import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/Header';
import './Dashboard.css'; // Leverage existing glass panels CSS

export default function Subscribe() {
  const [loadingAction, setLoadingAction] = useState(false);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return navigate('/login');

        const res = await axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (res.data.subscription?.status === 'active') {
          // Already subscribed!
          navigate('/dashboard');
        } else {
          setUser(res.data);
        }
      } catch (err) {
        console.error(err);
        navigate('/login');
      }
    };
    fetchUser();
  }, [navigate]);

  const handleSubscribe = async (plan) => {
    setLoadingAction(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post('https://golf-charity-platform-2-ub7e.onrender.com/api/auth/subscribe', { plan }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Update local storage
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const u = JSON.parse(userStr);
        u.subscription = res.data.subscription;
        localStorage.setItem('user', JSON.stringify(u));
      }

      alert(`Successfully subscribed to ${plan} plan!`);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      alert('Subscription failed');
    } finally {
      setLoadingAction(false);
    }
  };

  if (!user) return <div className="dashboard-container">Loading...</div>;

  return (
    <>
      <Header />
      <div className="dashboard-container" style={{ paddingTop: '4rem' }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel" style={{ padding: '3rem 2rem', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2rem', marginBottom: '1rem', color: '#113f36' }}>Subscribe to Fairway Impact</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '3rem', fontSize: '1.1rem' }}>
            You are not subscribed yet! Choose a plan below to unlock your dashboard, log scores, and enter the monthly prize draw.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', textAlign: 'left' }}>

            <div className="glass-panel" style={{ padding: '2.5rem', border: '1px solid var(--border-color)', borderRadius: '8px', cursor: 'pointer', transition: 'border-color 0.3s' }}>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Monthly Plan</h3>
              <div style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '1.5rem', color: 'var(--primary)' }}>$10<span style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>/mo</span></div>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem 0', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                <li style={{ marginBottom: '0.5rem' }}>✓ Support your chosen charity</li>
                <li style={{ marginBottom: '0.5rem' }}>✓ Log unlimited Stableford scores</li>
                <li style={{ marginBottom: '0.5rem' }}>✓ Entry into monthly draws</li>
              </ul>
              <button className="btn-primary" style={{ width: '100%', padding: '1rem' }} disabled={loadingAction} onClick={() => handleSubscribe('monthly')}>
                {loadingAction ? 'Processing...' : 'Select Monthly'}
              </button>
            </div>

            <div className="glass-panel" style={{ padding: '2.5rem', border: '2px solid var(--primary)', borderRadius: '8px', position: 'relative', cursor: 'pointer' }}>
              <div style={{ position: 'absolute', top: '-14px', right: '20px', background: 'var(--primary)', color: '#fff', padding: '6px 16px', borderRadius: '20px', fontSize: '0.9rem', fontWeight: 'bold' }}>SAVE 17%</div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Yearly Plan</h3>
              <div style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '1.5rem', color: 'var(--primary)' }}>$100<span style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>/yr</span></div>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem 0', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                <li style={{ marginBottom: '0.5rem' }}>✓ Support your chosen charity</li>
                <li style={{ marginBottom: '0.5rem' }}>✓ Log unlimited Stableford scores</li>
                <li style={{ marginBottom: '0.5rem' }}>✓ Entry into monthly draws</li>
              </ul>
              <button className="btn-primary" style={{ width: '100%', padding: '1rem' }} disabled={loadingAction} onClick={() => handleSubscribe('yearly')}>
                {loadingAction ? 'Processing...' : 'Select Yearly'}
              </button>
            </div>

          </div>
        </motion.div>
      </div>
    </>
  );
}
