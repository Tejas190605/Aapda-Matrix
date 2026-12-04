"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap, LayersControl } from "react-leaflet";
import { SOS } from "@/lib/store";
import type * as LeafletTypes from "leaflet";

let L: typeof LeafletTypes | undefined;

function ChangeView({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
}

export default function SOSMap({
  alerts = [],
  activeAlert,
  onSelectAlert,
}: {
  alerts: SOS[];
  activeAlert?: SOS;
  onSelectAlert?: (sos: SOS) => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [icons, setIcons] = useState<Record<string, LeafletTypes.DivIcon>>({});

  useEffect(() => {
    const initLeaflet = async () => {
      try {
        const leaflet = (await import("leaflet")).default;
        L = leaflet;

        const DefaultIcon = leaflet.icon({
          iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
          shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
          iconSize: [25, 41],
          iconAnchor: [12, 41],
        });
        leaflet.Marker.prototype.options.icon = DefaultIcon;

        const createPulseIcon = (color: string) =>
          leaflet.divIcon({
            className: "custom-div-icon",
            html: `<div style="background-color:${color};width:14px;height:14px;border-radius:50%;border:2.5px solid #ffffff;box-shadow:0 0 12px ${color};"></div>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10],
          });

        setIcons({
          Critical: createPulseIcon("#ef4444"),
          High: createPulseIcon("#f97316"),
          Moderate: createPulseIcon("#3b82f6"),
          Low: createPulseIcon("#10b981"),
        });
        setMounted(true);
      } catch (err) {
        console.error("Leaflet init error", err);
      }
    };
    void initLeaflet();
  }, []);

  if (!mounted || !L) {
    return (
      <div className="h-full w-full bg-slate-950 flex flex-col items-center justify-center text-slate-400 text-xs tracking-widest">
        INITIALIZING SIMULATION MAP...
      </div>
    );
  }

  const mapCenter: [number, number] = activeAlert ? [activeAlert.lat, activeAlert.lng] : [21.1458, 79.0882];
  const mapZoom = activeAlert ? 12 : 5;

  return (
    <div style={{ height: "100%", width: "100%", position: "relative" }}>
      <MapContainer center={mapCenter} zoom={mapZoom} style={{ height: "100%", width: "100%", background: "#020617" }} scrollWheelZoom>
        <ChangeView center={mapCenter} zoom={mapZoom} />
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="Dark Tactical Grid">
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution="&copy; CARTO &copy; OpenStreetMap"
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="Satellite View">
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution="&copy; Esri"
            />
          </LayersControl.BaseLayer>
        </LayersControl>

        {alerts.map((alert) => (
          <Marker
            key={alert.id}
            position={[alert.lat, alert.lng]}
            icon={icons[alert.priority] || icons.Low}
            eventHandlers={{
              click: () => onSelectAlert?.(alert),
            }}
          >
            <Popup>
              <div className="text-slate-900 text-xs space-y-1 max-w-[220px]">
                <div className="font-bold">
                  {alert.id} • {alert.priority} ({alert.category})
                </div>
                <div>{alert.message}</div>
                <div className="text-[11px] text-slate-600">
                  Status: {alert.status} • Battery: {alert.battery}%
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
