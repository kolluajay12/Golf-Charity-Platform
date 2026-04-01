import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { Loader2, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import './Charities.css';

export default function Charities() {
  const [charities, setCharities] = useState([]);
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('az');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [charitiesRes, eventsRes] = await Promise.all([
          axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/charities'),
          axios.get('https://golf-charity-platform-2-ub7e.onrender.com/api/events')
        ]);
        setCharities(charitiesRes.data);
        setEvents(eventsRes.data);
      } catch (err) {
        console.error(err);
        toast.error('Failed to fetch data');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSelectCharity = async (charityId) => {
    if (!charityId) {
      toast.error('Cannot select. Database not seeded.');
      return;
    }
    const loadingToast = toast.loading('Selecting charity...');
    try {
      const token = localStorage.getItem('token');
      if (!token) return navigate('/login');

      const res = await axios.put('https://golf-charity-platform-2-ub7e.onrender.com/api/auth/profile',
        { supportedCharity: charityId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      localStorage.setItem('user', JSON.stringify(res.data));
      toast.success('Charity selected successfully!', { id: loadingToast });
      navigate('/dashboard?tab=profile');
    } catch (err) {
      console.error(err);
      toast.error('Failed to select charity', { id: loadingToast });
    }
  };

  const filteredCharities = charities
    .filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()) || c.description.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      if (filterType === 'raisedHigh') return b.totalRaised - a.totalRaised;
      if (filterType === 'raisedLow') return a.totalRaised - b.totalRaised;
      return a.name.localeCompare(b.name);
    });

  return (
    <>
      <Header />
      <div className="charities-container">
        <div className="charities-header">
          <h1>Make an Impact</h1>
          <p>Select a charity to link with your subscription. A percentage of your monthly fee goes directly to them.</p>
          {events.length > 0 && (
            <button
              onClick={() => document.getElementById('upcoming-events')?.scrollIntoView({ behavior: 'smooth' })}
              className="btn-secondary"
              style={{ padding: '0.8rem 1.5rem', marginTop: '1rem', background: 'transparent', border: '1px solid var(--primary)', color: 'var(--primary)', cursor: 'pointer', borderRadius: '4px' }}
            >
              View Upcoming Events
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <input type="search" placeholder="Search charities..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ padding: '0.8rem', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.2)', background: '#0d0c0cff', color: '#fff', minWidth: '300px' }} />
          <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ padding: '0.8rem', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.2)', background: '#0d0c0cff', color: '#fff' }}>
            <option value="az">A-Z Name</option>
            <option value="raisedHigh">Highest Raised</option>
            <option value="raisedLow">Lowest Raised</option>
          </select>
        </div>

        <div className="charities-grid">
          {isLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem', gridColumn: '1 / -1' }}>
              <Loader2 size={40} className="spinner" style={{ color: 'var(--primary)' }} />
            </div>
          ) : filteredCharities.length === 0 ? (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }} className="glass-panel">
              <h3>{charities.length === 0 ? "No Charities Available" : "No charities match your search."}</h3>
              <p style={{ marginTop: '0.5rem' }}>{charities.length === 0 ? "We are currently updating our partner list." : "Try adjusting your filters."}</p>
            </div>
          ) : (
            filteredCharities.map((c, idx) => (
              <motion.div
                key={idx}
                className="charity-card glass-panel"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.1 }}
              >
                <div className="charity-banner" style={{ background: c.imageUrl ? `url(${c.imageUrl}) center/cover` : (c.banner || 'var(--card-bg)') }}></div>
                <div className="charity-content">
                  <h3>{c.name}</h3>
                  <p>{c.description}</p>
                  <div className="charity-stats">
                    <span>Raised so far:</span>
                    <strong>${c.totalRaised.toLocaleString()}</strong>
                  </div>
                  <button onClick={() => handleSelectCharity(c._id)} className="btn-primary" style={{ width: '100%', marginTop: '1.5rem' }}>Support this Cause</button>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {events.length > 0 && (
          <div id="upcoming-events" className="upcoming-events-section" style={{ marginTop: '5rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '3rem' }}>
            <h2 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
              <Calendar size={28} className="text-primary" /> Upcoming Charity Events
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
              {events.map((ev, i) => (
                <motion.div
                  key={ev._id}
                  className="glass-panel"
                  style={{ padding: '2rem', border: '1px solid rgba(16, 185, 129, 0.2)' }}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                >
                  <h3 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.3rem' }}>{ev.title}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>{new Date(ev.date).toLocaleDateString()} {ev.location && `| ${ev.location}`}</p>
                  <p style={{ fontSize: '1rem', lineHeight: '1.5' }}>{ev.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
