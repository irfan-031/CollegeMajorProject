import { OSMService } from './OSMService';

export interface OfflineData {
  hospitals: OSMService[];
  policeStations: OSMService[];
  fireStations: OSMService[];
  pharmacies: OSMService[];
  lastSync: Date;
  userLocation: {
    latitude: number;
    longitude: number;
    timestamp: Date;
  } | null;
}

export class OfflineService {
  private static readonly DB_NAME = 'EmergencyResponseDB';
  private static readonly DB_VERSION = 1;
  private static readonly STORES = {
    services: 'services',
    location: 'location',
    notifications: 'notifications'
  };

  private db: IDBDatabase | null = null;

  /**
   * Initialize IndexedDB
   */
  async initialize(): Promise<void> {
    try {
      this.db = await this.openDatabase();
      console.log('✅ Offline service initialized');
    } catch (error) {
      console.error('❌ Failed to initialize offline service:', error);
    }
  }

  /**
   * Open IndexedDB database
   */
  private openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create stores
        if (!db.objectStoreNames.contains(this.STORES.services)) {
          const servicesStore = db.createObjectStore(this.STORES.services, { keyPath: 'id' });
          servicesStore.createIndex('type', 'type', { unique: false });
          servicesStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        if (!db.objectStoreNames.contains(this.STORES.location)) {
          db.createObjectStore(this.STORES.location, { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains(this.STORES.notifications)) {
          const notificationsStore = db.createObjectStore(this.STORES.notifications, { keyPath: 'id' });
          notificationsStore.createIndex('timestamp', 'timestamp', { unique: false });
          notificationsStore.createIndex('read', 'read', { unique: false });
        }
      };
    });
  }

  /**
   * Cache emergency services data
   */
  async cacheServices(services: {
    hospitals: OSMService[];
    policeStations: OSMService[];
    fireStations: OSMService[];
    pharmacies: OSMService[];
  }): Promise<void> {
    if (!this.db) return;

    const transaction = this.db.transaction([this.STORES.services], 'readwrite');
    const store = transaction.objectStore(this.STORES.services);

    const timestamp = new Date();

    // Cache hospitals
    for (const hospital of services.hospitals) {
      await this.putInStore(store, {
        ...hospital,
        timestamp,
        type: 'hospital'
      });
    }

    // Cache police stations
    for (const police of services.policeStations) {
      await this.putInStore(store, {
        ...police,
        timestamp,
        type: 'police'
      });
    }

    // Cache fire stations
    for (const fire of services.fireStations) {
      await this.putInStore(store, {
        ...fire,
        timestamp,
        type: 'fire'
      });
    }

    // Cache pharmacies
    for (const pharmacy of services.pharmacies) {
      await this.putInStore(store, {
        ...pharmacy,
        timestamp,
        type: 'pharmacy'
      });
    }

    console.log('✅ Services cached for offline use');
  }

  /**
   * Get cached services
   */
  async getCachedServices(): Promise<OfflineData> {
    if (!this.db) {
      return {
        hospitals: [],
        policeStations: [],
        fireStations: [],
        pharmacies: [],
        lastSync: new Date(0),
        userLocation: null
      };
    }

    const transaction = this.db.transaction([this.STORES.services], 'readonly');
    const store = transaction.objectStore(this.STORES.services);

    const hospitals = await this.getFromStoreByType(store, 'hospital');
    const policeStations = await this.getFromStoreByType(store, 'police');
    const fireStations = await this.getFromStoreByType(store, 'fire');
    const pharmacies = await this.getFromStoreByType(store, 'pharmacy');

    const lastSync = new Date(Math.max(
      ...hospitals.map(h => h.timestamp?.getTime() || 0),
      ...policeStations.map(p => p.timestamp?.getTime() || 0),
      ...fireStations.map(f => f.timestamp?.getTime() || 0),
      ...pharmacies.map(ph => ph.timestamp?.getTime() || 0)
    ));

    return {
      hospitals,
      policeStations,
      fireStations,
      pharmacies,
      lastSync,
      userLocation: await this.getCachedLocation()
    };
  }

  /**
   * Cache user location
   */
  async cacheLocation(latitude: number, longitude: number): Promise<void> {
    if (!this.db) return;

    const transaction = this.db.transaction([this.STORES.location], 'readwrite');
    const store = transaction.objectStore(this.STORES.location);

    await this.putInStore(store, {
      id: 'current',
      latitude,
      longitude,
      timestamp: new Date()
    });
  }

  /**
   * Get cached location
   */
  async getCachedLocation(): Promise<{ latitude: number; longitude: number; timestamp: Date } | null> {
    if (!this.db) return null;

    const transaction = this.db.transaction([this.STORES.location], 'readonly');
    const store = transaction.objectStore(this.STORES.location);

    try {
      const location = await this.getFromStore(store, 'current');
      return location;
    } catch {
      return null;
    }
  }

  /**
   * Cache notification
   */
  async cacheNotification(notification: {
    title: string;
    body: string;
    data?: any;
  }): Promise<void> {
    if (!this.db) return;

    const transaction = this.db.transaction([this.STORES.notifications], 'readwrite');
    const store = transaction.objectStore(this.STORES.notifications);

    await this.putInStore(store, {
      id: Date.now().toString(),
      ...notification,
      timestamp: new Date(),
      read: false
    });
  }

  /**
   * Get cached notifications
   */
  async getCachedNotifications(): Promise<Array<{
    id: string;
    title: string;
    body: string;
    timestamp: Date;
    read: boolean;
  }>> {
    if (!this.db) return [];

    const transaction = this.db.transaction([this.STORES.notifications], 'readonly');
    const store = transaction.objectStore(this.STORES.notifications);

    return await this.getAllFromStore(store);
  }

  /**
   * Mark notification as read
   */
  async markNotificationRead(id: string): Promise<void> {
    if (!this.db) return;

    const transaction = this.db.transaction([this.STORES.notifications], 'readwrite');
    const store = transaction.objectStore(this.STORES.notifications);

    const notification = await this.getFromStore(store, id);
    if (notification) {
      notification.read = true;
      await this.putInStore(store, notification);
    }
  }

  /**
   * Clear old cached data
   */
  async clearOldData(daysOld: number = 7): Promise<void> {
    if (!this.db) return;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const transaction = this.db.transaction([this.STORES.services], 'readwrite');
    const store = transaction.objectStore(this.STORES.services);

    const allServices = await this.getAllFromStore(store);
    const oldServices = allServices.filter(service => 
      service.timestamp && service.timestamp < cutoffDate
    );

    for (const service of oldServices) {
      await this.deleteFromStore(store, service.id);
    }

    console.log(`🗑️ Cleared ${oldServices.length} old cached services`);
  }

  /**
   * Get total cache size
   */
  async getCacheSize(): Promise<number> {
    if (!this.db) return 0;

    const transaction = this.db.transaction([this.STORES.services], 'readonly');
    const store = transaction.objectStore(this.STORES.services);

    const allServices = await this.getAllFromStore(store);
    return allServices.length;
  }

  // Helper methods for IndexedDB operations
  private async putInStore(store: IDBObjectStore, data: any): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = store.put(data);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  private async getFromStore(store: IDBObjectStore, key: string): Promise<any> {
    return new Promise((resolve, reject) => {
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  private async getFromStoreByType(store: IDBObjectStore, type: string): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const request = store.index('type').getAll(type);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  private async getAllFromStore(store: IDBObjectStore): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  private async deleteFromStore(store: IDBObjectStore, key: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = store.delete(key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}

// Service Worker for offline functionality
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js')
    .then(registration => {
      console.log('✅ Service Worker registered:', registration);
    })
    .catch(error => {
      console.error('❌ Service Worker registration failed:', error);
    });
} 