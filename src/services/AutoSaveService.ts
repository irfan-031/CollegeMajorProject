import { Capacitor } from '@capacitor/core';

// Fallback implementations for when Capacitor is not available
const createFallbackPreferences = () => ({
  set: async (options: any) => {
    localStorage.setItem(options.key, options.value);
    return Promise.resolve();
  },
  get: async (options: any) => {
    const value = localStorage.getItem(options.key);
    return Promise.resolve({ value });
  },
  clear: async () => {
    localStorage.clear();
    return Promise.resolve();
  }
});

const createFallbackDevice = () => ({
  getId: async () => {
    return Promise.resolve({ uuid: 'web-device-' + Date.now() });
  }
});

// Dynamic imports with fallbacks (avoid importing native plugins on web)
const getPreferences = async () => {
  const platform = Capacitor.getPlatform();
  if (platform === 'web') {
    // Never import the Capacitor plugin on web to avoid runtime errors
    return createFallbackPreferences();
  }
  try {
    const { Preferences } = await import('@capacitor/preferences');
    return Preferences;
  } catch (error) {
    console.warn('Capacitor Preferences not available, using localStorage fallback');
    return createFallbackPreferences();
  }
};

const getDevice = async () => {
  const platform = Capacitor.getPlatform();
  if (platform === 'web') {
    return createFallbackDevice();
  }
  try {
    const { Device } = await import('@capacitor/device');
    return Device;
  } catch (error) {
    console.warn('Capacitor Device not available, using fallback');
    return createFallbackDevice();
  }
};

export interface ProfileData {
  name: string;
  email: string;
  phone: string;
  location: string;
  photo?: string;
  lastUpdated: string;
  deviceId?: string;
}

export interface AppSettings {
  appMode: 'manual' | 'automatic';
  permissionsGranted: boolean;
  emergencyContacts: string[];
  locationTracking: boolean;
  lastSync: string;
}

class AutoSaveService {
  private syncInterval: NodeJS.Timeout | null = null;
  private saveQueue: Map<string, any> = new Map();
  private isAndroid = false;
  private preferencesInstance: any = null;
  private deviceInstance: any = null;

  constructor() {
    this.isAndroid = Capacitor.getPlatform() === 'android';
    this.initializeService();
  }

  private async initializeService() {
    this.preferencesInstance = await getPreferences();
    this.deviceInstance = await getDevice();
    this.initializeAutoSync();
  }

  // Initialize automatic sync
  private async initializeAutoSync() {
    // Auto-sync every 30 seconds
    this.syncInterval = setInterval(() => {
      this.syncToAndroid();
    }, 30000);

    // Sync immediately on startup
    await this.syncToAndroid();
  }

  // Save profile data with auto-sync
  async saveProfile(profileData: ProfileData): Promise<void> {
    try {
      if (!this.deviceInstance) {
        this.deviceInstance = await getDevice();
      }
      
      const deviceInfo = await this.deviceInstance.getId();
      const enhancedData = {
        ...profileData,
        lastUpdated: new Date().toISOString(),
        deviceId: deviceInfo.uuid
      };

      // Save to local storage immediately
      localStorage.setItem('userProfile', JSON.stringify(enhancedData));
      
      // Add to sync queue for Android
      this.saveQueue.set('profile', enhancedData);

      if (this.isAndroid) {
        // Save to Android Preferences immediately
        if (!this.preferencesInstance) {
          this.preferencesInstance = await getPreferences();
        }
        
        await this.preferencesInstance.set({
          key: 'userProfile',
          value: JSON.stringify(enhancedData)
        });

        console.log('✅ Profile saved to Android storage');
      }

      console.log('✅ Profile auto-saved:', enhancedData);
    } catch (error) {
      console.error('❌ Failed to save profile:', error);
    }
  }

  // Save app settings with auto-sync
  async saveAppSettings(settings: AppSettings): Promise<void> {
    try {
      const enhancedSettings = {
        ...settings,
        lastSync: new Date().toISOString()
      };

      // Save to local storage immediately
      localStorage.setItem('appSettings', JSON.stringify(enhancedSettings));
      
      // Add to sync queue for Android
      this.saveQueue.set('settings', enhancedSettings);

      if (this.isAndroid) {
        // Save to Android Preferences immediately
        if (!this.preferencesInstance) {
          this.preferencesInstance = await getPreferences();
        }
        
        await this.preferencesInstance.set({
          key: 'appSettings',
          value: JSON.stringify(enhancedSettings)
        });

        console.log('✅ Settings saved to Android storage');
      }

      console.log('✅ Settings auto-saved:', enhancedSettings);
    } catch (error) {
      console.error('❌ Failed to save settings:', error);
    }
  }

  // Save location data with auto-sync
  async saveLocation(location: {latitude: number, longitude: number}, address?: string): Promise<void> {
    try {
      const locationData = {
        latitude: location.latitude,
        longitude: location.longitude,
        address: address || '',
        timestamp: new Date().toISOString()
      };

      // Save to local storage immediately
      localStorage.setItem('lastLocation', JSON.stringify(locationData));
      
      // Add to sync queue for Android
      this.saveQueue.set('location', locationData);

      if (this.isAndroid) {
        // Save to Android Preferences immediately
        if (!this.preferencesInstance) {
          this.preferencesInstance = await getPreferences();
        }
        await this.preferencesInstance.set({
          key: 'lastLocation',
          value: JSON.stringify(locationData)
        });

        console.log('✅ Location saved to Android storage');
      }

      console.log('✅ Location auto-saved:', locationData);
    } catch (error) {
      console.error('❌ Failed to save location:', error);
    }
  }

