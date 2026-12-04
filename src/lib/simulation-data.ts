import type { SOS } from "./store";

export interface SimResource {
  id: string;
  name: string;
  type: "Relay Node" | "Shelter" | "Medical/SAR";
  sector: string;
  status: "Online" | "Available" | "Deployed" | "Degraded";
  capacityLabel: string;
}

export interface DisasterScenario {
  scenarioId: string;
  title: string;
  category: string;
  priority: "Critical" | "High" | "Moderate" | "Low";
  lat: number;
  lng: number;
  sector: string;
  battery: number;
  isOffline: boolean;
  message: string;
  demonstrates: string;
}

export const DISASTER_SCENARIOS: DisasterScenario[] = [
  { scenarioId: "AM-01", title: "Urban Flash Flooding", category: "Flooding", priority: "Critical", lat: 19.076, lng: 72.8777, sector: "Sector-West-01 (Sim)", battery: 22, isOffline: true, message: "[SIM] Rapid stormwater surge flooding ground-floor transit underpass; 6 commuters stranded.", demonstrates: "Critical flood classification + offline mesh telemetry." },
  { scenarioId: "AM-02", title: "Residential Ground-Floor Flooding", category: "Flooding", priority: "High", lat: 19.2183, lng: 72.9781, sector: "Sector-West-02 (Sim)", battery: 48, isOffline: false, message: "[SIM] Water entering ground-floor apartments in low-lying housing block; elderly family requesting boat evacuation.", demonstrates: "Residential flood triage and evacuation unit routing." },
  { scenarioId: "AM-03", title: "Arterial Road Submergence", category: "Flooding", priority: "Moderate", lat: 18.5204, lng: 73.8567, sector: "Sector-West-03 (Sim)", battery: 67, isOffline: false, message: "[SIM] Main arterial highway submerged 2.5 ft near junction; ambulances rerouting needed.", demonstrates: "Moderate infrastructure flood alert." },
  { scenarioId: "AM-04", title: "Rising River Embankment Overflow", category: "Flooding", priority: "Critical", lat: 26.1445, lng: 91.7362, sector: "Sector-East-01 (Sim)", battery: 19, isOffline: true, message: "[SIM] Simulated river gauge exceeded danger mark; embankment breach risk near riverside settlement.", demonstrates: "Critical river-surge warning via relay mesh." },
  { scenarioId: "AM-05", title: "Severe Monsoon Waterlogging", category: "Flooding", priority: "Low", lat: 22.5726, lng: 88.3639, sector: "Sector-East-02 (Sim)", battery: 74, isOffline: false, message: "[SIM] Ankle-deep waterlogging blocking pedestrian clinic access; drainage pump requested.", demonstrates: "Low-priority municipal pump dispatch." },
  { scenarioId: "AM-06", title: "Hillside Landslide Debris", category: "Landslide", priority: "Critical", lat: 31.1048, lng: 77.1734, sector: "Sector-North-01 (Sim)", battery: 15, isOffline: true, message: "[SIM] Slope failure blocked mountain corridor; two passenger vans trapped behind boulder debris.", demonstrates: "Critical terrain collapse & low-battery alert." },
  { scenarioId: "AM-07", title: "Seismic Tremor Impact Report", category: "Earthquake", priority: "Critical", lat: 23.242, lng: 69.6669, sector: "Sector-West-04 (Sim)", battery: 31, isOffline: true, message: "[SIM] Strong tremor reported in simulated zone; masonry cracks and power loss across three blocks.", demonstrates: "Earthquake impact mapping and SAR mobilization." },
  { scenarioId: "AM-08", title: "Multi-Storey Building Evacuation", category: "Evacuation", priority: "High", lat: 28.6139, lng: 77.209, sector: "Sector-North-02 (Sim)", battery: 54, isOffline: false, message: "[SIM] Smoke alarm and stairwell congestion in 7-floor commercial building; 40 occupants evacuating.", demonstrates: "Evacuation coordination & shelter capacity matching." },
  { scenarioId: "AM-09", title: "Partial Wall Structural Damage", category: "Structural", priority: "High", lat: 23.0225, lng: 72.5714, sector: "Sector-West-05 (Sim)", battery: 42, isOffline: false, message: "[SIM] Retaining wall collapsed beside warehouse access lane; structural inspection team requested.", demonstrates: "Structural hazard prioritization." },
  { scenarioId: "AM-10", title: "Residential Kitchen Gas Fire", category: "Fire", priority: "Critical", lat: 12.9716, lng: 77.5946, sector: "Sector-South-01 (Sim)", battery: 61, isOffline: false, message: "[SIM] Active residential kitchen fire on 3rd floor; heavy smoke visible from street.", demonstrates: "Immediate Critical fire dispatch." },
  { scenarioId: "AM-11", title: "Industrial Chemical Storage Fire", category: "Fire", priority: "Critical", lat: 21.1702, lng: 72.8311, sector: "Sector-West-06 (Sim)", battery: 37, isOffline: true, message: "[SIM] Simulated solvent drum ignition in industrial estate perimeter; downwind buffer zone advised.", demonstrates: "Industrial hazard containment simulation." },
  { scenarioId: "AM-12", title: "Dry Scrub & Forest Perimeter Fire", category: "Fire", priority: "High", lat: 30.3165, lng: 78.0322, sector: "Sector-North-03 (Sim)", battery: 29, isOffline: true, message: "[SIM] Brushfire spreading along ridge trail 400m from ranger outpost; wind shifting south.", demonstrates: "Perimeter wildfire tracking in offline mesh." },
  { scenarioId: "AM-13", title: "Cyclone Landfall Wind Damage", category: "Cyclone", priority: "Critical", lat: 19.8135, lng: 85.8312, sector: "Sector-Coast-01 (Sim)", battery: 18, isOffline: true, message: "[SIM] Simulated 115 km/h gusts tore roofing off community hall; 22 residents moving to bunker.", demonstrates: "Coastal cyclone shelter coordination." },
  { scenarioId: "AM-14", title: "Severe Squall & Fallen Trees", category: "Storm", priority: "Moderate", lat: 17.385, lng: 78.4867, sector: "Sector-South-02 (Sim)", battery: 71, isOffline: false, message: "[SIM] Severe thunderstorm uprooted two avenue trees onto parked vehicles; lane clearance needed.", demonstrates: "Moderate storm obstacle triage." },
  { scenarioId: "AM-15", title: "Coastal Tidal Surge Flooding", category: "Flooding", priority: "High", lat: 13.0827, lng: 80.2707, sector: "Sector-Coast-02 (Sim)", battery: 45, isOffline: false, message: "[SIM] High-tide coastal surge flooding harbor access road; fishing jetty evacuated.", demonstrates: "Coastal surge simulation." },
  { scenarioId: "AM-16", title: "Extreme Heatwave Cooling Aid", category: "Heatwave", priority: "Moderate", lat: 26.9124, lng: 75.7873, sector: "Sector-North-04 (Sim)", battery: 82, isOffline: false, message: "[SIM] Outdoor transit queue reporting heat exhaustion symptoms; mobile ORS & shade tent needed.", demonstrates: "Heatwave public-health assistance." },
  { scenarioId: "AM-17", title: "Substation Grid Power Outage", category: "Utility Outage", priority: "High", lat: 26.8467, lng: 80.9462, sector: "Sector-North-05 (Sim)", battery: 24, isOffline: false, message: "[SIM] Feeder outage left clinic generator at 2 hours fuel; priority restoration requested.", demonstrates: "Critical utility backup prioritization." },
  { scenarioId: "AM-18", title: "Cellular Tower Backhaul Outage", category: "Comms Outage", priority: "Moderate", lat: 25.5941, lng: 85.1376, sector: "Sector-East-03 (Sim)", battery: 33, isOffline: true, message: "[SIM] Cellular backhaul down in training sector; 4 alerts relayed via local Bluetooth mesh hop.", demonstrates: "Mesh fallback communication mode." },
  { scenarioId: "AM-19", title: "Highway Bridge Road Obstruction", category: "Obstruction", priority: "Moderate", lat: 21.1458, lng: 79.0882, sector: "Sector-Central-01 (Sim)", battery: 64, isOffline: false, message: "[SIM] Overturned freight trailer blocking 2 lanes on eastbound bypass; crane recovery needed.", demonstrates: "Logistics corridor clearance triage." },
  { scenarioId: "AM-20", title: "Stranded Bus Passengers", category: "Rescue", priority: "High", lat: 15.2993, lng: 74.124, sector: "Sector-West-07 (Sim)", battery: 27, isOffline: true, message: "[SIM] Intercity bus stranded between flooded culverts with 18 passengers; high-clearance transport needed.", demonstrates: "Stranded passenger extraction simulation." },
  { scenarioId: "AM-21", title: "Acute Trauma Medical Aid", category: "Medical", priority: "Critical", lat: 22.7196, lng: 75.8577, sector: "Sector-Central-02 (Sim)", battery: 52, isOffline: false, message: "[SIM] Injured worker with severe bleeding near construction depot; ALS ambulance dispatched.", demonstrates: "Critical P1 medical triage." },
  { scenarioId: "AM-22", title: "Missing Hiker Search Simulation", category: "Search & Rescue", priority: "High", lat: 11.4102, lng: 76.695, sector: "Sector-South-03 (Sim)", battery: 14, isOffline: true, message: "[SIM] Last GPS ping from overdue solo hiker near fog-bound valley trailhead.", demonstrates: "Last-known-coordinate SAR sweep." },
  { scenarioId: "AM-23", title: "Isolated Ward Food Supply Request", category: "Supply", priority: "Low", lat: 20.2961, lng: 85.8245, sector: "Sector-East-04 (Sim)", battery: 79, isOffline: false, message: "[SIM] Cut-off relief camp requesting 120 dry ration kits for next 48 hours.", demonstrates: "Low-urgency humanitarian logistics." },
  { scenarioId: "AM-24", title: "Contaminated Well Water Request", category: "Water Supply", priority: "Moderate", lat: 9.9312, lng: 76.2673, sector: "Sector-South-04 (Sim)", battery: 68, isOffline: false, message: "[SIM] Flood runoff contaminated local wells; 3,000L potable water tanker requested.", demonstrates: "Potable water relief routing." },
  { scenarioId: "AM-25", title: "Temporary Emergency Shelter Need", category: "Shelter", priority: "Moderate", lat: 24.5854, lng: 73.7125, sector: "Sector-West-08 (Sim)", battery: 59, isOffline: false, message: "[SIM] 14 displaced residents from low-lying lane seeking overnight dry shelter cots.", demonstrates: "Shelter occupancy allocation." },
];

