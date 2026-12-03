
export interface SOS {
          id: string;
          lat: number;
          lng: number;
          message: string;
          timestamp: string;
          battery: number;
          isOffline: boolean;
          priority: 'Critical' | 'High' | 'Moderate' | 'Low';
          category: string;
          status: 'New' | 'Assigned' | 'Rescued';
}

// In-memory store (Global singleton)
declare global {
          var sosStore: SOS[] | undefined;
}

// EMPTY initial data so the map is clean and only shows YOUR location
const initialData: SOS[] = [];

const store = global.sosStore || initialData;
if (process.env.NODE_ENV !== 'production') global.sosStore = store;

export const getSOS = () => store;
export const addSOS = (sos: Omit<SOS, 'id' | 'timestamp' | 'status'>) => {
          const newSOS: SOS = {
                    ...sos,
                    id: Math.random().toString(36).substring(7),
                    timestamp: new Date().toISOString(),
                    status: 'New',
          };
          store.unshift(newSOS);
          return newSOS;
};

export const updateSOS = (id: string, updates: Partial<SOS>) => {
          const index = store.findIndex(s => s.id === id);
          if (index !== -1) {
                    store[index] = { ...store[index], ...updates };
                    return store[index];
          }
          return null;
};
