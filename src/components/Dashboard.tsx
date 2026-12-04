"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Activity, AlertCircle, GitCompare, Layers, PlusCircle, Radio, RotateCcw, Send, Shield, Terminal, Zap } from "lucide-react";
import { SOS } from "@/lib/store";
import { analyzeSOS } from "@/lib/ai";
import { buildSeededIncidents, DISASTER_SCENARIOS, SIM_RESOURCES } from "@/lib/simulation-data";

const SOSMap = dynamic(() => import("./SOSMap"), { ssr: false });
const SESSION_KEY = "aapda_matrix_session_alerts_v2";

export default function Dashboard() {
  const baselineAlerts = useMemo(() => buildSeededIncidents(), []);
  const [alerts, setAlerts] = useState<SOS[]>(baselineAlerts);
  const [selectedAlert, setSelectedAlert] = useState<SOS | null>(baselineAlerts[0]);
  const [compareId, setCompareId] = useState<string>(baselineAlerts[9]?.id || baselineAlerts[1].id);
  const [activeTab, setActiveTab] = useState<"all" | "critical" | "mesh">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [clockTime, setClockTime] = useState<string>("--:--:--");
  const [rightMode, setRightMode] = useState<"detail" | "scenarios" | "sos" | "resources" | "compare">("detail");

  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(DISASTER_SCENARIOS[0].scenarioId);
  const [sosMessage, setSosMessage] = useState<string>(DISASTER_SCENARIOS[0].message);
  const [sosLat, setSosLat] = useState<string>(String(DISASTER_SCENARIOS[0].lat));
  const [sosLng, setSosLng] = useState<string>(String(DISASTER_SCENARIOS[0].lng));
  const [sosOffline, setSosOffline] = useState<boolean>(DISASTER_SCENARIOS[0].isOffline);
  const [submittingSos, setSubmittingSos] = useState(false);

  useEffect(() => {
    const hydrateTimer = setTimeout(() => {
      setClockTime(new Date().toLocaleTimeString());
      try {
        const cached = sessionStorage.getItem(SESSION_KEY);
        if (cached) {
          const parsed = JSON.parse(cached) as SOS[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setAlerts(parsed);
            setSelectedAlert(parsed[0]);
          }
        }
      } catch {
        // keep baseline
      }
    }, 0);
    const timer = setInterval(() => setClockTime(new Date().toLocaleTimeString()), 1000);
    return () => {
      clearTimeout(hydrateTimer);
      clearInterval(timer);
    };
  }, []);

  const persistSessionAlerts = (next: SOS[]) => {
    setAlerts(next);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleUpdateStatus = async (id: string, status: SOS["status"]) => {
    const next = alerts.map((a) => (a.id === id ? { ...a, status } : a));
    persistSessionAlerts(next);
    setSelectedAlert(next.find((a) => a.id === id) || null);
    try {
      await fetch("/api/sos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
    } catch {
      // session state already updated
    }
  };

  const handleLoadScenario = (scenarioId: string) => {
    setSelectedScenarioId(scenarioId);
    const sc = DISASTER_SCENARIOS.find((s) => s.scenarioId === scenarioId);
    if (!sc) return;
    setSosMessage(sc.message);
    setSosLat(String(sc.lat));
    setSosLng(String(sc.lng));
    setSosOffline(sc.isOffline);
    const matching = alerts.find((a) => a.message.includes(sc.message.slice(0, 30)));
    if (matching) {
      setSelectedAlert(matching);
      setRightMode("detail");
    }
  };

  const handleSubmitSyntheticSOS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sosMessage.trim()) return;
    setSubmittingSos(true);
    const triage = analyzeSOS(sosMessage);
    const latNum = Number(sosLat) || 19.076;
    const lngNum = Number(sosLng) || 72.8777;
    let created: SOS = {
      id: `SIM-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      lat: latNum,
      lng: lngNum,
      message: sosMessage.trim(),
      timestamp: new Date().toISOString(),
      battery: 65,
      isOffline: sosOffline,
      priority: triage.priority,
      category: triage.category,
      status: "New",
    };
    try {
      const res = await fetch("/api/sos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat: latNum, lng: lngNum, message: sosMessage.trim(), battery: 65, isOffline: sosOffline }),
      });
      const json = await res.json();
      if (json?.success && json?.data) created = json.data;
    } catch {
      // keep triaged SOS
    }
    persistSessionAlerts([created, ...alerts]);
    setSelectedAlert(created);
    setRightMode("detail");
    setSubmittingSos(false);
  };

  const handleResetSimulation = () => {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    const fresh = buildSeededIncidents();
    setAlerts(fresh);
    setSelectedAlert(fresh[0]);
    setActiveTab("all");
    setCategoryFilter("All");
    setStatusFilter("All");
    setSearchQuery("");
  };

  const categories = useMemo(() => ["All", ...Array.from(new Set(alerts.map((a) => a.category))).sort()], [alerts]);

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter((a) => {
      if (activeTab === "critical" && a.priority !== "Critical" && a.priority !== "High") return false;
      if (activeTab === "mesh" && !a.isOffline) return false;
      if (categoryFilter !== "All" && a.category !== categoryFilter) return false;
      if (statusFilter !== "All" && a.status !== statusFilter) return false;
      if (q && !a.id.toLowerCase().includes(q) && !a.category.toLowerCase().includes(q) && !a.message.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [alerts, activeTab, categoryFilter, statusFilter, searchQuery]);

  const relayNodes = SIM_RESOURCES.filter((r) => r.type === "Relay Node");
  const onlineRelays = relayNodes.filter((r) => r.status === "Online").length;
  const sarUnits = SIM_RESOURCES.filter((r) => r.type === "Medical/SAR");
  const readySar = sarUnits.filter((r) => r.status === "Available").length;
  const readinessPct = sarUnits.length > 0 ? Math.round((readySar / sarUnits.length) * 100) : 0;

  const activeCount = alerts.filter((a) => a.status !== "Rescued").length;
  const criticalCount = alerts.filter((a) => a.priority === "Critical" && a.status !== "Rescued").length;
  const compareAlert = alerts.find((a) => a.id === compareId) || alerts[1] || alerts[0];

  const pillClass = (p: SOS["priority"]) => `am-pill am-pill-${p.toLowerCase()}`;

  return (
    <div className="am-shell">
      <nav className="am-nav">
        <div className="am-brand">
          <div className="am-brand-icon">
            <Shield size={18} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <h1 className="am-title">
                AAPDA MATRIX <span style={{ color: "#f87171" }}>SIMULATION HQ</span>
              </h1>
              <span className="am-badge-sim">SYNTHETIC SIMULATION • NOT LIVE DISPATCH</span>
            </div>
            <p className="am-sub">
              {DISASTER_SCENARIOS.length} disaster scenarios • {alerts.length} seeded incidents • {SIM_RESOURCES.length} simulated assets
            </p>
          </div>
        </div>

        <div className="am-actions">
          <input
            type="text"
            className="am-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ID, category, sector..."
          />
          <button type="button" className="am-btn" onClick={() => setRightMode("scenarios")}>
            <Layers size={13} /> 25 Scenarios
          </button>
          <button type="button" className="am-btn am-btn-danger" onClick={() => setRightMode("sos")}>
            <PlusCircle size={13} /> Synthetic SOS
          </button>
          <button type="button" className="am-btn" onClick={handleResetSimulation}>
            <RotateCcw size={13} /> Reset
          </button>
          <Link href="/" className="am-btn">
            Home
          </Link>
          <span style={{ fontSize: "0.75rem", color: "#94a3b8", fontFamily: "monospace" }}>{clockTime}</span>
        </div>
      </nav>

      <div className="am-grid">
        {/* Left Sidebar */}
        <aside className="am-sidebar">
          <div className="am-kpi-grid">
            <div className="am-kpi">
              <div className="am-kpi-label"><Activity size={11} color="#f87171" /> ACTIVE INCIDENTS</div>
              <div className="am-kpi-val">{activeCount}</div>
            </div>
            <div className="am-kpi">
              <div className="am-kpi-label"><AlertCircle size={11} color="#fb923c" /> CRITICAL OPEN</div>
              <div className="am-kpi-val" style={{ color: "#fdba74" }}>{criticalCount}</div>
            </div>
            <div className="am-kpi">
              <div className="am-kpi-label"><Radio size={11} color="#38bdf8" /> RELAY NODES</div>
              <div className="am-kpi-val" style={{ color: "#7dd3fc" }}>{onlineRelays}/{relayNodes.length}</div>
            </div>
            <div className="am-kpi">
              <div className="am-kpi-label"><Zap size={11} color="#34d399" /> SAR READINESS</div>
              <div className="am-kpi-val" style={{ color: "#6ee7b7" }}>{readinessPct}%</div>
            </div>
          </div>

          <div className="am-filters">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.35rem" }}>
              <div style={{ display: "flex", gap: "0.3rem" }}>
                {(["all", "critical", "mesh"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setActiveTab(t)}
                    className={`am-btn ${activeTab === t ? "am-btn-danger" : ""}`}
                    style={{ padding: "0.25rem 0.5rem", fontSize: "0.68rem" }}
                  >
                    {t === "all" ? `All (${alerts.length})` : t === "critical" ? "Crit/High" : "Mesh"}
                  </button>
                ))}
              </div>
              <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>{filteredAlerts.length} shown</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem" }}>
              <select aria-label="Category filter" className="am-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                {categories.map((c) => (
                  <option key={c} value={c}>{c === "All" ? "All Categories" : c}</option>
                ))}
              </select>
              <select aria-label="Status filter" className="am-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                {["All", "New", "Assigned", "Rescued"].map((s) => (
                  <option key={s} value={s}>{s === "All" ? "All Statuses" : s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="am-scroll">
            {filteredAlerts.length === 0 ? (
              <div style={{ padding: "1.5rem", textAlign: "center", fontSize: "0.78rem", color: "#94a3b8" }}>
                No simulated incidents match current filters.
              </div>
            ) : (
              filteredAlerts.map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => {
                    setSelectedAlert(alert);
                    setRightMode("detail");
                  }}
                  className={`am-card ${selectedAlert?.id === alert.id ? "selected" : ""}`}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.7rem", fontFamily: "monospace", color: "#94a3b8" }}>{alert.id}</span>
                    <span className={pillClass(alert.priority)}>{alert.priority}</span>
                  </div>
                  <div style={{ fontSize: "0.8rem", fontWeight: 700, marginTop: "0.25rem" }}>{alert.category}</div>
                  <div style={{ fontSize: "0.72rem", color: "#94a3b8", marginTop: "0.2rem" }}>{alert.message}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.68rem", color: "#64748b", marginTop: "0.35rem" }}>
                    <span>{alert.lat.toFixed(3)}, {alert.lng.toFixed(3)}</span>
                    <span style={{ color: "#cbd5e1", fontWeight: 600 }}>{alert.status}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Center Map */}
        <main className="am-map">
          <SOSMap
            alerts={filteredAlerts}
            activeAlert={selectedAlert || undefined}
            onSelectAlert={(a) => {
              setSelectedAlert(a);
              setRightMode("detail");
            }}
          />
          <div style={{ position: "absolute", bottom: "12px", left: "12px", zIndex: 400, background: "rgba(2,6,23,0.9)", border: "1px solid #1e293b", borderRadius: "8px", padding: "0.4rem 0.7rem", fontSize: "0.72rem", display: "flex", gap: "0.8rem" }}>
            <span>🔴 Critical</span>
            <span>🟠 High</span>
            <span>🔵 Moderate</span>
            <span>🟢 Low</span>
          </div>
        </main>

        {/* Right Inspector */}
        <section className="am-inspector">
          <div style={{ padding: "0.55rem", borderBottom: "1px solid #1e293b", display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
            {(
              [
                ["detail", "Inspector"],
                ["scenarios", "Scenarios (25)"],
                ["sos", "Submit SOS"],
                ["compare", "Compare"],
                ["resources", "Assets"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setRightMode(mode)}
                className={`am-btn ${rightMode === mode ? "am-btn-active" : ""}`}
                style={{ padding: "0.3rem 0.55rem", fontSize: "0.7rem" }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="am-scroll">
            {rightMode === "detail" && selectedAlert && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontFamily: "monospace", fontSize: "0.78rem", color: "#38bdf8", fontWeight: 700 }}>#{selectedAlert.id}</span>
                  <span className={pillClass(selectedAlert.priority)}>{selectedAlert.priority}</span>
                </div>
                <h2 style={{ margin: "0.2rem 0", fontSize: "1rem", fontWeight: 700 }}>{selectedAlert.category}</h2>
                <div className="am-kpi" style={{ display: "flex", gap: "0.5rem", fontSize: "0.78rem", lineHeight: 1.4 }}>
                  <Terminal size={14} color="#94a3b8" style={{ flexShrink: 0, marginTop: "2px" }} />
                  <span>{selectedAlert.message}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                  <div className="am-kpi">
                    <div className="am-kpi-label">COORDINATES</div>
                    <div style={{ fontSize: "0.78rem", fontFamily: "monospace", marginTop: "0.2rem" }}>
                      {selectedAlert.lat.toFixed(4)}, {selectedAlert.lng.toFixed(4)}
                    </div>
                  </div>
                  <div className="am-kpi">
                    <div className="am-kpi-label">TELEMETRY</div>
                    <div style={{ fontSize: "0.78rem", marginTop: "0.2rem" }}>
                      {selectedAlert.battery}% • {selectedAlert.isOffline ? "Mesh" : "Cellular"}
                    </div>
                  </div>
                </div>
                <div className="am-kpi">
                  <div className="am-kpi-label">SIMULATION STATUS</div>
                  <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#6ee7b7", marginTop: "0.2rem" }}>{selectedAlert.status}</div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginTop: "0.4rem" }}>
                  <button type="button" className="am-btn" style={{ justifyContent: "center", background: "#ea580c", borderColor: "#f97316", color: "#fff" }} onClick={() => handleUpdateStatus(selectedAlert.id, "Assigned")}>
                    Dispatch SAR
                  </button>
                  <button type="button" className="am-btn" style={{ justifyContent: "center", background: "#059669", borderColor: "#10b981", color: "#fff" }} onClick={() => handleUpdateStatus(selectedAlert.id, "Rescued")}>
                    Mark Rescued
                  </button>
                </div>
              </>
            )}

            {rightMode === "scenarios" &&
              DISASTER_SCENARIOS.map((sc) => (
                <button
                  key={sc.scenarioId}
                  type="button"
                  onClick={() => handleLoadScenario(sc.scenarioId)}
                  className={`am-card ${selectedScenarioId === sc.scenarioId ? "selected" : ""}`}
                >
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontFamily: "monospace", fontSize: "0.7rem", color: "#38bdf8" }}>{sc.scenarioId}</span>
                    <span className={pillClass(sc.priority)}>{sc.priority}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: "0.8rem", marginTop: "0.2rem" }}>{sc.title}</div>
                  <div style={{ fontSize: "0.72rem", color: "#94a3b8", marginTop: "0.15rem" }}>{sc.demonstrates}</div>
                </button>
              ))}

            {rightMode === "sos" && (
              <form onSubmit={handleSubmitSyntheticSOS} style={{ display: "flex", flexDirection: "column", gap: "0.65rem", fontSize: "0.78rem" }}>
                <div style={{ color: "#94a3b8" }}>Submit a synthetic SOS into your session simulation. Rule-based triage classifies it live.</div>
                <select
                  className="am-select"
                  value={selectedScenarioId}
                  onChange={(e) => {
                    const sc = DISASTER_SCENARIOS.find((x) => x.scenarioId === e.target.value);
                    setSelectedScenarioId(e.target.value);
                    if (sc) {
                      setSosMessage(sc.message);
                      setSosLat(String(sc.lat));
                      setSosLng(String(sc.lng));
                      setSosOffline(sc.isOffline);
                    }
                  }}
                >
                  {DISASTER_SCENARIOS.map((sc) => (
                    <option key={sc.scenarioId} value={sc.scenarioId}>
                      {sc.scenarioId}: {sc.title}
                    </option>
                  ))}
                </select>
                <textarea rows={3} className="am-input" value={sosMessage} onChange={(e) => setSosMessage(e.target.value)} required />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem" }}>
                  <input className="am-input" value={sosLat} onChange={(e) => setSosLat(e.target.value)} placeholder="Lat" />
                  <input className="am-input" value={sosLng} onChange={(e) => setSosLng(e.target.value)} placeholder="Lng" />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <input type="checkbox" checked={sosOffline} onChange={(e) => setSosOffline(e.target.checked)} />
                  Simulate Bluetooth Mesh Relay
                </label>
                <button type="submit" disabled={submittingSos} className="am-btn am-btn-danger" style={{ justifyContent: "center", padding: "0.55rem" }}>
                  <Send size={13} /> {submittingSos ? "Triaging..." : "Dispatch Simulated SOS"}
                </button>
              </form>
            )}

            {rightMode === "compare" && selectedAlert && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", fontSize: "0.76rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontWeight: 700 }}>
                  <GitCompare size={14} color="#38bdf8" /> Incident Comparison
                </div>
                <select className="am-select" value={compareId} onChange={(e) => setCompareId(e.target.value)}>
                  {alerts.slice(0, 25).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.id} — {a.category} ({a.priority})
                    </option>
                  ))}
                </select>
                <div className="am-kpi" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.4rem" }}>
                  <div style={{ color: "#94a3b8", fontWeight: 700 }}>Field</div>
                  <div style={{ color: "#38bdf8", fontWeight: 700 }}>{selectedAlert.id}</div>
                  <div style={{ color: "#fbbf24", fontWeight: 700 }}>{compareAlert.id}</div>
                  <div style={{ color: "#94a3b8" }}>Priority</div><div>{selectedAlert.priority}</div><div>{compareAlert.priority}</div>
                  <div style={{ color: "#94a3b8" }}>Category</div><div>{selectedAlert.category}</div><div>{compareAlert.category}</div>
                  <div style={{ color: "#94a3b8" }}>Status</div><div>{selectedAlert.status}</div><div>{compareAlert.status}</div>
                </div>
              </div>
            )}

            {rightMode === "resources" &&
              SIM_RESOURCES.map((res) => (
                <div key={res.id} className="am-kpi" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.78rem" }}>{res.name}</div>
                    <div style={{ fontSize: "0.7rem", color: "#94a3b8" }}>{res.type} • {res.sector}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#6ee7b7" }}>{res.status}</div>
                    <div style={{ fontSize: "0.68rem", color: "#94a3b8" }}>{res.capacityLabel}</div>
                  </div>
                </div>
              ))}
          </div>
        </section>
      </div>
    </div>
  );
}
