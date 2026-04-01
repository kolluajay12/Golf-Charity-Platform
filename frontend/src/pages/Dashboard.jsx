import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Trophy, Heart, Calendar, Settings, Gift, Upload, Target, User, LogOut, Edit2, Check, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import Header from '../components/Header';
import './Dashboard.css';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [scores, setScores] = useState([]);
  const [user, setUser] = useState(null);
  const [charities, setCharities] = useState([]);
  const [events, setEvents] = useState([]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({ name: '', handicap: 0, supportedCharity: '' });
  const [sliderPercentage, setSliderPercentage] = useState(10);
  const [uploadFile, setUploadFile] = useState(null);
  const [loadingAction, setLoadingAction] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [editingScoreId, setEditingScoreId] = useState(null);
  const [editScoreData, setEditScoreData] = useState({ courseName: '', stablefordPoints: '', grossScore: '', handicap: '', date: '' });
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('tab')) {
      setActiveTab(params.get('tab'));
    }
  }, [location.search]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return navigate('/login');

        const [userRes, scoresRes, charitiesRes, eventsRes] = await Promise.all([
          axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/auth/me', { headers: { Authorization: `Bearer ${token}` } }),
          axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/scores', { headers: { Authorization: `Bearer ${token}` } }),
          axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/charities'),
          axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/events')
        ]);

        // Enforce Subscription Access Control directly in Dashboard
        if (userRes.data.role !== 'admin' && userRes.data.subscription?.status !== 'active') {
          return navigate('/subscribe');
        }

        setUser(userRes.data);
        setProfileData({
          name: userRes.data.name,
          handicap: userRes.data.handicap || 0,
          supportedCharity: userRes.data.supportedCharity?._id || ''
        });
        setSliderPercentage(userRes.data.customCharityPercentage || 10);
        // scores arrive sorted by backend typically, but just in case, sort latest first
        const sortedScores = scoresRes.data.sort((a, b) => new Date(b.date) - new Date(a.date));
        setScores(sortedScores);
        setCharities(charitiesRes.data);
        setEvents(eventsRes.data);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load dashboard data');
      } finally {
        setIsFetching(false);
      }
    };
    fetchData();
  }, [navigate]);

  const totalPoints = scores.reduce((acc, score) => acc + score.stablefordPoints, 0);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    const loadingId = toast.loading('Saving profile changes...');
    try {
      const token = localStorage.getItem('token');
      const payload = { ...profileData };
      if (!payload.supportedCharity) delete payload.supportedCharity;

      const res = await axios.put('https://golf-charity-platform-2-ub7e.onrender.com/api/auth/profile', payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(res.data);
      setEditingProfile(false);
      toast.success('Profile updated!', { id: loadingId });
      setTimeout(() => window.location.reload(), 1000);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update profile: ' + (err.response?.data?.msg || err.message), { id: loadingId });
    }
  };

  const handlePercentageChange = (e) => {
    setSliderPercentage(Number(e.target.value));
  };

  const savePercentageUpdate = async () => {
    if (sliderPercentage === (user.customCharityPercentage || 10)) return;
    try {
      const token = localStorage.getItem('token');
      await axios.put('https://golf-charity-platform-2-ub7e.onrender.com/api/auth/profile', { customCharityPercentage: sliderPercentage }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(prev => ({ ...prev, customCharityPercentage: sliderPercentage }));
      toast.success('Contribution updated to ' + sliderPercentage + '%');
    } catch (err) {
      console.error(err);
      toast.error('Failed to update contribution: ' + (err.response?.data?.msg || err.response?.data || err.message));
      setSliderPercentage(user.customCharityPercentage || 10); // revert
    }
  };

  const handleProofUpload = async (drawId) => {
    if (!uploadFile) return toast.error('Please select a file');
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('proofFile', uploadFile);
    formData.append('drawId', drawId);

    const loaderId = toast.loading('Uploading proof...');
    try {
      await axios.post('https://golf-charity-platform-2-ub7e.onrender.com/api/uploads/proof', formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Proof uploaded successfully!', { id: loaderId });
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      console.error(err);
      toast.error('Upload failed.', { id: loaderId });
    }
  };

  const handleSubscribe = async (plan) => {
    setLoadingAction(true);
    const loaderId = toast.loading(`Subscribing to ${plan} plan...`);
    try {
      const token = localStorage.getItem('token');
      await axios.post('https://golf-charity-platform-2-ub7e.onrender.com/api/auth/subscribe', { plan }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Successfully subscribed to ${plan} plan!`, { id: loaderId });
      setTimeout(() => window.location.href = '/dashboard', 1000);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.msg || 'Subscription failed', { id: loaderId });
    } finally {
      setLoadingAction(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  const handleEditScore = (score) => {
    setEditingScoreId(score._id);
    setEditScoreData({
      courseName: score.courseName,
      stablefordPoints: score.stablefordPoints,
      grossScore: score.grossScore,
      handicap: score.handicap,
      date: new Date(score.date).toISOString().split('T')[0]
    });
  };

  const handleUpdateScore = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.put(`https://golf-charity-platform-2-ub7e.onrender.com/api/scores/${id}`, editScoreData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setScores(scores.map(s => s._id === id ? res.data : s));
      setEditingScoreId(null);
      toast.success('Score updated!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to update score');
    }
  };

  if (isFetching || !user) return (
    <>
      <Header />
      <div className="dashboard-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <Loader2 size={48} className="spinner" style={{ color: 'var(--primary)' }} />
      </div>
    </>
  );

  let baseFee = 0;
  if (user.subscription?.status === 'active') {
    baseFee = user.subscription?.plan === 'yearly' ? 100 : 10;
  }
  const impactAmountOverview = (baseFee * (sliderPercentage / 100)).toFixed(2);
  const impactAmountProfile = (baseFee * ((user.customCharityPercentage || 10) / 100)).toFixed(2);

  return (
    <>
      <Header />
      <div className="dashboard-container">
        <header className="dashboard-header">
          <h1>Welcome, {user.name}</h1>
          <p>Your impact and performance overview.</p>

          {/* <div className="dashboard-tabs">
          <button className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
            <Trophy size={18}/> Overview
          </button>
          <button className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
            <Settings size={18}/> Profile
          </button>
        </div> */}
        </header>

        {activeTab === 'overview' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tab-content">
            <div className="stats-grid">
              <div className="stat-card glass-panel">
                <Trophy className="stat-icon text-primary" />
                <div className="stat-info">
                  <h3>Total Points</h3>
                  <span className="stat-value">{totalPoints}</span>
                </div>
              </div>

              <div className="stat-card glass-panel">
                <Calendar className="stat-icon" style={{ color: '#8b5cf6' }} />
                <div className="stat-info">
                  <h3>Rounds Logged</h3>
                  <span className="stat-value">{scores.length}</span>
                </div>
              </div>

              <div className="stat-card glass-panel" style={{ display: 'flex' }}>
                <Heart className="stat-icon text-secondary" style={{ flexShrink: 0 }} />
                <div className="stat-info" style={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
                  <h3>Supporting</h3>
                  <span className="stat-value" style={{ fontSize: '1.2rem', marginTop: '0.2rem' }}>
                    {user.supportedCharity ? user.supportedCharity.name : 'Not Selected'}
                  </span>
                  <span style={{ display: 'block', fontSize: '1.5rem', fontWeight: 'bold', color: '#fff', marginBottom: user.supportedCharity ? '1rem' : '0' }}>
                    $ {impactAmountOverview}
                  </span>
                  {!user.supportedCharity && <Link to="/charities" style={{ color: 'var(--primary)', fontSize: '0.9rem', marginTop: '0.5rem' }}>Select a cause →</Link>}

                  {user.supportedCharity && (
                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem', width: '100%', marginTop: 'auto' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>
                        <span>Contribution Level</span>
                        <strong className="text-primary" style={{ fontSize: '0.95rem' }}>{sliderPercentage}%</strong>
                      </div>
                      <input
                        type="range" min="10" max="100"
                        value={sliderPercentage}
                        onChange={handlePercentageChange}
                        onMouseUp={savePercentageUpdate}
                        onTouchEnd={savePercentageUpdate}
                        style={{ width: '100%', cursor: 'grab' }}
                        title="Drag to change contribution"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {events.length > 0 && (
              <div className="upcoming-events-section" style={{ marginTop: '2rem', marginBottom: '2rem' }}>
                <h2 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Calendar size={20} className="text-primary" /> Upcoming Charity Events
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
                  {events.map((ev, i) => (
                    <motion.div
                      key={ev._id}
                      className="glass-panel"
                      style={{ padding: '1.5rem', border: '1px solid rgba(16, 185, 129, 0.2)' }}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <h3 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.2rem' }}>{ev.title}</h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>{new Date(ev.date).toLocaleDateString()} {ev.location && `| ${ev.location}`}</p>
                      <p style={{ fontSize: '0.95rem' }}>{ev.description}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            <div className="recent-activity">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2>Recent Rounds</h2>
                <Link to="/scores" className="btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>Log New Round</Link>
              </div>

              {scores.length === 0 ? (
                <div className="empty-state glass-panel">
                  <p>You haven't logged any rounds yet.</p>
                </div>
              ) : (
                <div className="scores-list glass-panel">
                  {scores.map((score, idx) => (
                    <motion.div
                      key={score._id}
                      className="score-item"
                      style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                    >
                      {editingScoreId === score._id ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', width: '100%' }}>
                          <input type="date" value={editScoreData.date} onChange={e => setEditScoreData({ ...editScoreData, date: e.target.value })} style={{ flex: '1 1 150px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '0.8rem', borderRadius: '6px' }} required />
                          <input type="text" value={editScoreData.courseName} onChange={e => setEditScoreData({ ...editScoreData, courseName: e.target.value })} placeholder="Course Name" style={{ flex: '1 1 200px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '0.8rem', borderRadius: '6px' }} required />
                          <input type="number" min="1" max="45" required value={editScoreData.stablefordPoints} onChange={e => setEditScoreData({ ...editScoreData, stablefordPoints: e.target.value })} placeholder="Points" style={{ flex: '1 1 100px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '0.8rem', borderRadius: '6px' }} />
                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginLeft: 'auto' }}>
                            <button onClick={() => handleUpdateScore(score._id)} style={{ background: '#10b981', color: '#fff', border: 'none', padding: '0.6rem 1rem', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center' }} title="Save"><Check size={18} /></button>
                            <button onClick={() => setEditingScoreId(null)} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '0.6rem 1rem', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center' }} title="Cancel"><X size={18} /></button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                              <h4 style={{ margin: 0 }}>{score.courseName}</h4>
                              <button onClick={() => handleEditScore(score)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }} title="Edit"><Edit2 size={16} /></button>
                            </div>
                            <span className="score-date">{new Date(score.date).toLocaleDateString()}</span>
                          </div>
                          <div className="score-points">
                            <strong>{score.stablefordPoints}</strong> <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>pts</span>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'profile' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tab-content">
            <div className="glass-panel" style={{ padding: '2.5rem', width: '100%' }}>
              <h2>Profile Settings</h2>
              {!editingProfile ? (
                <div className="profile-view">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>

                    {/* Personal Info Card */}
                    <div className="glass-panel" style={{ padding: '2rem', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', background: 'rgba(255,255,255,0.02)' }}>
                      <h3 style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '1rem', marginBottom: '1.5rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '1.2rem' }}>
                        <User size={20} /> Personal Information
                      </h3>
                      <div style={{ display: 'grid', gap: '1.2rem', color: 'var(--text-muted)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong style={{ color: '#fff' }}>Name</strong> <span>{user.name}</span></div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong style={{ color: '#fff' }}>Email</strong> <span>{user.email}</span></div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong style={{ color: '#fff' }}>Handicap</strong> <span>{user.handicap}</span></div>
                      </div>
                    </div>

                    {/* Subscription Card */}
                    <div className="glass-panel" style={{ padding: '2rem', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', background: 'rgba(255,255,255,0.02)' }}>
                      <h3 style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '1rem', marginBottom: '1.5rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '1.2rem' }}>
                        <Target size={20} /> Subscription Details
                      </h3>
                      <div style={{ display: 'grid', gap: '1.2rem', color: 'var(--text-muted)' }}>
                        {user.subscription?.status === 'active' ? (
                          <>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong style={{ color: '#fff' }}>Status</strong> <span style={{ textTransform: 'capitalize', fontWeight: 'bold', color: '#10b981' }}>Active</span></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong style={{ color: '#fff' }}>Renewal Date</strong> <span>{user.subscription.validUntil ? new Date(user.subscription.validUntil).toLocaleDateString() : 'N/A'}</span></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong style={{ color: '#fff' }}>Plan</strong> <span style={{ textTransform: 'capitalize' }}>{user.subscription?.plan}</span></div>
                          </>
                        ) : (
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong style={{ color: '#fff' }}>Subscription Status</strong> <span style={{ textTransform: 'capitalize', fontWeight: 'bold', color: '#ef4444' }}>Inactive</span></div>
                        )}
                      </div>
                    </div>

                    {/* Charity Impact Card */}
                    <div className="glass-panel" style={{ padding: '2rem', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', background: 'rgba(255,255,255,0.02)' }}>
                      <h3 style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '1rem', marginBottom: '1.5rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '1.2rem' }}>
                        <Heart size={20} /> Charity Impact
                      </h3>
                      <div style={{ color: 'var(--text-muted)' }}>
                        <p style={{ marginBottom: '1rem', color: '#fff' }}><strong>Supported Cause</strong></p>
                        <div style={{ padding: '1.2rem', background: 'rgba(16, 185, 129, 0.05)', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                          <span style={{ color: '#10b981', fontWeight: 'bold', fontSize: '1.1rem', display: 'block' }}>{user.supportedCharity ? user.supportedCharity.name : 'None Selected'}</span>
                          {user.supportedCharity && (
                            <div style={{ marginTop: '0.8rem' }}>
                              <span style={{ display: 'block', fontSize: '1.5rem', fontWeight: 'bold', color: '#fff' }}>
                                ${impactAmountProfile}
                                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>{user.subscription?.plan === 'yearly' ? '/year' : '/month'}</span>
                              </span>
                              <span style={{ color: 'var(--primary)', fontSize: '0.85rem', display: 'block', marginTop: '0.2rem' }}>* {user.customCharityPercentage || 10}% of subscription routed directly here.</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                  </div>

                  <div style={{ display: 'flex', gap: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '2.5rem', marginTop: '1rem', alignItems: 'center' }}>
                    <button className="btn-primary" onClick={() => setEditingProfile(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 1.5rem' }}>
                      <Settings size={18} /> Edit Profile Data
                    </button>
                    <button onClick={handleLogout} className="btn-secondary" style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)', background: 'transparent', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 1.5rem' }}>
                      <LogOut size={18} /> Sign Out
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleProfileUpdate} className="auth-form" style={{ marginTop: '1.5rem' }}>
                  <div className="form-group">
                    <label>Full Name</label>
                    <input type="text" value={profileData.name} onChange={e => setProfileData({ ...profileData, name: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Handicap</label>
                    <input type="number" step="0.1" value={profileData.handicap} onChange={e => setProfileData({ ...profileData, handicap: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Support Charity</label>
                    <select value={profileData.supportedCharity} onChange={e => setProfileData({ ...profileData, supportedCharity: e.target.value })}>
                      <option value="">Select a charity...</option>
                      {charities.map(c => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                    <button type="submit" className="btn-primary">Save Changes</button>
                    <button type="button" onClick={() => setEditingProfile(false)} style={{ background: 'transparent', color: '#fff', border: '1px solid #555', padding: '0.5rem 1rem', borderRadius: '4px' }}>Cancel</button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'subscription' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tab-content">
            <div className="glass-panel" style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
              <h2>Manage Subscription</h2>
              {user.subscription?.status === 'active' ? (
                <div style={{ marginTop: '2rem' }}>
                  <div style={{ padding: '2rem', border: '1px solid var(--primary)', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.05)' }}>
                    <h3 style={{ color: 'var(--primary)', marginBottom: '1rem' }}>Active Subscription ({user.subscription.plan})</h3>
                    <p>You are officially part of the Fairway Impact draw and contributing to {user.supportedCharity?.name || 'your chosen cause'}.</p>
                    <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Renews on {new Date(user.subscription.validUntil).toLocaleDateString()}</p>
                  </div>
                </div>
              ) : (
                <div>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Choose a plan to unlock score entry and enter the monthly prize draw.</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', textAlign: 'left' }}>

                    <div className="glass-panel" style={{ padding: '2rem', border: '1px solid var(--border-color)', borderRadius: '8px', cursor: 'pointer', transition: 'border-color 0.3s' }}>
                      <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Monthly Plan</h3>
                      <div style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '1rem' }}>$10<span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>/mo</span></div>
                      <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem 0', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                        <li>✓ Support your chosen charity</li>
                        <li>✓ Log unlimited Stableford scores</li>
                        <li>✓ Entry into monthly draws</li>
                      </ul>
                      <button className="btn-primary" style={{ width: '100%' }} disabled={loadingAction} onClick={() => handleSubscribe('monthly')}>
                        {loadingAction ? 'Processing...' : 'Select Monthly'}
                      </button>
                    </div>

                    <div className="glass-panel" style={{ padding: '2rem', border: '1px solid var(--primary)', borderRadius: '8px', position: 'relative', cursor: 'pointer' }}>
                      <div style={{ position: 'absolute', top: '-12px', right: '20px', background: 'var(--primary)', color: '#fff', padding: '4px 12px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 'bold' }}>SAVE 17%</div>
                      <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Yearly Plan</h3>
                      <div style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '1rem' }}>$100<span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>/yr</span></div>
                      <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem 0', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                        <li>✓ Support your chosen charity</li>
                        <li>✓ Log unlimited Stableford scores</li>
                        <li>✓ Entry into monthly draws</li>
                      </ul>
                      <button className="btn-primary" style={{ width: '100%' }} disabled={loadingAction} onClick={() => handleSubscribe('yearly')}>
                        {loadingAction ? 'Processing...' : 'Select Yearly'}
                      </button>
                    </div>

                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'winnings' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tab-content">
            <div className="glass-panel" style={{ padding: '2.5rem', marginBottom: '3rem', borderRadius: '16px' }}>
              <h2 style={{ marginBottom: '0.5rem' }}>Winnings & Participation Summary</h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Track your lifetime payouts and current draw eligibility.</p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem' }}>
                <div style={{ padding: '2rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                  <h3 style={{ fontSize: '1.1rem', color: '#ccc', marginBottom: '0.5rem' }}>Total Lifetime Won</h3>
                  <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--primary)', margin: '0.5rem 0' }}>${user.winnings?.reduce((sum, w) => sum + (w.amount || 0), 0).toFixed(2) || '0.00'}</p>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>* Includes pending payouts</p>
                </div>

                <div style={{ padding: '2rem', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                  <h3 style={{ fontSize: '1.1rem', color: '#ccc', marginBottom: '0.5rem' }}>Upcoming Draw</h3>
                  <p style={{ fontSize: '1.4rem', fontWeight: 'bold', margin: '0.5rem 0', color: '#fff' }}>End of {new Date().toLocaleString('default', { month: 'long' })}</p>
                  <div style={{ marginTop: '1rem', padding: '0.5rem 1rem', display: 'inline-block', borderRadius: '20px', background: scores.length >= 5 && user.subscription?.status === 'active' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', color: scores.length >= 5 && user.subscription?.status === 'active' ? 'var(--primary)' : '#ef4444', border: `1px solid ${scores.length >= 5 && user.subscription?.status === 'active' ? 'var(--primary)' : '#ef4444'}` }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>{scores.length >= 5 && user.subscription?.status === 'active' ? 'Entry Qualified' : 'Missing Requirements'}</span>
                  </div>
                </div>

                <div style={{ padding: '2rem', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                  <h3 style={{ fontSize: '1.1rem', color: '#ccc', marginBottom: '0.5rem' }}>Your Activity</h3>
                  <p style={{ margin: '1rem 0 0.5rem', color: '#fff', fontSize: '1.1rem' }}><strong style={{ color: 'var(--primary)', fontSize: '1.4rem', marginRight: '8px' }}>{scores.length}</strong> Rounds Logged</p>
                  <p style={{ margin: '0', color: '#fff', fontSize: '1.1rem' }}><strong style={{ color: 'var(--primary)', fontSize: '1.4rem', marginRight: '8px' }}>{user.winnings?.length || 0}</strong> Draws Won</p>
                </div>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px' }}>
              <h2 style={{ marginBottom: '2rem' }}>Your Winning History</h2>
              {!user.winnings || user.winnings.length === 0 ? (
                <div style={{ padding: '3rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px dashed rgba(255,255,255,0.1)' }}>
                  <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>You haven't won any draws yet. Keep logging your scores to participate in the next draw!</p>
                </div>
              ) : (
                <div className="winnings-list">
                  {user.winnings.map((win, idx) => (
                    <div key={idx} className="winning-card" style={{ marginBottom: '1.5rem', background: 'rgba(255,255,255,0.03)', padding: '2rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                          <h3 style={{ marginBottom: '0.5rem', fontSize: '1.3rem' }}>{win.draw?.prizeDescription || 'Monthly Jackpot Draw'}</h3>
                          <p style={{ margin: 0, color: 'var(--text-muted)' }}>Won on: {new Date(win.dateWon).toLocaleDateString()}</p>
                          <div style={{ marginTop: '1.5rem' }}>
                            <span className={`status-badge ${win.proofStatus}`} style={{ padding: '0.4rem 1rem', fontSize: '0.9rem' }}>
                              {win.proofStatus === 'paid' ? 'Paid' : (win.proofStatus === 'pending' ? 'Verification Pending' : (win.proofStatus === 'verified' ? 'Verified (Awaiting Payment)' : win.proofStatus))}
                            </span>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', background: 'rgba(16, 185, 129, 0.05)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.2)', minWidth: '150px' }}>
                          <span style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--primary)', display: 'block' }}>${(win.amount || 0).toFixed(2)}</span>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '5px', display: 'block' }}>Payout</span>
                        </div>
                      </div>

                      {win.proofStatus === 'pending' && (!win.proofUrl) && (
                        <div className="upload-section" style={{ marginTop: '1.5rem', padding: '1rem', border: '1px dashed #555', borderRadius: '8px' }}>
                          <h4>Upload Proof (ID/Scorecard)</h4>
                          <input type="file" onChange={e => setUploadFile(e.target.files[0])} style={{ marginTop: '0.5rem', marginBottom: '1rem', display: 'block' }} />
                          <button className="btn-primary" onClick={() => handleProofUpload(win.draw?._id || win.draw)}><Upload size={16} style={{ display: 'inline', marginRight: '5px' }} /> Upload</button>
                        </div>
                      )}
                      {win.proofUrl && win.proofStatus === 'pending' && (
                        <p style={{ marginTop: '1rem', color: 'var(--primary)', fontSize: '0.9rem' }}>Proof uploaded. Awaiting admin review.</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'draw-entry' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tab-content">
            <div className="glass-panel" style={{ padding: '2.5rem', width: '100%', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
              <h2>Your Monthly Draw Entry</h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Every month, your entry is automatically generated from your last 5 logged rounds.</p>

              <div style={{ padding: '1.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid var(--primary)', display: 'inline-block' }}>
                <h3 style={{ color: 'var(--primary)', marginBottom: '1.5rem' }}>Current Active Numbers</h3>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  {scores.slice(0, 5).map((score, i) => (
                    <div key={i} title={`${score.courseName} (${new Date(score.date).toLocaleDateString()})`} style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', border: '2px solid var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 'bold', boxShadow: '0 0 15px rgba(16, 185, 129, 0.2)' }}>
                      {score.stablefordPoints}
                    </div>
                  ))}
                  {Array.from({ length: Math.max(0, 5 - scores.length) }).map((_, i) => (
                    <div key={`empty-${i}`} style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(255, 255, 255, 0.05)', border: '2px dashed #555', color: '#555', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>
                      Empty
                    </div>
                  ))}
                </div>
                {scores.length < 5 && (
                  <p style={{ marginTop: '1.5rem', color: '#ef4444', fontSize: '0.9rem' }}>You have {5 - scores.length} empty slots. Log more rounds to complete your entry!</p>
                )}
                {scores.length >= 5 && (
                  <p style={{ marginTop: '1.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Your entry is complete and ready for the simulation engine.</p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </>
  );
}
