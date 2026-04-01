import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Target, Heart, Trophy, ArrowRight } from 'lucide-react';
import './Landing.css';

export default function Landing() {
  return (
    <div className="landing-container">
      <nav className="glass-nav">
        <div className="brand">
          <Target className="brand-icon" />
          <span>Fairway Impact</span>
        </div>
        <div className="nav-links">
          <Link to="/charities">Our Impact</Link>
          <Link to="/login" className="btn-primary">Sign In</Link>
        </div>
      </nav>

      <main>
        <section className="hero">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="hero-content"
          >
            <h1>Play With Purpose.</h1>
            <p className="hero-subtitle">
              Transform every swing into positive change. Track your Stableford scores,
              participate in exclusive monthly draws, and support the causes you care about.
            </p>
            <motion.div
              className="action-buttons"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}
            >
              <Link to="/login" className="btn-primary" style={{ padding: '1rem 2.5rem', fontSize: '1.2rem', textDecoration: 'none' }}>
                Subscribe Now
              </Link>
              <Link to="/charities" className="btn-secondary" style={{ padding: '1rem 2.5rem', fontSize: '1.2rem', textDecoration: 'none', background: 'transparent', border: '2px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '4px' }}>
                View Charities
              </Link>
            </motion.div>
          </motion.div>
        </section>

        <section className="features">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="feature-card glass-panel"
          >
            <Trophy className="feature-icon text-primary" style={{ color: '#10b981' }} />
            <h3>Track Performance</h3>
            <p>Log your Stableford scores effortlessly and climb the leaderboard.</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="feature-card glass-panel"
          >
            <Heart className="feature-icon text-secondary" style={{ color: '#3b82f6' }} />
            <h3>Direct Impact</h3>
            <p>A portion of your subscription goes directly to your chosen charity.</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            className="feature-card glass-panel"
          >
            <Target className="feature-icon" style={{ color: '#f59e0b' }} />
            <h3>Monthly Draws</h3>
            <p>Every logged round is an entry to win premium golf gear.</p>
          </motion.div>
        </section>

        <section className="mechanics">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="mechanics-header"
          >
            <h2>How The Draw Works</h2>
            <p>Your guide to winning premium gear while giving back.</p>
          </motion.div>
          <div className="mechanics-grid">
            <motion.div
              className="mechanic-step glass-panel"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              whileHover={{ scale: 1.05 }}
            >
              <div className="step-number">1</div>
              <h4>Subscribe</h4>
              <p>Join the platform, pick a plan, and select your charity to support.</p>
            </motion.div>
            <motion.div
              className="mechanic-step glass-panel"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              whileHover={{ scale: 1.05 }}
            >
              <div className="step-number">2</div>
              <h4>Play & Log</h4>
              <p>Every golf round you play and log earns you an entry into the draw.</p>
            </motion.div>
            <motion.div
              className="mechanic-step glass-panel"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              whileHover={{ scale: 1.05 }}
            >
              <div className="step-number">3</div>
              <h4>Win Big</h4>
              <p>At the end of the month, a random active subscriber wins the prize pool!</p>
            </motion.div>
          </div>
        </section>
      </main>
    </div>
  );
}