export const SIM_RESOURCES: SimResource[] = [
  { id: "RLY-01", name: "West-Mesh Alpha", type: "Relay Node", sector: "Sector-West-01", status: "Online", capacityLabel: "98% link" },
  { id: "RLY-02", name: "Coast-Repeater Bravo", type: "Relay Node", sector: "Sector-Coast-01", status: "Online", capacityLabel: "94% link" },
  { id: "RLY-03", name: "North-Ridge Hop", type: "Relay Node", sector: "Sector-North-01", status: "Degraded", capacityLabel: "62% link" },
  { id: "RLY-04", name: "East-River Gateway", type: "Relay Node", sector: "Sector-East-01", status: "Online", capacityLabel: "91% link" },
  { id: "RLY-05", name: "South-Metro Node", type: "Relay Node", sector: "Sector-South-01", status: "Online", capacityLabel: "99% link" },
  { id: "RLY-06", name: "Central-Hub Relay", type: "Relay Node", sector: "Sector-Central-01", status: "Online", capacityLabel: "95% link" },
  { id: "SHL-01", name: "Civic Hall Shelter (Sim)", type: "Shelter", sector: "Sector-West-02", status: "Available", capacityLabel: "140 / 200 cots" },
  { id: "SHL-02", name: "Coastal Cyclone Bunker", type: "Shelter", sector: "Sector-Coast-01", status: "Available", capacityLabel: "85 / 150 cots" },
  { id: "SHL-03", name: "Highland School Camp", type: "Shelter", sector: "Sector-North-02", status: "Available", capacityLabel: "60 / 120 cots" },
  { id: "SHL-04", name: "Metro Relief Pavilion", type: "Shelter", sector: "Sector-South-02", status: "Available", capacityLabel: "90 / 180 cots" },
  { id: "SAR-01", name: "Swift-Water Team 1", type: "Medical/SAR", sector: "Sector-West-01", status: "Deployed", capacityLabel: "2 boats active" },
  { id: "SAR-02", name: "ALS Trauma Unit 4", type: "Medical/SAR", sector: "Sector-Central-02", status: "Available", capacityLabel: "Ready (4 min)" },
  { id: "SAR-03", name: "Mountain Rescue Squad", type: "Medical/SAR", sector: "Sector-North-01", status: "Available", capacityLabel: "Ready (8 min)" },
  { id: "SAR-04", name: "Hazmat Fire Engine 2", type: "Medical/SAR", sector: "Sector-West-06", status: "Available", capacityLabel: "Ready (5 min)" },
];