  // Save emergency data with auto-sync
  async saveEmergencyData(emergencyData: any): Promise<void> {
    try {
      const enhancedData = {
        ...emergencyData,
        timestamp: new Date().toISOString()
      };

      // Save to local storage immediately
      localStorage.setItem('emergencyData', JSON.stringify(enhancedData));
      
      // Add to sync queue for Android
      this.saveQueue.set('emergency', enhancedData);

      if (this.isAndroid) {
        // Save to Android Preferences immediately
        if (!this.preferencesInstance) {
          this.preferencesInstance = await getPreferences();
        }
        await this.preferencesInstance.set({
          key: 'emergencyData',
          value: JSON.stringify(enhancedData)
        });

        console.log('✅ Emergency data saved to Android storage');
      }

      console.log('✅ Emergency data auto-saved:', enhancedData);
    } catch (error) {
      console.error('❌ Failed to save emergency data:', error);
    }
  }

  // Load profile data from Android/localStorage
  async loadProfile(): Promise<ProfileData | null> {
    try {
      let profileData = null;

      if (this.isAndroid) {
        // Try to load from Android Preferences first
        if (!this.preferencesInstance) {
          this.preferencesInstance = await getPreferences();
        }
        
        const androidData = await this.preferencesInstance.get({ key: 'userProfile' });
        if (androidData.value) {
          profileData = JSON.parse(androidData.value);
          console.log('✅ Profile loaded from Android storage');
        }
      }

      // Fallback to localStorage
      if (!profileData) {
        const localData = localStorage.getItem('userProfile');
        if (localData) {
          profileData = JSON.parse(localData);
          console.log('✅ Profile loaded from localStorage');
        }
      }

      return profileData;
    } catch (error) {
      console.error('❌ Failed to load profile:', error);
      return null;
    }
  }

  // Load app settings from Android/localStorage
  async loadAppSettings(): Promise<AppSettings | null> {
    try {
      let settings = null;

      if (this.isAndroid) {
        // Try to load from Android Preferences first
        if (!this.preferencesInstance) {
          this.preferencesInstance = await getPreferences();
        }
        
        const androidData = await this.preferencesInstance.get({ key: 'appSettings' });
        if (androidData.value) {
          settings = JSON.parse(androidData.value);
          console.log('✅ Settings loaded from Android storage');
        }
      }

      // Fallback to localStorage
      if (!settings) {
        const localData = localStorage.getItem('appSettings');
        if (localData) {
          settings = JSON.parse(localData);
          console.log('✅ Settings loaded from localStorage');
        }
      }

      return settings;
    } catch (error) {
      console.error('❌ Failed to load settings:', error);
      return null;
    }
  }

  // Sync all data to Android storage
  async syncToAndroid(): Promise<void> {
    if (!this.isAndroid || this.saveQueue.size === 0) {
      return;
    }

    try {
      console.log('🔄 Syncing data to Android...');

      if (!this.preferencesInstance) {
        this.preferencesInstance = await getPreferences();
      }

      for (const [key, data] of this.saveQueue) {
        await this.preferencesInstance.set({
          key: key === 'profile' ? 'userProfile' : 
              key === 'settings' ? 'appSettings' :
              key === 'location' ? 'lastLocation' :
              key === 'emergency' ? 'emergencyData' : key,
          value: JSON.stringify(data)
        });
      }

      // Update sync timestamp
      await this.preferencesInstance.set({
        key: 'lastSyncTime',
        value: new Date().toISOString()
      });

      // Clear sync queue
      this.saveQueue.clear();

      console.log('✅ Data synced to Android successfully');
    } catch (error) {
      console.error('❌ Failed to sync to Android:', error);
    }
  }

  // Force immediate sync
  async forceSyncNow(): Promise<void> {
    await this.syncToAndroid();
  }

  // Get sync status
  async getSyncStatus(): Promise<{lastSync: string | null, queueSize: number, isAndroid: boolean}> {
    let lastSync = null;

    if (this.isAndroid) {
      try {
        if (!this.preferencesInstance) {
          this.preferencesInstance = await getPreferences();
        }
        
        const syncTime = await this.preferencesInstance.get({ key: 'lastSyncTime' });
        lastSync = syncTime.value;
      } catch (error) {
        console.error('Failed to get sync status:', error);
      }
    }

    return {
      lastSync,
      queueSize: this.saveQueue.size,
      isAndroid: this.isAndroid
    };
  }

  // Clear all data
  async clearAllData(): Promise<void> {
    try {
      // Clear localStorage
      localStorage.clear();

      if (this.isAndroid) {
        // Clear Android Preferences
        if (!this.preferencesInstance) {
          this.preferencesInstance = await getPreferences();
        }
        
        await this.preferencesInstance.clear();
      }

      // Clear sync queue
      this.saveQueue.clear();

      console.log('✅ All data cleared');
    } catch (error) {
      console.error('❌ Failed to clear data:', error);
    }
  }

  // Export all data
  async exportData(): Promise<string> {
    try {
      const profile = await this.loadProfile();
      const settings = await this.loadAppSettings();
      const location = localStorage.getItem('lastLocation');
      const emergency = localStorage.getItem('emergencyData');

      const exportData = {
        profile: profile ? JSON.parse(JSON.stringify(profile)) : null,
        settings: settings ? JSON.parse(JSON.stringify(settings)) : null,
        location: location ? JSON.parse(location) : null,
        emergency: emergency ? JSON.parse(emergency) : null,
        exportDate: new Date().toISOString()
      };

      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      console.error('❌ Failed to export data:', error);
      return '{}';
    }
  }

  // Cleanup
  destroy(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }
  }
}

// Create singleton instance
export const autoSaveService = new AutoSaveService();
export default autoSaveService;
