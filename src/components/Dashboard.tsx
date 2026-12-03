
"use client";

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { AlertCircle, MapPin, Battery, WifiOff, Shield, Users, Activity, Radio, ChevronRight, Bell, Settings, Search, Globe, ChevronDown, Terminal, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SOS } from '@/lib/store';
import { clsx } from 'clsx';

const SOSMap = dynamic(() => import('./SOSMap'), { ssr: false });

export default function Dashboard() {
  const [alerts, setAlerts] = useState<SOS[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<SOS | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'critical' | 'mesh'>('all');
  const [clockTime, setClockTime] = useState<string>('--:--:--');

  const fetchAlerts = async () => {
    try {
      const res = await fetch('/api/sos');
      const data = await res.json();
      if (data.success) {
        setAlerts(data.data);
      }
    } catch (e) {
      console.error("Fetch failed", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initTimer = setTimeout(() => {
      void fetchAlerts();
      setClockTime(new Date().toLocaleTimeString());
    }, 0);
    const interval = setInterval(() => {
      void fetchAlerts();
      setClockTime(new Date().toLocaleTimeString());
    }, 4000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, []);

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await fetch('/api/sos', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status })
      });
      fetchAlerts();
      setSelectedAlert(null);
    } catch (e) {
      console.error("Update failed", e);
    }
  };

  const filteredAlerts = alerts.filter(a => {
    if (activeTab === 'critical') return a.priority === 'Critical' || a.priority === 'High';
    if (activeTab === 'mesh') return a.isOffline;
    return true;
  });

  const stats = [
    { label: "Active Incidents", value: alerts.length, icon: Activity, color: "text-red-400" },
    { label: "Critical Priority", value: alerts.filter(a => a.priority === 'Critical').length, icon: Shield, color: "text-orange-400" },
    { label: "Relay Nodes", value: 12, icon: Radio, color: "text-blue-400" },
    { label: "SAR Readiness", value: "High", icon: Zap, color: "text-emerald-400" },
  ];

  return (
    <div className="operational-dashboard">
      <nav className="top-global-nav">
        <div className="branding-area">
          <div className="hq-logo"><Shield size={20} fill="#ef4444" color="#ef4444" /></div>
          <div className="hq-text">
            <h1>AAPDA MATRIX <span>GLOBAL HQ</span></h1>
            <div className="live-line"><div className="ping"></div> LIVE DATA STREAM SECURED</div>
          </div>
        </div>

        <div className="search-global">
          <Search size={14} />
          <input type="text" placeholder="Scan IDs, Coordinates, or Regions..." />
        </div>

        <div className="ops-meta">
          <div className="time-readout">{clockTime}</div>
          <div className="user-pill">COMMANDER</div>
        </div>
      </nav>

      <div className="main-ops-layout">
        <aside className="intel-sidebar">
          <div className="intel-section">
            <header className="sect-h">
              <h3>SYSTEM STATS</h3>
              <Settings size={14} />
            </header>
            <div className="stats-grid">
              {stats.map((s, i) => (
                <div key={i} className="stat-brick">
                  <div className="brick-h"><s.icon size={12} className={s.color} /> {s.label}</div>
                  <div className="brick-v">{s.value}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="intel-section feed-area">
            <header className="sect-h">
              <h3>ACTIVE PINGS</h3>
              <div className="feed-toggles">
                <button className={activeTab === 'all' ? 'on' : ''} onClick={() => setActiveTab('all')}>ALL</button>
                <button className={activeTab === 'critical' ? 'on' : ''} onClick={() => setActiveTab('critical')}>CRIT</button>
              </div>
            </header>

            <div className="incident-list">
              {filteredAlerts.length === 0 && <div className="empty-state">SCANNING FOR PINGS...</div>}
              {filteredAlerts.map(alert => (
                <motion.div
                  layout
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  key={alert.id}
                  onClick={() => setSelectedAlert(alert)}
                  className={clsx("incident-tab", selectedAlert?.id === alert.id && "selected", alert.priority.toLowerCase())}
                >
                  <div className="tab-h">
                    <span className="p-dot"></span>
                    <span className="p-cat">{alert.category}</span>
                    <span className="p-time">{new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div className="tab-b">{alert.message}</div>
                  <div className="tab-f">
                    <span>{alert.lat.toFixed(4)}, {alert.lng.toFixed(4)}</span>
                    {alert.status !== 'New' && <span className="status-tag">{alert.status}</span>}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </aside>

        <main className="map-theatre">
          <div className="map-view-wrapper">
            <SOSMap alerts={alerts} activeAlert={selectedAlert || undefined} />

            <div className="map-overlay-tl">
              <div className="intel-box">
                <div className="line">CURRENT FOCUS: {selectedAlert ? `ID-${selectedAlert.id.toUpperCase()}` : "SURVEILLANCE MODE"}</div>
                <div className="line">G-IMAGE: SATELLITE (ESRI-WORLD)</div>
                <div className="line">ZOOM: {selectedAlert ? "15.0x (TACTICAL)" : "12.0x (STRATEGIC)"}</div>
              </div>
            </div>

            <div className="map-overlay-br">
              <div className="map-legend">
                <div className="l-item"><div className="dot critical"></div> CRITICAL</div>
                <div className="l-item"><div className="dot high"></div> HIGH</div>
                <div className="l-item"><div className="dot moderate"></div> MODERATE</div>
              </div>
            </div>
          </div>

          <AnimatePresence>
            {selectedAlert && (
              <motion.div
                initial={{ x: 500 }}
                animate={{ x: 0 }}
                exit={{ x: 500 }}
                className="tactical-panel"
              >
                <div className="panel-h">
                  <div className="id-code">INTEL REPORT #ID-{selectedAlert.id.substr(0, 10).toUpperCase()}</div>
                  <button onClick={() => setSelectedAlert(null)} className="close-panel">X</button>
                </div>

                <div className="panel-body">
                  <div className="threat-banner">
                    <div className={clsx("threat-level", selectedAlert.priority.toLowerCase())}>
                      <AlertCircle size={32} />
                      <div>
                        <h2>{selectedAlert.priority.toUpperCase()} THREAT</h2>
                        <p>{selectedAlert.category} DETECTED</p>
                      </div>
                    </div>
                  </div>

                  <div className="intel-grid">
                    <div className="intel-card">
                      <label>SATELLITE IMAGE INTEL</label>
                      <div className="sat-preview">
                        {/* Satellite preview when NEXT_PUBLIC_MAPBOX_TOKEN is configured */}
                        <div
                          className="sat-placeholder"
                          style={
                            process.env.NEXT_PUBLIC_MAPBOX_TOKEN
                              ? { backgroundImage: `url('https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/${selectedAlert.lng},${selectedAlert.lat},16,0/400x250?access_token=${process.env.NEXT_PUBLIC_MAPBOX_TOKEN}')` }
                              : undefined
                          }
                        >
                          <div className="target-crosshair"></div>
                          <div className="sat-overlay-text">SATELLITE INTEL: LIVE ZOOM x16</div>
                        </div>
                      </div>
                    </div>

                    <div className="intel-row">
                      <div className="i-bit">
                        <label>COORDINATES</label>
                        <div className="val">{selectedAlert.lat.toFixed(6)}, {selectedAlert.lng.toFixed(6)}</div>
                      </div>
                      <div className="i-bit">
                        <label>BATTERY</label>
                        <div className="val">{selectedAlert.battery}% <div className="bat-bar"><div className="inner" style={{ width: selectedAlert.battery + '%' }}></div></div></div>
                      </div>
                    </div>

                    <div className="intel-card full">
                      <label>TRANSCRIPTION / MESSAGE</label>
                      <div className="msg-log">
                        <Terminal size={14} />
                        <span>&quot;{selectedAlert.message}&quot;</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="panel-f">
                  <button className="btn-dispatch" onClick={() => handleUpdateStatus(selectedAlert.id, 'Assigned')}>
                    {selectedAlert.status === 'Assigned' ? 'UNIT ON MISSION' : 'DISPATCH SAR UNIT'}
                  </button>
                  <button className="btn-rescue" onClick={() => handleUpdateStatus(selectedAlert.id, 'Rescued')}>
                    SIGNAL: SAFE / RESCUED
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      <style jsx>{`
        .operational-dashboard {
          height: 100vh;
          width: 100vw;
          background: #020617;
          color: white;
          font-family: 'JetBrains Mono', 'Inter', monospace;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .top-global-nav {
          height: 70px;
          border-bottom: 2px solid rgba(255,255,255,0.05);
          display: flex;
          align-items: center;
          padding: 0 2rem;
          background: rgba(15, 23, 42, 0.9);
          backdrop-filter: blur(20px);
          justify-content: space-between;
          z-index: 100;
        }

        .branding-area { display: flex; align-items: center; gap: 1.5rem; }
        .hq-logo { width: 44px; height: 44px; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); border-radius: 12px; display: flex; align-items: center; justify-content: center; }
        .hq-text h1 { font-size: 1rem; font-weight: 950; margin: 0; letter-spacing: 2px; }
        .hq-text h1 span { color: #64748b; font-weight: 500; font-size: 0.75rem; margin-left: 8px; }
        .live-line { font-size: 0.6rem; color: #10b981; display: flex; align-items: center; gap: 6px; font-weight: 900; margin-top: 4px; }
        .ping { width: 6px; height: 6px; background: #10b981; border-radius: 50%; animation: blink 1s infinite; }
        @keyframes blink { 0% { opacity: 0.3; } 50% { opacity: 1; } 100% { opacity: 0.3; } }

        .search-global { background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.05); border-radius: 6px; padding: 10px 15px; display: flex; align-items: center; gap: 12px; width: 350px; }
        .search-global input { background: none; border: none; color: white; outline: none; width: 100%; font-size: 0.8rem; }

        .ops-meta { display: flex; align-items: center; gap: 2rem; }
        .time-readout { font-size: 0.85rem; font-weight: 700; color: #64748b; }
        .user-pill { background: #3b82f6; color: white; padding: 4px 12px; border-radius: 4px; font-size: 0.7rem; font-weight: 900; }

        .main-ops-layout { flex: 1; display: flex; overflow: hidden; }

        .intel-sidebar { width: 400px; border-right: 1px solid rgba(255,255,255,0.05); display: flex; flex-direction: column; overflow: hidden; }
        .intel-section { padding: 1.5rem; border-bottom: 2px solid rgba(255,255,255,0.02); }
        .sect-h { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
        .sect-h h3 { font-size: 0.7rem; font-weight: 900; color: #475569; letter-spacing: 1.5px; margin: 0; }

        .stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
        .stat-brick { background: rgba(30, 41, 59, 0.4); border: 1px solid rgba(255,255,255,0.03); padding: 1rem; border-radius: 12px; }
        .brick-h { font-size: 0.6rem; font-weight: 800; color: #64748b; margin-bottom: 6px; display: flex; align-items: center; gap: 6px; }
        .brick-v { font-size: 1.25rem; font-weight: 950; }

        .feed-area { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
        .feed-toggles { display: flex; background: rgba(0,0,0,0.3); border-radius: 6px; padding: 2px; }
        .feed-toggles button { background: none; border: none; color: #475569; font-size: 0.6rem; font-weight: 900; padding: 4px 10px; cursor: pointer; border-radius: 4px; }
        .feed-toggles button.on { background: #3b82f6; color: white; }

        .incident-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 0.75rem; padding-right: 4px; }
        .incident-list::-webkit-scrollbar { width: 4px; }
        .incident-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }

        .incident-tab { 
          background: rgba(255,255,255,0.01); 
          border: 1px solid rgba(255,255,255,0.05); 
          padding: 1.25rem; 
          border-radius: 12px; 
          cursor: pointer; 
          transition: all 0.2s;
        }
        .incident-tab:hover { background: rgba(255,255,255,0.04); }
        .incident-tab.selected { border-color: #3b82f6; background: rgba(59, 130, 246, 0.05); box-shadow: 0 0 20px rgba(59, 130, 246, 0.1); }

        .tab-h { display: flex; align-items: center; gap: 8px; margin-bottom: 0.5rem; }
        .p-dot { width: 6px; height: 6px; border-radius: 50%; }
        .critical .p-dot { background: #ef4444; box-shadow: 0 0 8px #ef4444; }
        .high .p-dot { background: #f97316; box-shadow: 0 0 8px #f97316; }
        .moderate .p-dot { background: #3b82f6; box-shadow: 0 0 8px #3b82f6; }
        .low .p-dot { background: #10b981; }

        .p-cat { font-size: 0.75rem; font-weight: 800; }
        .p-time { margin-left: auto; font-size: 0.65rem; color: #475569; font-weight: 800; }
        .tab-b { font-size: 0.8rem; color: #94a3b8; line-height: 1.4; margin-bottom: 1rem; }
        .tab-f { font-size: 0.65rem; color: #475569; font-weight: 800; display: flex; justify-content: space-between; }
        .status-tag { color: #10b981; text-transform: uppercase; }

        .map-theatre { flex: 1; position: relative; display: flex; }
        .map-view-wrapper { flex: 1; position: relative; z-index: 10; }

        .map-overlay-tl { position: absolute; top: 2rem; left: 2rem; z-index: 50; }
        .intel-box { background: rgba(15, 23, 42, 0.8); backdrop-filter: blur(20px); border: 2px solid rgba(255,255,255,0.05); border-radius: 12px; padding: 1.25rem; }
        .intel-box .line { font-family: 'Courier New', monospace; font-size: 0.7rem; color: #10b981; font-weight: 800; margin-bottom: 4px; }

        .map-overlay-br { position: absolute; bottom: 2rem; right: 2rem; z-index: 50; }
        .map-legend { background: rgba(15, 23, 42, 0.8); backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,0.05); border-radius: 8px; padding: 8px 15px; display: flex; gap: 1rem; }
        .l-item { display: flex; align-items: center; gap: 8px; font-size: 0.6rem; font-weight: 900; color: #94a3b8; }
        .dot { width: 8px; height: 8px; border-radius: 50%; }
        .dot.critical { background: #ef4444; }
        .dot.high { background: #f97316; }
        .dot.moderate { background: #3b82f6; }

        .tactical-panel { width: 500px; background: #0f172a; border-left: 3px solid rgba(255,255,255,0.05); display: flex; flex-direction: column; z-index: 80; box-shadow: -40px 0 100px rgba(0,0,0,0.8); }
        .panel-h { padding: 1.5rem; display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid rgba(255,255,255,0.05); }
        .id-code { font-size: 0.8rem; font-weight: 950; color: #3b82f6; letter-spacing: 2px; }
        .close-panel { background: none; border: none; color: white; cursor: pointer; font-size: 1.25rem; font-weight: 900; }

        .panel-body { flex: 1; overflow-y: auto; padding: 2rem; display: flex; flex-direction: column; gap: 2rem; }
        
        .threat-level { display: flex; gap: 1.5rem; align-items: center; padding: 1.5rem; border-radius: 16px; border: 2px solid transparent; }
        .threat-level.critical { background: rgba(239, 68, 68, 0.1); border-color: rgba(239, 68, 68, 0.2); color: #f87171; }
        .threat-level.high { background: rgba(249, 115, 22, 0.1); border-color: rgba(249, 115, 22, 0.2); color: #fb923c; }
        .threat-level.moderate { background: rgba(59, 130, 246, 0.1); border-color: rgba(59, 130, 246, 0.2); color: #60a5fa; }
        .threat-level.low { background: rgba(16, 185, 129, 0.1); border-color: rgba(16, 185, 129, 0.2); color: #34d399; }
        
        .threat-level h2 { font-size: 1.5rem; font-weight: 950; margin: 0; }
        .threat-level p { font-size: 0.8rem; font-weight: 800; margin-top: 4px; opacity: 0.8; }

        .intel-grid { display: flex; flex-direction: column; gap: 2rem; }
        .intel-card label { display: block; font-size: 0.65rem; font-weight: 900; color: #475569; letter-spacing: 1.5px; margin-bottom: 1rem; text-transform: uppercase; }
        
        .sat-preview { border-radius: 12px; overflow: hidden; border: 2px solid rgba(255,255,255,0.05); position: relative; }
        .sat-placeholder { height: 280px; background-size: cover; background-position: center; position: relative; }
        .target-crosshair { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 100px; height: 100px; border: 1px dashed rgba(239, 68, 68, 0.5); border-radius: 50%; }
        .target-crosshair:before { content: ''; position: absolute; top: -10px; left: 50%; width: 2px; height: 120px; background: rgba(239,68,68,0.3); transform: translateX(-50%); }
        .target-crosshair:after { content: ''; position: absolute; left: -10px; top: 50%; height: 2px; width: 120px; background: rgba(239,68,68,0.3); transform: translateY(-50%); }
        .sat-overlay-text { position: absolute; bottom: 1rem; right: 1rem; font-size: 0.6rem; font-weight: 900; background: rgba(0,0,0,0.8); padding: 4px 10px; border-radius: 4px; color: #ef4444; border: 1px solid rgba(239,68,68,0.3); }

        .intel-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
        .i-bit .val { font-size: 1rem; font-weight: 900; color: #10b981; font-family: 'Courier New', monospace; }
        
        .bat-bar { width: 100%; height: 6px; background: rgba(255,255,255,0.05); border-radius: 10px; margin-top: 10px; overflow: hidden; }
        .bat-bar .inner { height: 100%; background: #10b981; border-radius: 10px; }

        .msg-log { background: rgba(0,0,0,0.4); padding: 1.5rem; border-radius: 12px; display: flex; gap: 12px; border: 1px solid rgba(255,255,255,0.03); }
        .msg-log span { font-size: 0.95rem; color: #cbd5e1; font-style: italic; line-height: 1.6; }

        .panel-f { padding: 2rem; background: rgba(15, 23, 42, 0.8); border-top: 2px solid rgba(255,255,255,0.05); display: flex; flex-direction: column; gap: 1rem; }
        .btn-dispatch { background: #3b82f6; color: white; border: none; padding: 1.25rem; border-radius: 12px; font-weight: 950; font-size: 1rem; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 20px rgba(59, 130, 246, 0.3); }
        .btn-dispatch:hover { transform: translateY(-3px); background: #2563eb; }
        .btn-rescue { background: none; border: 2px solid #334155; color: white; padding: 1rem; border-radius: 12px; font-weight: 800; cursor: pointer; }
      `}</style>
    </div>
  );
}