export function buildSeededIncidents(): SOS[] {
  const baseMs = Date.UTC(2026, 11, 4, 3, 0, 0);
  const rows: SOS[] = [];

  // 25 core named scenarios + 35 deterministic secondary cluster incidents = 60 total
  for (let i = 0; i < 60; i++) {
    const sc = DISASTER_SCENARIOS[i % DISASTER_SCENARIOS.length];
    const isSecondary = i >= DISASTER_SCENARIOS.length;
    const jitterLat = isSecondary ? ((i % 7) - 3) * 0.018 : 0;
    const jitterLng = isSecondary ? (((i * 3) % 7) - 3) * 0.018 : 0;
    const status: SOS["status"] =
      i < 25
        ? i % 5 === 4
          ? "Assigned"
          : "New"
        : i % 4 === 0
          ? "Rescued"
          : i % 3 === 0
            ? "Assigned"
            : "New";

    rows.push({
      id: `SIM-${String(i + 1).padStart(3, "0")}`,
      lat: Number((sc.lat + jitterLat).toFixed(5)),
      lng: Number((sc.lng + jitterLng).toFixed(5)),
      message: isSecondary ? `${sc.message} (Cluster follow-up #${i + 1})` : sc.message,
      timestamp: new Date(baseMs - i * 7 * 60 * 1000).toISOString(),
      battery: Math.max(8, (sc.battery + i * 3) % 96),
      isOffline: sc.isOffline,
      priority: sc.priority,
      category: sc.category,
      status,
    });
  }
  return rows;
}
