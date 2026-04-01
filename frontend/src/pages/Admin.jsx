import React, { useEffect, useState } from 'react';
import Header from '../components/Header';
import { Users, CreditCard, Activity, ChevronRight, CheckCircle, Trash2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Admin.css';

export default function Admin() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [dataList, setDataList] = useState([]);
  const [error, setError] = useState('');
  const [simulateForm, setSimulateForm] = useState({
    monthYear: new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
    prizeDescription: 'Monthly Jackpot Draw',
    logicType: 'random',
    jackpotRollover: 0
  });
  const [simulatedResult, setSimulatedResult] = useState(null);
  const [editingCharityId, setEditingCharityId] = useState(null);
  const [editCharityForm, setEditCharityForm] = useState({ name: '', description: '', totalRaised: 0 });
  const [historicDraws, setHistoricDraws] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [eventForm, setEventForm] = useState({ title: '', description: '', date: '', location: '', charity: '' });
  const [editingEventId, setEditingEventId] = useState(null);

  const navigate = useNavigate();

  const token = localStorage.getItem('token');

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user || user.role !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchStats();
  }, [navigate]);

  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'charities') fetchCharities();
    if (activeTab === 'draws') fetchDraws();
    if (activeTab === 'proofs') fetchProofs();
    if (activeTab === 'events') fetchEvents();
  }, [activeTab]);

  const fetchStats = async () => {
    try {
      const res = await axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } });
      setStats(res.data);
    } catch (err) { toast.error('Failed to load stats'); }
  };

  const fetchUsers = async () => {
    try {
      const res = await axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/admin/users', { headers: { Authorization: `Bearer ${token}` } });
      setDataList(res.data);
    } catch (err) { toast.error('Failed to load users'); }
  };

  const fetchCharities = async () => {
    try {
      const res = await axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/admin/charities', { headers: { Authorization: `Bearer ${token}` } });
      setDataList(res.data);
    } catch (err) { toast.error('Failed to load charities'); }
  };

  const fetchEvents = async () => {
    try {
      const res = await axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/events');
      setDataList(res.data);
    } catch (err) { toast.error('Failed to load events'); }
  };

  const fetchDraws = async () => {
    try {
      const res = await axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/admin/draws', { headers: { Authorization: `Bearer ${token}` } });
      setDataList(res.data);
    } catch (err) { toast.error('Failed to load draws'); }
  };

  const fetchProofs = async () => {
    try {
      const res = await axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/admin/proofs', { headers: { Authorization: `Bearer ${token}` } });
      setDataList(res.data);
      const resDraws = await axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/admin/draws', { headers: { Authorization: `Bearer ${token}` } });
      setHistoricDraws(resDraws.data);
    } catch (err) { toast.error('Failed to load proofs'); }
  };

  const handleSimulate = async () => {
    setIsProcessing(true);
    const loadingId = toast.loading('Simulating draw...');
    try {
      const res = await axios.post('https://golf-charity-platform-2-ub7e.onrender.com/api/admin/draws/simulate', { logicType: simulateForm.logicType }, { headers: { Authorization: `Bearer ${token}` } });
      setSimulatedResult(res.data);
      toast.success('Simulation generated', { id: loadingId });
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Simulation failed', { id: loadingId });
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePublish = async () => {
    if (!window.confirm("Publishing will finalize the draw and distribute winnings. Proceed?")) return;
    setIsProcessing(true);
    const loadingId = toast.loading('Publishing results...');
    try {
      await axios.post('https://golf-charity-platform-2-ub7e.onrender.com/api/admin/draws/publish', {
        ...simulateForm,
        winningNumbers: simulatedResult.winningNumbers,
        winners: simulatedResult.winners
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Draw Published!', { id: loadingId });
      setSimulatedResult(null);
      fetchDraws();
    } catch (err) {
      toast.error('Failed to publish', { id: loadingId });
    } finally {
      setIsProcessing(false);
    }
  };

  const createCharity = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = { name: fd.get('name'), description: fd.get('description'), totalRaised: fd.get('totalRaised') || 0 };
    const loadingId = toast.loading('Creating charity...');
    try {
      await axios.post('https://golf-charity-platform-2-ub7e.onrender.com/api/admin/charities', body, { headers: { Authorization: `Bearer ${token}` } });
      fetchCharities();
      e.target.reset();
      toast.success('Charity created!', { id: loadingId });
    } catch (err) { toast.error('Error adding charity', { id: loadingId }); }
  };

  const updateCharity = async (e) => {
    e.preventDefault();
    const loadingId = toast.loading('Updating charity...');
    try {
      await axios.put(`https://golf-charity-platform-2-ub7e.onrender.com/api/admin/charities/${editingCharityId}`, editCharityForm, { headers: { Authorization: `Bearer ${token}` } });
      setEditingCharityId(null);
      fetchCharities();
      toast.success('Charity updated', { id: loadingId });
    } catch (err) { toast.error('Error updating charity', { id: loadingId }); }
  };

  const deleteCharity = async (id) => {
    if (!window.confirm('Delete this charity?')) return;
    const loadingId = toast.loading('Deleting charity...');
    try {
      await axios.delete(`https://golf-charity-platform-2-ub7e.onrender.com/api/admin/charities/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      fetchCharities();
      toast.success('Charity deleted', { id: loadingId });
    } catch (err) { toast.error('Error deleting charity', { id: loadingId }); }
  };

  const createEvent = async (e) => {
    e.preventDefault();
    const loadingId = toast.loading('Creating event...');
    const payload = { ...eventForm };
    if (!payload.charity) delete payload.charity;
    try {
      await axios.post('https://golf-charity-platform-2-ub7e.onrender.com/api/events', payload, { headers: { Authorization: `Bearer ${token}` } });
      fetchEvents();
      setEventForm({ title: '', description: '', date: '', location: '', charity: '' });
      toast.success('Event created!', { id: loadingId });
    } catch (err) { toast.error('Error creating event', { id: loadingId }); }
  };

  const updateEvent = async (e) => {
    e.preventDefault();
    const loadingId = toast.loading('Updating event...');
    const payload = { ...eventForm };
    if (!payload.charity) delete payload.charity;
    try {
      await axios.put(`https://golf-charity-platform-2-ub7e.onrender.com/api/events/${editingEventId}`, payload, { headers: { Authorization: `Bearer ${token}` } });
      setEditingEventId(null);
      fetchEvents();
      setEventForm({ title: '', description: '', date: '', location: '', charity: '' });
      toast.success('Event updated!', { id: loadingId });
    } catch (err) { toast.error('Error updating event', { id: loadingId }); }
  };

  const deleteEvent = async (id) => {
    if (!window.confirm('Delete this event?')) return;
    const loadingId = toast.loading('Deleting event...');
    try {
      await axios.delete(`https://golf-charity-platform-2-ub7e.onrender.com/api/events/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      fetchEvents();
      toast.success('Event deleted', { id: loadingId });
    } catch (err) { toast.error('Error deleting event', { id: loadingId }); }
  };

  const toggleSubscription = async (id, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    const loadingId = toast.loading('Updating subscription...');
    try {
      await axios.put(`https://golf-charity-platform-2-ub7e.onrender.com/api/admin/users/${id}/subscription`, { status: newStatus }, { headers: { Authorization: `Bearer ${token}` } });
      fetchUsers();
      toast.success(`Subscription ${newStatus}`, { id: loadingId });
    } catch (err) { toast.error('Error updating subscription', { id: loadingId }); }
  };

  const updateProofStatus = async (id, status) => {
    const loadingId = toast.loading(`Marking as ${status}...`);
    try {
      await axios.put(`https://golf-charity-platform-2-ub7e.onrender.com/api/admin/proofs/${id}/status`, { status, reviewNotes: 'Reviewed by admin' }, { headers: { Authorization: `Bearer ${token}` } });
      fetchProofs();
      toast.success(`Proof ${status}`, { id: loadingId });
    } catch (err) { toast.error('Error updating proof', { id: loadingId }); }
  };

  return (
    <>
      <Header />
      {error && <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.2)', borderBottom: '1px solid #ef4444', color: '#fff', textAlign: 'center' }}>Error: {error}. Please check backend logs or refresh.</div>}
      <div className="admin-container">
        <header className="admin-header">
          <h1>Admin Command Center</h1>
          <p>Comprehensive platform management.</p>
        </header>

        <div className="admin-layout">
          <aside className="admin-sidebar glass-panel">
            <button className={activeTab === 'overview' ? 'active' : ''} onClick={() => setActiveTab('overview')}>Overview <ChevronRight size={16} /></button>
            <button className={activeTab === 'users' ? 'active' : ''} onClick={() => setActiveTab('users')}>Users <ChevronRight size={16} /></button>
            <button className={activeTab === 'charities' ? 'active' : ''} onClick={() => setActiveTab('charities')}>Charities <ChevronRight size={16} /></button>
            <button className={activeTab === 'events' ? 'active' : ''} onClick={() => { setActiveTab('events'); setEventForm({ title: '', description: '', date: '', location: '', charity: '' }); setEditingEventId(null); }}>Events <ChevronRight size={16} /></button>
            <button className={activeTab === 'draws' ? 'active' : ''} onClick={() => setActiveTab('draws')}>Draw Engine <ChevronRight size={16} /></button>
            <button className={activeTab === 'proofs' ? 'active' : ''} onClick={() => setActiveTab('proofs')}>Verifications <ChevronRight size={16} /></button>
          </aside>

          <main className="admin-content glass-panel">
            {activeTab === 'overview' && stats && (
              <div className="admin-stats-grid">
                <div className="admin-stat-card">
                  <Users className="stat-icon text-primary" />
                  <div className="stat-info">
                    <h3>Total Users</h3>
                    <span className="stat-value">{stats.userCount}</span>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <CreditCard className="stat-icon" style={{ color: '#8b5cf6' }} />
                  <div className="stat-info">
                    <h3>Active Subscriptions</h3>
                    <span className="stat-value">{stats.activeSubs}</span>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <Activity className="stat-icon" style={{ color: '#f59e0b' }} />
                  <div className="stat-info">
                    <h3>Scores Logged</h3>
                    <span className="stat-value">{stats.totalScores}</span>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <CheckCircle className="stat-icon" style={{ color: '#ef4444' }} />
                  <div className="stat-info">
                    <h3>Pending Proofs</h3>
                    <span className="stat-value">{stats.pendingProofsCount}</span>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <Activity className="stat-icon" style={{ color: '#ec4899' }} />
                  <div className="stat-info">
                    <h3 style={{ fontSize: '0.9rem' }}>Active Prize Pool</h3>
                    <span className="stat-value" style={{ color: 'var(--primary)' }}>${stats.totalPrizePool?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <CreditCard className="stat-icon" style={{ color: '#10b981' }} />
                  <div className="stat-info">
                    <h3 style={{ fontSize: '0.9rem' }}>Active Charity Contributions</h3>
                    <span className="stat-value" style={{ color: '#10b981' }}>${stats.totalCharityContribution?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <Users className="stat-icon" style={{ color: '#3b82f6' }} />
                  <div className="stat-info">
                    <h3>Total Published Draws</h3>
                    <span className="stat-value">{stats.totalDraws || 0}</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div className="admin-table-wrapper">
                <h2>User Management</h2>
                <table className="admin-table">
                  <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {dataList.map(u => (
                      <tr key={u._id}>
                        <td>{u.name}</td><td>{u.email}</td><td>{u.role}</td>
                        <td><span className={`badge ${u.subscription?.status || 'inactive'}`}>{u.subscription?.status || 'inactive'}</span></td>
                        <td>
                          {u.role !== 'admin' && (
                            <button className="text-secondary" style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '0.9rem' }} onClick={() => toggleSubscription(u._id, u.subscription?.status)}>
                              {u.subscription?.status === 'active' ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'charities' && (
              <div className="admin-table-wrapper">
                <h2>Manage Charities</h2>
                <form onSubmit={createCharity} className="add-charity-form">
                  <input name="name" placeholder="Charity Name" required />
                  <input name="description" placeholder="Description" required />
                  <input type="number" name="totalRaised" placeholder="Starting Amount" />
                  <button type="submit" className="btn-primary">Add Charity</button>
                </form>
                <table className="admin-table mt-4">
                  <thead><tr><th>Name</th><th>Description</th><th>Raised</th><th>Actions</th></tr></thead>
                  <tbody>
                    {dataList.map(c => (
                      <tr key={c._id}>
                        {editingCharityId === c._id ? (
                          <td colSpan="4">
                            <form onSubmit={updateCharity} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                              <input type="text" value={editCharityForm.name} onChange={e => setEditCharityForm({ ...editCharityForm, name: e.target.value })} style={{ flex: 1, padding: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid #555', color: '#fff', borderRadius: '4px' }} required />
                              <input type="text" value={editCharityForm.description} onChange={e => setEditCharityForm({ ...editCharityForm, description: e.target.value })} style={{ flex: 2, padding: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid #555', color: '#fff', borderRadius: '4px' }} required />
                              <input type="number" value={editCharityForm.totalRaised} onChange={e => setEditCharityForm({ ...editCharityForm, totalRaised: e.target.value })} style={{ width: '100px', padding: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid #555', color: '#fff', borderRadius: '4px' }} required />
                              <button type="submit" style={{ background: '#10b981', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer' }}>Save</button>
                              <button type="button" onClick={() => setEditingCharityId(null)} style={{ background: 'transparent', color: '#ccc', border: '1px solid #555', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer' }}>Cancel</button>
                            </form>
                          </td>
                        ) : (
                          <>
                            <td>{c.name}</td><td>{c.description}</td><td>${c.totalRaised}</td>
                            <td>
                              <div style={{ display: 'flex', gap: '10px' }}>
                                <button onClick={() => { setEditingCharityId(c._id); setEditCharityForm({ name: c.name, description: c.description, totalRaised: c.totalRaised || 0 }); }} style={{ background: 'transparent', border: 'none', color: '#3b82f6', cursor: 'pointer', fontSize: '0.9rem' }}>
                                  Edit
                                </button>
                                <button onClick={() => deleteCharity(c._id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}>
                                  <Trash2 size={18} />
                                </button>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'events' && (
              <div className="admin-table-wrapper">
                <h2>Manage Upcoming Events</h2>
                <form onSubmit={editingEventId ? updateEvent : createEvent} className="add-charity-form" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <input type="text" value={eventForm.title} onChange={e => setEventForm({ ...eventForm, title: e.target.value })} placeholder="Event Title" required />
                  <input type="date" value={eventForm.date} onChange={e => setEventForm({ ...eventForm, date: e.target.value })} required />
                  <input type="text" value={eventForm.description} onChange={e => setEventForm({ ...eventForm, description: e.target.value })} placeholder="Description" required style={{ gridColumn: '1 / -1' }} />
                  <input type="text" value={eventForm.location} onChange={e => setEventForm({ ...eventForm, location: e.target.value })} placeholder="Location" />
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="submit" className="btn-primary" style={{ flex: 1 }}>{editingEventId ? 'Update Event' : 'Add Event'}</button>
                    {editingEventId && <button type="button" onClick={() => { setEditingEventId(null); setEventForm({ title: '', description: '', date: '', location: '', charity: '' }); }} style={{ background: 'transparent', color: '#ccc', border: '1px solid #555', padding: '8px 12px', borderRadius: '4px' }}>Cancel</button>}
                  </div>
                </form>
                <table className="admin-table mt-4">
                  <thead><tr><th>Title</th><th>Date</th><th>Location</th><th>Actions</th></tr></thead>
                  <tbody>
                    {dataList.map(ev => (
                      <tr key={ev._id}>
                        <td>{ev.title}</td>
                        <td>{new Date(ev.date).toLocaleDateString()}</td>
                        <td>{ev.location}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '10px' }}>
                            <button onClick={() => { setEditingEventId(ev._id); setEventForm({ title: ev.title, description: ev.description, date: ev.date.split('T')[0], location: ev.location, charity: ev.charity?._id || '' }); }} style={{ background: 'transparent', border: 'none', color: '#3b82f6', cursor: 'pointer', fontSize: '0.9rem' }}>Edit</button>
                            <button onClick={() => deleteEvent(ev._id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={18} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {dataList.length === 0 && <tr><td colSpan="4" style={{ textAlign: 'center' }}>No events found.</td></tr>}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'draws' && (
              <div className="admin-table-wrapper">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h2>Draw Engine</h2>
                </div>

                <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem', border: '1px solid var(--primary)', background: 'rgba(16, 185, 129, 0.05)' }}>
                  <h3 style={{ marginBottom: '1rem' }}>Run New Draw</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                    <div>
                      <label>Month / Year</label>
                      <input type="text" value={simulateForm.monthYear} onChange={e => setSimulateForm({ ...simulateForm, monthYear: e.target.value })} style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem', background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid #555' }} />
                    </div>
                    <div>
                      <label>Prize Title</label>
                      <input type="text" value={simulateForm.prizeDescription} onChange={e => setSimulateForm({ ...simulateForm, prizeDescription: e.target.value })} style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem', background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid #555' }} />
                    </div>
                    <div>
                      <label>Draw Logic</label>
                      <select value={simulateForm.logicType} onChange={e => setSimulateForm({ ...simulateForm, logicType: e.target.value })} style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem', background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid #555' }}>
                        <option value="random">Standard Random</option>
                        <option value="algorithmic">Algorithmic (Score Weighted)</option>
                      </select>
                    </div>
                    <div>
                      <label>Rollover Jackpot ($)</label>
                      <input type="number" value={simulateForm.jackpotRollover} onChange={e => setSimulateForm({ ...simulateForm, jackpotRollover: Number(e.target.value) })} style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem', background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid #555' }} />
                    </div>
                  </div>



                  {!simulatedResult ? (
                    <button className="btn-primary" disabled={isProcessing} onClick={handleSimulate}>
                      {isProcessing ? 'Simulating...' : 'Simulate Draw Results'}
                    </button>
                  ) : (
                    <div style={{ padding: '1.5rem', background: 'rgba(0,0,0,0.2)', border: '1px dashed var(--primary)', borderRadius: '8px' }}>
                      <h4 style={{ color: 'var(--primary)', marginBottom: '1rem', fontSize: '1.5rem' }}>Simulation Result (Draft)</h4>
                      <p style={{ fontSize: '1.2rem', marginBottom: '1rem' }}><strong>Drawn Numbers:</strong> {simulatedResult.winningNumbers.join(', ')}</p>

                      <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', marginBottom: '1.5rem' }}>
                        <p style={{ margin: 0, fontSize: '1.1rem' }}><strong>Base Pool Generated:</strong> ${simulatedResult.totalPoolGenerated.toFixed(2)}</p>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1.5rem', textAlign: 'center' }}>
                        <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--primary)', borderRadius: '8px' }}>
                          <h5 style={{ color: 'var(--primary)', fontSize: '1.1rem' }}>Match 5 (40% + Jackpot)</h5>
                          <p style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Total Tier: ${simulatedResult.splitPrizes.match5Total.toFixed(2)}</p>
                          <p style={{ margin: '0.5rem 0', color: '#fff' }}>{simulatedResult.matchCounts[5]} Winner(s)</p>
                          <p style={{ color: 'var(--primary)' }}>Payout: ${simulatedResult.splitPrizes.match5Individual.toFixed(2)} each</p>
                          {simulatedResult.matchCounts[5] === 0 && <span style={{ fontSize: '0.8rem', color: '#ef4444' }}>* Rolls over to next month</span>}
                        </div>
                        <div style={{ padding: '1rem', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid #555', borderRadius: '8px' }}>
                          <h5 style={{ color: '#fff', fontSize: '1.1rem' }}>Match 4 (35%)</h5>
                          <p style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Total Tier: ${simulatedResult.splitPrizes.match4Total.toFixed(2)}</p>
                          <p style={{ margin: '0.5rem 0', color: '#fff' }}>{simulatedResult.matchCounts[4]} Winner(s)</p>
                          <p style={{ color: '#fff' }}>Payout: ${simulatedResult.splitPrizes.match4Individual.toFixed(2)} each</p>
                          {simulatedResult.matchCounts[4] === 0 && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>* Charity retains funds</span>}
                        </div>
                        <div style={{ padding: '1rem', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid #555', borderRadius: '8px' }}>
                          <h5 style={{ color: '#fff', fontSize: '1.1rem' }}>Match 3 (25%)</h5>
                          <p style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Total Tier: ${simulatedResult.splitPrizes.match3Total.toFixed(2)}</p>
                          <p style={{ margin: '0.5rem 0', color: '#fff' }}>{simulatedResult.matchCounts[3]} Winner(s)</p>
                          <p style={{ color: '#fff' }}>Payout: ${simulatedResult.splitPrizes.match3Individual.toFixed(2)} each</p>
                          {simulatedResult.matchCounts[3] === 0 && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>* Charity retains funds</span>}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '1rem' }}>
                        <button className="btn-primary" disabled={isProcessing} onClick={handlePublish}>
                          {isProcessing ? 'Publishing...' : 'Publish Official Results'}
                        </button>
                        <button className="btn-secondary" disabled={isProcessing} onClick={() => setSimulatedResult(null)}>Discard Simulation</button>
                      </div>
                    </div>
                  )}

                </div>

                <h3>Past Draws</h3>
                <table className="admin-table">
                  <thead><tr><th>Month</th><th>Prize</th><th>Status</th><th>Date</th></tr></thead>
                  <tbody>
                    {dataList.map(d => (
                      <tr key={d._id}>
                        <td>{d.monthYear}</td><td>{d.prizeDescription}</td>
                        <td>{d.status || 'published'}</td>
                        <td>{new Date(d.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {dataList.length === 0 && <tr><td colSpan="4" style={{ textAlign: 'center' }}>No past draws</td></tr>}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'proofs' && (
              <div className="admin-table-wrapper">
                <h2>Pending Proofs</h2>
                {dataList.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>No pending proofs.</p> : (
                  <table className="admin-table">
                    <thead><tr><th>User</th><th>Draw</th><th>Screenshot</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      {dataList.map(p => (
                        <tr key={p._id}>
                          <td>{p.user?.name}</td><td>{p.draw?.monthYear}</td>
                          <td><a href={p.fileUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>View ID/Proof</a></td>
                          <td><span className={`badge ${p.status}`}>{p.status}</span></td>
                          <td>
                            {p.status === 'pending' && (
                              <div style={{ display: 'flex', gap: '10px' }}>
                                <button onClick={() => updateProofStatus(p._id, 'approved')} style={{ background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer' }}>Approve Proof</button>
                                <button onClick={() => updateProofStatus(p._id, 'rejected')} style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer' }}>Reject</button>
                              </div>
                            )}
                            {p.status === 'approved' && (
                              <div style={{ display: 'flex', gap: '10px' }}>
                                <button onClick={() => updateProofStatus(p._id, 'paid')} style={{ background: '#10b981', color: '#fff', border: 'none', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer' }}>Mark as Paid</button>
                              </div>
                            )}
                            {(p.status === 'paid' || p.status === 'rejected') && <span style={{ color: 'var(--text-muted)' }}>{p.status === 'paid' ? 'Verified & Paid' : 'Rejected'}</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                <div style={{ marginTop: '3rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '2rem' }}>
                  <h2>Global Winners Registry</h2>
                  <table className="admin-table mt-4">
                    <thead><tr><th>Player</th><th>Email</th><th>Draw Month</th><th>Prize Tier</th><th>Payout Amount</th></tr></thead>
                    <tbody>
                      {historicDraws.flatMap(draw =>
                        draw.winners.map(w => (
                          <tr key={`${draw._id}-${w.user?._id}`}>
                            <td>{w.user?.name}</td>
                            <td>{w.user?.email}</td>
                            <td>{draw.monthYear}</td>
                            <td><span style={{ color: 'var(--primary)' }}>Match {w.matchedCount}</span></td>
                            <td><strong style={{ color: '#10b981' }}>${(w.prizeAmount || 0).toFixed(2)}</strong></td>
                          </tr>
                        ))
                      )}
                      {historicDraws.flatMap(d => d.winners).length === 0 && (
                        <tr><td colSpan="5" style={{ textAlign: 'center', color: '#555' }}>No historical winners yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </>
  );
}
