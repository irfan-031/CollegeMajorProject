import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { OSMService } from '../services/OSMService';

export interface EmergencyState {
  // Emergency Mode
  isEmergencyMode: boolean;
  emergencyType: 'help' | 'accident' | 'medical' | 'fire' | null;
  emergencyTimestamp: Date | null;
  
  // Location State
  currentLocation: {
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: Date;
  } | null;
  locationPermission: 'granted' | 'denied' | 'pending';
  
  // Services State
  nearbyHospitals: OSMService[];
  nearbyPoliceStations: OSMService[];
  nearbyFireStations: OSMService[];
  nearbyPharmacies: OSMService[];
  servicesLastUpdated: Date | null;
  
  // Notifications State
  notifications: Array<{
    id: string;
    title: string;
    body: string;
    timestamp: Date;
    read: boolean;
  }>;
  
  // Offline State
  isOnline: boolean;
  offlineData: {
    hospitals: OSMService[];
    policeStations: OSMService[];
    lastSync: Date | null;
  };
  
  // Actions
  setEmergencyMode: (isEmergency: boolean, type?: EmergencyState['emergencyType']) => void;
  setLocation: (location: EmergencyState['currentLocation']) => void;
  setLocationPermission: (permission: EmergencyState['locationPermission']) => void;
  setServices: (services: {
    hospitals: OSMService[];
    policeStations: OSMService[];
    fireStations: OSMService[];
    pharmacies: OSMService[];
  }) => void;
  addNotification: (notification: Omit<EmergencyState['notifications'][0], 'id' | 'timestamp'>) => void;
  markNotificationRead: (id: string) => void;
  setOnlineStatus: (isOnline: boolean) => void;
  updateOfflineData: (data: Partial<EmergencyState['offlineData']>) => void;
  clearEmergencyMode: () => void;
  clearNotifications: () => void;
}

export const useEmergencyStore = create<EmergencyState>()(
  persist(
    (set, get) => ({
      // Initial State
      isEmergencyMode: false,
      emergencyType: null,
      emergencyTimestamp: null,
      currentLocation: null,
      locationPermission: 'pending',
      nearbyHospitals: [],
      nearbyPoliceStations: [],
      nearbyFireStations: [],
      nearbyPharmacies: [],
      servicesLastUpdated: null,
      notifications: [],
      isOnline: navigator.onLine,
      offlineData: {
        hospitals: [],
        policeStations: [],
        lastSync: null
      },

      // Actions
      setEmergencyMode: (isEmergency, type) => set({
        isEmergencyMode: isEmergency,
        emergencyType: type || null,
        emergencyTimestamp: isEmergency ? new Date() : null
      }),

      setLocation: (location) => set({
        currentLocation: location
      }),

      setLocationPermission: (permission) => set({
        locationPermission: permission
      }),

      setServices: (services) => set({
        nearbyHospitals: services.hospitals,
        nearbyPoliceStations: services.policeStations,
        nearbyFireStations: services.fireStations,
        nearbyPharmacies: services.pharmacies,
        servicesLastUpdated: new Date()
      }),

      addNotification: (notification) => set((state) => ({
        notifications: [
          {
            id: Date.now().toString(),
            timestamp: new Date(),
            ...notification
          },
          ...state.notifications
        ].slice(0, 50) // Keep only last 50 notifications
      })),

      markNotificationRead: (id) => set((state) => ({
        notifications: state.notifications.map(notif =>
          notif.id === id ? { ...notif, read: true } : notif
        )
      })),

      setOnlineStatus: (isOnline) => set({
        isOnline
      }),

      updateOfflineData: (data) => set((state) => ({
        offlineData: {
          ...state.offlineData,
          ...data
        }
      })),

      clearEmergencyMode: () => set({
        isEmergencyMode: false,
        emergencyType: null,
        emergencyTimestamp: null
      }),

      clearNotifications: () => set({
        notifications: []
      })
    }),
    {
      name: 'emergency-store',
      partialize: (state) => ({
        // Only persist certain parts of the state
        offlineData: state.offlineData,
        notifications: state.notifications,
        locationPermission: state.locationPermission
      })
    }
  )
);

// Online/Offline detection
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    useEmergencyStore.getState().setOnlineStatus(true);
  });
  
  window.addEventListener('offline', () => {
    useEmergencyStore.getState().setOnlineStatus(false);
  });
} 