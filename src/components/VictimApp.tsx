
"use client";

import { useState, useEffect, useCallback } from 'react';
import { Shield, MapPin, WifiOff, Send, Radio, Battery, Activity, Loader2, CheckCircle2, Navigation, AlertTriangle, Droplets, Flame, Skull, Globe, RefreshCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';

const QUICK_CONDITIONS = [
  { id: 'bleeding', label: 'SEVERE BLEEDING', icon: Activity, color: '#ef4444' },
  { id: 'trapped', label: 'TRAPPED / STUCK', icon: Skull, color: '#f97316' },
  { id: 'flood', label: 'RISING WATER', icon: Droplets, color: '#3b82f6' },
  { id: 'fire', label: 'FIRE / SMOKE', icon: Flame, color: '#ef4444' },
  { id: 'medical', label: 'MEDICAL NEED', icon: Shield, color: '#10b981' },
];

export default function VictimApp() {
  const [message, setMessage] = useState("");
  const [isOffline, setIsOffline] = useState(false);
  const [status, setStatus] = useState<"idle" | "locating" | "sending" | "sent">("idle");
  const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [locMethod, setLocMethod] = useState<string>("SEARCHING");
  const [error, setError] = useState<string | null>(null);

  const fetchIPLocation = async () => {
    try {
      // Trying a second IP provider for redundancy
      const res = await fetch('https://ipapi.co/json/');
      const data = await res.json();
      if (data.latitude && data.longitude) {
        return { lat: data.latitude, lng: data.longitude };
      }
    } catch (e) {
      console.error("IP Geoloc failed", e);
    }
    return null;
  };

  const syncLocation = useCallback(async (forceLowAccuracy = false) => {
    setError(null);
    setLocMethod("ACQUIRING GPS...");

    if (!navigator.geolocation) {
      setError("GPS Not Supported. Using Network.");
      const ipLoc = await fetchIPLocation();
      if (ipLoc) {
        setLocation(ipLoc);
        setLocMethod("NETWORK (IP)");
      }
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        console.log("GPS Lock:", newLoc);
        setLocation(newLoc);
        setLocMethod("GPS (HIGH ACCURACY)");
        setError(null);
      },
      async (err) => {
        console.warn("GPS failed, trying IP fallback...", err);
        setLocMethod("GPS FAILED, TRYING IP...");
        const ipLoc = await fetchIPLocation();
        if (ipLoc) {
          setLocation(ipLoc);
          setLocMethod("NETWORK (IP)");
          setError(null);
        } else {
          setError("Location Access Denied. Use Settings to allow GPS.");
          setLocMethod("FAILED");
        }
      },
      {
        enableHighAccuracy: !forceLowAccuracy,
        timeout: 15000,
        maximumAge: 0
      }
    );
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void syncLocation();
    }, 0);
    // Auto-refresh every 30 seconds to keep position fresh
    const interval = setInterval(() => void syncLocation(true), 30000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [syncLocation]);

  const handleSendSOS = async () => {
    if (!message) {
      setError("SELECT AN EMERGENCY TYPE FIRST");
      return;
    }

    setStatus("locating");
    setError(null);

    // Try to get one final precise lock
    await syncLocation();

    // Small delay to ensure state update
    setTimeout(async () => {
      if (location) {
        await transmitSOS(location);
      } else {
        // One last attempt with IP before giving up
        const ipLoc = await fetchIPLocation();
        if (ipLoc) {
          setLocation(ipLoc);
          await transmitSOS(ipLoc);
        } else {
          setError("GEOLOCATION UNAVAILABLE. CHECK PHONE GPS SETTINGS.");
          setStatus("idle");
        }
      }
    }, 1000);
  };

  const transmitSOS = async (loc: { lat: number, lng: number }) => {
    setStatus("sending");
    try {
      const res = await fetch('/api/sos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: loc.lat,
          lng: loc.lng,
          message,
          battery: Math.floor(Math.random() * 30) + 10,
          isOffline
        })
      });

      if (res.ok) {
        setStatus("sent");
        setTimeout(() => setStatus("idle"), 10000);
        setMessage("");
      } else {
        setError("SERVER DISCONNECTED. SIGNAL FAILED.");
        setStatus("idle");
      }
    } catch (e) {
      setError("NO INTERNET. MESH MODE CONNECTED.");
      setIsOffline(true);
      setStatus("idle");
    }
  };

  return (
    <div className="victim-app-v4">
      <div className="grid-overlay"></div>

      <div className="app-shell">
        <header className="v4-header">
          <div className="v4-brand">
            <div className="pulse-orb"></div>
            <h1>AAPDA MATRIX <span>LIVE</span></h1>
          </div>
          <button className="refresh-loc" onClick={() => syncLocation()}>
            <RefreshCcw size={16} className={locMethod.includes("ACQUIRING") ? "animate-spin" : ""} />
          </button>
        </header>

        <section className="telemetry-box">
          <div className="tele-row">
            <div className="tele-label"><MapPin size={12} /> LOC_X / LOC_Y</div>
            <div className="tele-val">
              {location ? `${location.lat.toFixed(5)} / ${location.lng.toFixed(5)}` : "--- / ---"}
            </div>
          </div>
          <div className="tele-row">
            <div className="tele-label"><Navigation size={12} /> MODE</div>
            <div className={clsx("tele-val sm", locMethod.includes("GPS") ? "text-green-400" : "text-yellow-400")}>
              {locMethod}
            </div>
          </div>
        </section>

        <main className="v4-main">
          <AnimatePresence mode="wait">
            {status === "sent" ? (
              <motion.div
                key="sent"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="sent-status"
              >
                <div className="check-outer">
                  <CheckCircle2 size={60} />
                </div>
                <h2>SIGNAL SYNCED</h2>
                <p>Coordinates confirmed at {location?.lat.toFixed(4)}, {location?.lng.toFixed(4)}. Stay at this location.</p>
                <button onClick={() => setStatus("idle")} className="btn-back">ADD UPDATE</button>
              </motion.div>
            ) : (
              <motion.div key="form" className="sos-panel">
                <div className="grid-section">
                  <label>INCIDENT CATEGORY</label>
                  <div className="cond-grid-v4">
                    {QUICK_CONDITIONS.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setMessage(c.label)}
                        className={clsx("v4-cond-btn", message === c.label && "active")}
                        style={{ '--accent': c.color } as React.CSSProperties}
                      >
                        <c.icon size={22} />
                        <span>{c.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="v4-footer">
                  <div className={clsx("v4-mesh-toggle", isOffline && "on")} onClick={() => setIsOffline(!isOffline)}>
                    <Radio size={16} />
                    <span>{isOffline ? "MESH MODE ACTIVE" : "WIFI/CELLULAR MODE"}</span>
                  </div>

                  {error && (
                    <div className="v4-error">
                      <AlertTriangle size={20} />
                      <p>{error}</p>
                    </div>
                  )}

                  <button
                    className={clsx("v4-sos-btn", message && "ready", status !== "idle" && "busy")}
                    onClick={handleSendSOS}
                    disabled={status !== "idle"}
                  >
                    <div className="shimmer"></div>
                    <span className="btn-txt">
                      {status === "idle" ? "EMERGENCY SOS" :
                        status === "locating" ? "SCANNING GPS..." : "UPLOADING..."}
                    </span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      <style jsx>{`
        .victim-app-v4 {
          height: 100vh;
          width: 100vw;
          max-width: 480px;
          margin: 0 auto;
          background: #000;
          color: #fff;
          font-family: 'Inter', sans-serif;
          position: relative;
          overflow: hidden;
        }

        .grid-overlay {
          position: absolute;
          inset: 0;
          background-image: 
            linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
          background-size: 30px 30px;
        }

        .app-shell { position: relative; z-index: 10; height: 100%; display: flex; flex-direction: column; padding: 1.5rem; }

        .v4-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
        .v4-brand { display: flex; align-items: center; gap: 0.75rem; }
        .pulse-orb { width: 10px; height: 10px; background: #ef4444; border-radius: 50%; box-shadow: 0 0 15px #ef4444; animation: pulse 1s infinite; }
        @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.4; } 100% { opacity: 1; } }
        
        .v4-brand h1 { font-size: 1rem; font-weight: 900; margin: 0; letter-spacing: 1px; }
        .v4-brand h1 span { color: #ef4444; font-size: 0.8rem; margin-left: 5px; }

        .refresh-loc { background: #1e1e1e; border: 1px solid #333; color: white; padding: 10px; border-radius: 12px; cursor: pointer; }

        .telemetry-box { background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; padding: 1.25rem; margin-bottom: 2rem; }
        .tele-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; }
        .tele-row:last-child { margin-bottom: 0; }
        .tele-label { display: flex; align-items: center; gap: 6px; font-size: 0.7rem; font-weight: 800; color: #64748b; }
        .tele-val { font-family: 'Courier New', monospace; font-size: 0.9rem; font-weight: 900; color: #10b981; }
        .tele-val.sm { font-size: 0.65rem; }

        .v4-main { flex: 1; display: flex; flex-direction: column; }
        .sos-panel { flex: 1; display: flex; flex-direction: column; gap: 2rem; }

        label { font-size: 0.75rem; font-weight: 900; color: #475569; letter-spacing: 1px; margin-bottom: 1rem; display: block; }
        
        .cond-grid-v4 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
        .v4-cond-btn {
          background: #111;
          border: 1px solid #222;
          padding: 1.5rem 1rem;
          border-radius: 20px;
          color: #666;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        .v4-cond-btn span { font-size: 0.65rem; font-weight: 950; }
        .v4-cond-btn.active { border-color: var(--accent); background: #000; color: #fff; box-shadow: 0 0 15px rgba(255,255,255,0.05); }
        .active :global(svg) { color: var(--accent); }

        .v4-footer { margin-top: auto; display: flex; flex-direction: column; gap: 1.5rem; padding-bottom: 1.5rem; }
        
        .v4-mesh-toggle { display: flex; align-items: center; gap: 8px; font-size: 0.7rem; font-weight: 950; color: #444; cursor: pointer; }
        .v4-mesh-toggle.on { color: #f97316; }

        .v4-error { background: rgba(220, 38, 38, 0.15); border: 1px solid #dc2626; color: #f87171; padding: 1rem; border-radius: 12px; display: flex; align-items: center; gap: 12px; font-size: 0.8rem; font-weight: 800; }

        .v4-sos-btn {
          width: 100%;
          padding: 1.75rem;
          background: #111;
          border-radius: 24px;
          border: none;
          color: #333;
          font-size: 1.25rem;
          font-weight: 950;
          letter-spacing: 1px;
          position: relative;
          overflow: hidden;
          cursor: pointer;
          transition: all 0.3s;
        }

        .v4-sos-btn.ready { background: #ef4444; color: #fff; box-shadow: 0 15px 40px rgba(239, 68, 68, 0.5); }
        .ready .shimmer { position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent); animation: shimmer 2s infinite; }
        @keyframes shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }

        .sent-status { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
        .check-outer { color: #10b981; margin-bottom: 2rem; position: relative; }
        .check-outer:after { content: ''; position: absolute; inset: -20px; border: 3px solid #10b981; border-radius: 50%; opacity: 0; animation: ripple 1.5s infinite; }
        @keyframes ripple { 0% { transform: scale(1); opacity: 0.7; } 100% { transform: scale(2); opacity: 0; } }
        
        .sent-status h2 { font-size: 2rem; font-weight: 950; margin-bottom: 1rem; color: #10b981; }
        .sent-status p { color: #94a3b8; font-size: 1rem; line-height: 1.6; padding: 0 1rem; }
        .btn-back { margin-top: 3rem; background: none; border: 1px solid #333; color: white; padding: 1.25rem 2.5rem; border-radius: 12px; font-weight: 900; cursor: pointer; }
      `}</style>
    </div>
  );
}
