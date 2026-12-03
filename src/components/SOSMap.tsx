
"use client";

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, LayersControl } from 'react-leaflet';
import { SOS } from '@/lib/store';

import type * as LeafletTypes from 'leaflet';

let L: typeof LeafletTypes | undefined;

function ChangeView({ center, zoom }: { center: [number, number], zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
}

export default function SOSMap({ alerts = [], activeAlert }: { alerts: SOS[], activeAlert?: SOS }) {
  const [mounted, setMounted] = useState(false);
  const [icons, setIcons] = useState<Record<string, LeafletTypes.DivIcon>>({});
  const [debugLog, setDebugLog] = useState<string[]>([]);

  const addLog = (msg: string) => {
    setDebugLog(prev => [...prev.slice(-4), `${new Date().toLocaleTimeString()}: ${msg}`]);
  };

  useEffect(() => {
    const initLeaflet = async () => {
      try {
        addLog("Initializing Leaflet...");
        const leaflet = (await import('leaflet')).default;
        L = leaflet;

        const DefaultIcon = leaflet.icon({
          iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41],
        });
        leaflet.Marker.prototype.options.icon = DefaultIcon;

        const createPulseIcon = (color: string) => leaflet.divIcon({
          className: 'custom-div-icon',
          html: `<div style="background-color: ${color}; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 20px ${color};" class="pulse-marker"></div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        setIcons({
          Critical: createPulseIcon('#ef4444'),
          High: createPulseIcon('#f97316'),
          Moderate: createPulseIcon('#3b82f6'),
          Low: createPulseIcon('#10b981'),
        });

        addLog("Leaflet Ready.");
        setMounted(true);
      } catch (err: unknown) {
        addLog(`Leaflet Error: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    initLeaflet();
  }, []);

  if (!mounted || !L) return (
    <div style={{ height: '100%', width: '100%', background: '#020617', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
      <p style={{ fontSize: '14px', letterSpacing: '2px', marginBottom: '10px' }}>INITIALIZING OPERATIONAL THEATRE...</p>
      <div style={{ fontSize: '10px', fontFamily: 'monospace', opacity: 0.6 }}>
        {debugLog.map((log, i) => <div key={i}>{log}</div>)}
      </div>
    </div>
  );

  const hasAlerts = alerts.length > 0;
  const mapCenter: [number, number] = activeAlert
    ? [activeAlert.lat, activeAlert.lng]
    : hasAlerts
      ? [alerts[0].lat, alerts[0].lng]
      : [28.6139, 77.2090];

  const mapZoom = activeAlert || hasAlerts ? 15 : 4;

  return (
    <div style={{ height: '100%', width: '100%', position: 'absolute', top: 0, left: 0 }}>
      {/* Explicit Leaflet Z-Index Fix */}
      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%', background: '#020617', zIndex: 1 }}
        zoomControl={false}
      >
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="Satellite">
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution='&copy; Esri'
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="Terrain">
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OSM'
            />
          </LayersControl.BaseLayer>
        </LayersControl>

        <ChangeView center={mapCenter} zoom={mapZoom} />

        {alerts.map((alert) => (
          <Marker
            key={alert.id}
            position={[alert.lat, alert.lng]}
            icon={icons[alert.priority] || icons.Low}
          >
            <Popup className="disaster-popup">
              <div style={{ minWidth: '200px', color: 'white' }}>
                <div style={{ fontSize: '10px', color: '#ef4444', fontWeight: 'bold' }}>LIVE INCIDENT</div>
                <h3 style={{ margin: '5px 0', fontSize: '14px' }}>{alert.category}</h3>
                <p style={{ margin: '10px 0', fontSize: '12px' }}>{alert.message}</p>
                <div style={{ fontSize: '10px', opacity: 0.6 }}>{alert.lat.toFixed(4)}, {alert.lng.toFixed(4)}</div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <div style={{ position: 'absolute', bottom: '10px', left: '10px', zIndex: 100, fontSize: '10px', background: 'rgba(0,0,0,0.5)', padding: '5px', borderRadius: '4px', color: '#10b981' }}>
        SYSTEM STATUS: MAP_THEATRE_ACTIVE | ASSETS: {alerts.length}
      </div>

      <style jsx global>{`
        .leaflet-container { background: #020617 !important; outline: none; }
        .pulse-marker { animation: map-pulse 1.5s infinite; }
        @keyframes map-pulse {
          0% { transform: scale(1); opacity: 1; }
          100% { transform: scale(3); opacity: 0; }
        }
        .disaster-popup .leaflet-popup-content-wrapper {
          background: #0f172a !important;
          color: white !important;
          border-radius: 8px;
        }
      `}</style>
    </div>
  );
}
