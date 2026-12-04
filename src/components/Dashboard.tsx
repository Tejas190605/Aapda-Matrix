"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  GitCompare,
  Layers,
  PlusCircle,
  Radio,
  RotateCcw,
  Search,
  Send,
  Shield,
  Terminal,
  Zap,
} from "lucide-react";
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

  // Synthetic SOS submission controls
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(DISASTER_SCENARIOS[0].scenarioId);
  const [sosMessage, setSosMessage] = useState<string>(DISASTER_SCENARIOS[0].message);
  const [sosLat, setSosLat] = useState<string>(String(DISASTER_SCENARIOS[0].lat));
  const [sosLng, setSosLng] = useState<string>(String(DISASTER_SCENARIOS[0].lng));
  const [sosOffline, setSosOffline] = useState<boolean>(DISASTER_SCENARIOS[0].isOffline);
  const [submittingSos, setSubmittingSos] = useState(false);

  useEffect(() => {
    setClockTime(new Date().toLocaleTimeString());
    const timer = setInterval(() => setClockTime(new Date().toLocaleTimeString()), 1000);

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
      // keep baselineAlerts
    }

    return () => clearInterval(timer);
  }, []);

  const persistSessionAlerts = (next: SOS[]) => {
    setAlerts(next);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleUpdateStatus = async (id: string, status: SOS["status"]) => {
    const next = alerts.map((a) => (a.id === id ? { ...a, status } : a));
    persistSessionAlerts(next);
    const updated = next.find((a) => a.id === id) || null;
    setSelectedAlert(updated);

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
        body: JSON.stringify({
          lat: latNum,
          lng: lngNum,
          message: sosMessage.trim(),
          battery: 65,
          isOffline: sosOffline,
        }),
      });
      const json = await res.json();
      if (json?.success && json?.data) created = json.data;
    } catch {
      // keep locally triaged SOS
    }

    const next = [created, ...alerts];
    persistSessionAlerts(next);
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

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(alerts.map((a) => a.category))).sort()],
    [alerts]
  );

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter((a) => {
      if (activeTab === "critical" && a.priority !== "Critical" && a.priority !== "High") return false;
      if (activeTab === "mesh" && !a.isOffline) return false;
      if (categoryFilter !== "All" && a.category !== categoryFilter) return false;
      if (statusFilter !== "All" && a.status !== statusFilter) return false;
      if (
        q &&
        !a.id.toLowerCase().includes(q) &&
        !a.category.toLowerCase().includes(q) &&
        !a.message.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [alerts, activeTab, categoryFilter, statusFilter, searchQuery]);

  // All KPI stats derived strictly from actual simulation records & resource fixtures
  const relayNodes = SIM_RESOURCES.filter((r) => r.type === "Relay Node");
  const onlineRelays = relayNodes.filter((r) => r.status === "Online").length;
  const sarUnits = SIM_RESOURCES.filter((r) => r.type === "Medical/SAR");
  const readySar = sarUnits.filter((r) => r.status === "Available").length;
  const readinessPct = sarUnits.length > 0 ? Math.round((readySar / sarUnits.length) * 100) : 0;

  const activeCount = alerts.filter((a) => a.status !== "Rescued").length;
  const criticalCount = alerts.filter((a) => a.priority === "Critical" && a.status !== "Rescued").length;

  const compareAlert = alerts.find((a) => a.id === compareId) || alerts[1] || alerts[0];

  const priorityBadge = (p: SOS["priority"]) => {
    if (p === "Critical") return "bg-red-500/20 text-red-300 border-red-500/40";
    if (p === "High") return "bg-orange-500/20 text-orange-300 border-orange-500/40";
    if (p === "Moderate") return "bg-blue-500/20 text-blue-300 border-blue-500/40";
    return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
  };

  return (
    <div className="min-h-screen lg:h-screen w-full bg-slate-950 text-slate-100 flex flex-col lg:overflow-hidden">
      {/* Top Command Bar */}
      <nav className="border-b border-slate-800 bg-slate-900/90 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400">
            <Shield size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-extrabold tracking-wide text-white">
                AAPDA MATRIX <span className="text-red-400">SIMULATION HQ</span>
              </h1>
              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                SYNTHETIC SIMULATION • NOT LIVE DISPATCH
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {DISASTER_SCENARIOS.length} disaster scenarios • {alerts.length} seeded incidents • {SIM_RESOURCES.length} simulated assets
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, category, sector..."
              className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 w-52 sm:w-64"
            />
          </div>
          <button
            type="button"
            onClick={() => setRightMode("scenarios")}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1"
          >
            <Layers size={13} /> 25 Scenarios
          </button>
          <button
            type="button"
            onClick={() => setRightMode("sos")}
            className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white flex items-center gap-1"
          >
            <PlusCircle size={13} /> Synthetic SOS
          </button>
          <button
            type="button"
            onClick={handleResetSimulation}
            className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-300 flex items-center gap-1"
          >
            <RotateCcw size={13} /> Reset
          </button>
          <Link href="/" className="text-xs text-slate-400 hover:text-white px-2">
            Home
          </Link>
          <span className="text-xs font-mono text-slate-400 hidden sm:inline">{clockTime}</span>
        </div>
      </nav>

      {/* Main Split Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Sidebar: KPIs + Filters + Incident Queue */}
        <aside className="lg:col-span-4 xl:col-span-3 border-r border-slate-800 bg-slate-900/50 flex flex-col min-h-0">
          {/* Computed Simulation KPIs */}
          <div className="p-3 border-b border-slate-800 grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <Activity size={11} className="text-red-400" /> ACTIVE INCIDENTS
              </div>
              <div className="text-lg font-bold text-white mt-0.5">{activeCount}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <AlertCircle size={11} className="text-orange-400" /> CRITICAL OPEN
              </div>
              <div className="text-lg font-bold text-orange-300 mt-0.5">{criticalCount}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <Radio size={11} className="text-sky-400" /> RELAY NODES
              </div>
              <div className="text-lg font-bold text-sky-300 mt-0.5">
                {onlineRelays}/{relayNodes.length}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <Zap size={11} className="text-emerald-400" /> SAR READINESS
              </div>
              <div className="text-lg font-bold text-emerald-300 mt-0.5">{readinessPct}%</div>
            </div>
          </div>

          {/* Queue Filters */}
          <div className="p-3 border-b border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <div className="flex gap-1">
                {(["all", "critical", "mesh"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setActiveTab(t)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold uppercase ${
                      activeTab === t ? "bg-red-600 text-white" : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {t === "all" ? `All (${alerts.length})` : t === "critical" ? "Crit/High" : "Mesh"}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-slate-400">{filteredAlerts.length} shown</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Category filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-slate-200"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === "All" ? "All Categories" : c}
                  </option>
                ))}
              </select>
              <select
                aria-label="Status filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-slate-200"
              >
                {["All", "New", "Assigned", "Rescued"].map((s) => (
                  <option key={s} value={s}>
                    {s === "All" ? "All Statuses" : s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Scrollable Incident Queue */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2 max-h-[380px] lg:max-h-none">
            {filteredAlerts.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No simulated incidents match current filters.
              </div>
            ) : (
              filteredAlerts.map((alert) => {
                const isSel = selectedAlert?.id === alert.id;
                return (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => {
                      setSelectedAlert(alert);
                      setRightMode("detail");
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border transition ${
                      isSel
                        ? "border-red-500 bg-red-500/10"
                        : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-bold text-slate-300">{alert.id}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${priorityBadge(alert.priority)}`}>
                        {alert.priority}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-white mt-1">{alert.category}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{alert.message}</div>
                    <div className="flex items-center justify-between mt-1.5 text-[10px] text-slate-500">
                      <span>
                        {alert.lat.toFixed(3)}, {alert.lng.toFixed(3)}
                      </span>
                      <span className="text-slate-300 font-semibold">{alert.status}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Center Map Theatre */}
        <main className="lg:col-span-5 xl:col-span-6 relative min-h-[360px] lg:min-h-0">
          <SOSMap
            alerts={filteredAlerts}
            activeAlert={selectedAlert || undefined}
            onSelectAlert={(a) => {
              setSelectedAlert(a);
              setRightMode("detail");
            }}
          />
          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] bg-slate-950/85 border border-slate-800 rounded-lg px-3 py-1.5 text-[11px] text-slate-300 flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" /> Critical
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" /> High
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" /> Moderate
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Low
            </span>
          </div>
        </main>

        {/* Right Operations Inspector / Scenario Library / Compare / Resources */}
        <section className="lg:col-span-3 border-l border-slate-800 bg-slate-900/70 flex flex-col min-h-0">
          <div className="p-2 border-b border-slate-800 flex flex-wrap gap-1">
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
                className={`px-2 py-1 rounded text-[11px] font-semibold ${
                  rightMode === mode ? "bg-sky-600 text-white" : "bg-slate-800 text-slate-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {rightMode === "detail" && selectedAlert && (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-sky-400">#{selectedAlert.id}</span>
                  <span className={`text-xs px-2 py-0.5 rounded border ${priorityBadge(selectedAlert.priority)}`}>
                    {selectedAlert.priority}
                  </span>
                </div>
                <h2 className="text-base font-bold text-white">{selectedAlert.category}</h2>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 flex gap-2">
                  <Terminal size={14} className="text-slate-400 shrink-0 mt-0.5" />
                  <span>{selectedAlert.message}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">COORDINATES</div>
                    <div className="font-mono text-white mt-0.5">
                      {selectedAlert.lat.toFixed(4)}, {selectedAlert.lng.toFixed(4)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">DEVICE TELEMETRY</div>
                    <div className="text-white mt-0.5">
                      {selectedAlert.battery}% • {selectedAlert.isOffline ? "Mesh Offline" : "Cellular"}
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                  <div className="text-[10px] text-slate-400">SIMULATION STATUS</div>
                  <div className="font-bold text-emerald-300 mt-0.5">{selectedAlert.status}</div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(selectedAlert.id, "Assigned")}
                    className="py-2 px-3 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-bold text-white"
                  >
                    Dispatch SAR Unit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(selectedAlert.id, "Rescued")}
                    className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                  >
                    Mark Rescued
                  </button>
                </div>
              </>
            )}

            {rightMode === "scenarios" && (
              <div className="space-y-2">
                <p className="text-xs text-slate-400">
                  Select any of the 25 synthetic disaster scenarios to focus on the map or prefill a simulated SOS.
                </p>
                {DISASTER_SCENARIOS.map((sc) => (
                  <button
                    key={sc.scenarioId}
                    type="button"
                    onClick={() => handleLoadScenario(sc.scenarioId)}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs ${
                      selectedScenarioId === sc.scenarioId
                        ? "border-sky-500 bg-sky-500/10"
                        : "border-slate-800 bg-slate-950/70 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sky-400">{sc.scenarioId}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${priorityBadge(sc.priority)}`}>
                        {sc.priority}
                      </span>
                    </div>
                    <div className="font-semibold text-white mt-0.5">{sc.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{sc.demonstrates}</div>
                  </button>
                ))}
              </div>
            )}

            {rightMode === "sos" && (
              <form onSubmit={handleSubmitSyntheticSOS} className="space-y-3 text-xs">
                <p className="text-slate-400">
                  Submit a synthetic SOS into your session simulation. Real rule-based triage assigns priority and adds it to the queue &amp; map.
                </p>
                <label className="block">
                  <span className="text-slate-300 font-semibold">Preset Scenario</span>
                  <select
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
                    className="mt-1 w-full rounded bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-slate-100"
                  >
                    {DISASTER_SCENARIOS.map((sc) => (
                      <option key={sc.scenarioId} value={sc.scenarioId}>
                        {sc.scenarioId}: {sc.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-slate-300 font-semibold">Simulated Distress Message</span>
                  <textarea
                    rows={3}
                    value={sosMessage}
                    onChange={(e) => setSosMessage(e.target.value)}
                    className="mt-1 w-full rounded bg-slate-950 border border-slate-700 p-2 text-slate-100"
                    required
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-slate-300">Lat</span>
                    <input
                      value={sosLat}
                      onChange={(e) => setSosLat(e.target.value)}
                      className="mt-1 w-full rounded bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-300">Lng</span>
                    <input
                      value={sosLng}
                      onChange={(e) => setSosLng(e.target.value)}
                      className="mt-1 w-full rounded bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100"
                    />
                  </label>
                </div>
                <label className="flex items-center gap-2 text-slate-300">
                  <input type="checkbox" checked={sosOffline} onChange={(e) => setSosOffline(e.target.checked)} />
                  Simulate Bluetooth Mesh Relay
                </label>
                <button
                  type="submit"
                  disabled={submittingSos}
                  className="w-full py-2 rounded-lg bg-red-600 hover:bg-red-500 font-bold text-white flex items-center justify-center gap-1.5"
                >
                  <Send size={13} /> {submittingSos ? "Triaging..." : "Dispatch Simulated SOS"}
                </button>
              </form>
            )}

            {rightMode === "compare" && selectedAlert && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-white">
                  <GitCompare size={14} className="text-sky-400" /> Incident Comparison
                </div>
                <select
                  aria-label="Compare incident"
                  value={compareId}
                  onChange={(e) => setCompareId(e.target.value)}
                  className="w-full rounded bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
                >
                  {alerts.slice(0, 25).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.id} — {a.category} ({a.priority})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-slate-400 font-semibold">Field</div>
                  <div className="text-sky-400 font-semibold">{selectedAlert.id}</div>
                  <div className="text-amber-400 font-semibold">{compareAlert.id}</div>
                  <div className="text-slate-400">Priority</div>
                  <div>{selectedAlert.priority}</div>
                  <div>{compareAlert.priority}</div>
                  <div className="text-slate-400">Category</div>
                  <div>{selectedAlert.category}</div>
                  <div>{compareAlert.category}</div>
                  <div className="text-slate-400">Status</div>
                  <div>{selectedAlert.status}</div>
                  <div>{compareAlert.status}</div>
                  <div className="text-slate-400">Battery</div>
                  <div>{selectedAlert.battery}%</div>
                  <div>{compareAlert.battery}%</div>
                </div>
              </div>
            )}

            {rightMode === "resources" && (
              <div className="space-y-2 text-xs">
                <p className="text-slate-400">
                  Simulated relay nodes, shelters, and SAR units backing dashboard readiness calculations.
                </p>
                {SIM_RESOURCES.map((res) => (
                  <div key={res.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-white">{res.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {res.type} • {res.sector}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] font-bold text-emerald-300">{res.status}</div>
                      <div className="text-[10px] text-slate-400">{res.capacityLabel}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
