
"use client";

import Link from 'next/link';
import { Shield, AlertCircle, LayoutDashboard, Radio, Wifi, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';

export default function LandingPage() {
  return (
    <div className="landing-container">
      <header className="hero-section">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="branding"
        >
          <div className="logo-wrapper">
            <Shield size={48} className="text-red-500" />
            <div className="pulse-ring"></div>
          </div>
          <h1>AAPDA MATRIX</h1>
          <p className="tagline">Synthetic Emergency Triage & Coordination Prototype</p>
          <span className="prototype-pill">In-Memory Demo Store — Not an Operational Dispatch Service</span>
        </motion.div>
      </header>

      <main className="choices-grid">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Link href="/sos" className="choice-card victim">
            <div className="card-icon">
              <AlertCircle size={40} />
            </div>
            <div className="card-content">
              <h2>I NEED HELP</h2>
              <p>Victim Port - Report Emergency SOS</p>
              <ul className="features">
                <li><Wifi size={14} /> One-Tap SOS</li>
                <li><Radio size={14} /> Bluetooth Mesh Mode</li>
                <li><MapPin size={14} /> Auto-Location</li>
              </ul>
            </div>
            <div className="card-action">Open Victim App →</div>
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Link href="/dashboard" className="choice-card authority">
            <div className="card-icon">
              <LayoutDashboard size={40} />
            </div>
            <div className="card-content">
              <h2>COMMAND CENTER</h2>
              <p>Authority Portal - Rescue Coordination</p>
              <ul className="features">
                <li><Shield size={14} /> AI Triage Engine</li>
                <li><MapPin size={14} /> Real-time Mapping</li>
                <li><AlertCircle size={14} /> Incident Management</li>
              </ul>
            </div>
            <div className="card-action">Enter Dashboard →</div>
          </Link>
        </motion.div>
      </main>

      <footer className="landing-footer">
        <p>Built for synthetic disaster-response triage evaluation.</p>
      </footer>
    </div>
  );
}
