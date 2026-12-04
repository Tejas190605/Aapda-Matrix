import { buildSeededIncidents } from "./simulation-data";

export interface SOS {
  id: string;
  lat: number;
  lng: number;
  message: string;
  timestamp: string;
  battery: number;
  isOffline: boolean;
  priority: "Critical" | "High" | "Moderate" | "Low";
  category: string;
  status: "New" | "Assigned" | "Rescued";
}

declare global {
  var sosStore: SOS[] | undefined;
}

const initialData: SOS[] = buildSeededIncidents();

const store = global.sosStore || initialData;
if (process.env.NODE_ENV !== "production") global.sosStore = store;

export const getSOS = () => store;

export const addSOS = (sos: Omit<SOS, "id" | "timestamp" | "status">) => {
  const newSOS: SOS = {
    ...sos,
    id: `SIM-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    status: "New",
  };
  store.unshift(newSOS);
  return newSOS;
};

export const updateSOS = (id: string, updates: Partial<SOS>) => {
  const index = store.findIndex((s) => s.id === id);
  if (index !== -1) {
    store[index] = { ...store[index], ...updates };
    return store[index];
  }
  return null;
};
