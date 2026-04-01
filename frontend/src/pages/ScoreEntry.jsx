import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import './ScoreEntry.css';

export default function ScoreEntry() {
  const [formData, setFormData] = useState({
    courseName: '',
    stablefordPoints: '',
    grossScore: '',
    handicap: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [loading, setLoading] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(true);
  const navigate = useNavigate();

  React.useEffect(() => {
    const checkSub = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.subscription?.status !== 'active') {
          return navigate('/subscribe');
        }
      } catch (err) { }
    };
    checkSub();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const loadingToast = toast.loading('Submitting score...');
    try {
      const token = localStorage.getItem('token');
      const userStr = localStorage.getItem('user');
      const user = userStr ? JSON.parse(userStr) : null;

      const payload = {
        ...formData,
        chosenCharity: user?.supportedCharity || undefined
      };

      await axios.post('https://golf-charity-platform-2-ub7e.onrender.com/api/scores', payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Score logged successfully!', { id: loadingToast });
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.msg || 'Failed to submit score', { id: loadingToast });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />
      <div className="score-container">
        <motion.div
          className="score-card glass-panel"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {!isSubscribed ? (
            <div style={{ textAlign: 'center', padding: '2rem 0' }}>
              <h2>Subscription Required</h2>
              <p style={{ margin: '1rem 0 2rem' }}>You must have an active subscription to log scores and enter the draw. Upgrade your account today to start making an impact.</p>
              <button className="btn-primary" onClick={() => navigate('/dashboard?tab=subscription')}>Manage Subscription</button>
            </div>
          ) : (
            <>
              <h2>Log Your Round</h2>
              <p>Submit your latest Stableford score. Every round increases your chance in the monthly draw!</p>

              <form onSubmit={handleSubmit} className="score-form">
                <div className="form-group">
                  <label>Date of Round</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Course Name</label>
                  <input
                    type="text"
                    required
                    value={formData.courseName}
                    onChange={e => setFormData({ ...formData, courseName: e.target.value })}
                    placeholder="e.g. Pebble Beach"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Stableford Points (1-45)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="45"
                      value={formData.stablefordPoints}
                      onChange={e => setFormData({ ...formData, stablefordPoints: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label>Handicap</label>
                    <input
                      type="number"
                      value={formData.handicap}
                      onChange={e => setFormData({ ...formData, handicap: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Gross Score (Optional)</label>
                  <input
                    type="number"
                    value={formData.grossScore}
                    onChange={e => setFormData({ ...formData, grossScore: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn-primary auth-submit" disabled={loading} style={{ opacity: loading ? 0.7 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  {loading ? <><Loader2 size={18} className="spinner" /> Submitting...</> : 'Submit Score'}
                </button>
              </form>
            </>
          )}
        </motion.div>
      </div>
    </>
  );
}
