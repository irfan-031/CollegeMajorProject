export interface BatteryStatus {
  level: number; // 0-1
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
}

export interface PerformanceConfig {
  enableBatteryOptimization: boolean;
  enableSmartLocationTracking: boolean;
  enableBackgroundProcessing: boolean;
  maxLocationAccuracy: number; // meters
  locationUpdateInterval: number; // milliseconds
  batteryThreshold: number; // percentage
}

export interface LocationTrackingConfig {
  enableHighAccuracy: boolean;
  timeout: number;
  maximumAge: number;
  distanceFilter: number;
  adaptiveInterval: boolean;
}

export class PerformanceOptimizer {
  private static instance: PerformanceOptimizer;
  private batteryStatus: BatteryStatus | null = null;
  private locationWatcherId: number | null = null;
  private performanceConfig: PerformanceConfig;
  private isOptimizing = false;
  private batteryListeners: ((status: BatteryStatus) => void)[] = [];

  constructor() {
    this.performanceConfig = {
      enableBatteryOptimization: true,
      enableSmartLocationTracking: true,
      enableBackgroundProcessing: true,
      maxLocationAccuracy: 50, // 50 meters
      locationUpdateInterval: 30000, // 30 seconds
      batteryThreshold: 20 // 20%
    };
    this.initializeOptimizer();
  }

  static getInstance(): PerformanceOptimizer {
    if (!PerformanceOptimizer.instance) {
      PerformanceOptimizer.instance = new PerformanceOptimizer();
    }
    return PerformanceOptimizer.instance;
  }

  private initializeOptimizer() {
    this.startBatteryMonitoring();
    this.startPerformanceMonitoring();
    console.log('✅ Performance optimizer initialized');
  }

  private startBatteryMonitoring() {
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        this.updateBatteryStatus(battery);
        
        // Listen for battery changes
        battery.addEventListener('levelchange', () => {
          this.updateBatteryStatus(battery);
        });
        
        battery.addEventListener('chargingchange', () => {
          this.updateBatteryStatus(battery);
        });
      });
    }
  }

  private updateBatteryStatus(battery: any) {
    this.batteryStatus = {
      level: battery.level,
      charging: battery.charging,
      chargingTime: battery.chargingTime,
      dischargingTime: battery.dischargingTime
    };

    // Notify listeners
    this.batteryListeners.forEach(listener => {
      listener(this.batteryStatus!);
    });

    // Apply battery optimizations
    this.applyBatteryOptimizations();
  }

  private applyBatteryOptimizations() {
    if (!this.batteryStatus || !this.performanceConfig.enableBatteryOptimization) return;

    const { level, charging } = this.batteryStatus;

    if (level <= this.performanceConfig.batteryThreshold / 100 && !charging) {
      // Low battery - reduce location accuracy and frequency
      this.performanceConfig.maxLocationAccuracy = 100; // 100 meters
      this.performanceConfig.locationUpdateInterval = 60000; // 1 minute
      console.log('🔋 Low battery detected - applying optimizations');
    } else if (level > 0.5 && charging) {
      // Good battery and charging - use high accuracy
      this.performanceConfig.maxLocationAccuracy = 20; // 20 meters
      this.performanceConfig.locationUpdateInterval = 15000; // 15 seconds
      console.log('🔋 Good battery - using high accuracy mode');
    }
  }

  private startPerformanceMonitoring() {
    // Monitor memory usage
    setInterval(() => {
      this.monitorMemoryUsage();
    }, 30000);

    // Monitor CPU usage (if available)
    setInterval(() => {
      this.monitorCPUUsage();
    }, 60000);
  }

  private monitorMemoryUsage() {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      const usagePercent = (memory.usedJSHeapSize / memory.totalJSHeapSize) * 100;
      
      if (usagePercent > 80) {
        console.warn('⚠️ High memory usage detected:', usagePercent.toFixed(1) + '%');
        this.optimizeMemoryUsage();
      }
    }
  }

  private monitorCPUUsage() {
    // Simple CPU monitoring using performance.now()
    const start = performance.now();
    setTimeout(() => {
      const end = performance.now();
      const cpuTime = end - start;
      
      if (cpuTime > 100) { // If simple operation takes more than 100ms
        console.warn('⚠️ High CPU usage detected');
        this.optimizeCPUUsage();
      }
    }, 0);
  }

  private optimizeMemoryUsage() {
    // Clear unnecessary caches
    if ('caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => {
          if (name !== 'emergency-cache') {
            caches.delete(name);
          }
        });
      });
    }

    // Clear old analytics data
    const analyticsData = localStorage.getItem('emergency_analytics');
    if (analyticsData) {
      const data = JSON.parse(analyticsData);
      if (data.performanceMetrics && data.performanceMetrics.length > 100) {
        data.performanceMetrics = data.performanceMetrics.slice(-50);
        localStorage.setItem('emergency_analytics', JSON.stringify(data));
      }
    }
  }

  private optimizeCPUUsage() {
    // Reduce location tracking frequency
    this.performanceConfig.locationUpdateInterval = Math.min(
      this.performanceConfig.locationUpdateInterval * 1.5,
      120000 // Max 2 minutes
    );
  }

  getOptimalLocationConfig(): LocationTrackingConfig {
    const baseConfig: LocationTrackingConfig = {
      enableHighAccuracy: this.performanceConfig.maxLocationAccuracy <= 50,
      timeout: 10000,
      maximumAge: 30000,
      distanceFilter: this.performanceConfig.maxLocationAccuracy,
      adaptiveInterval: this.performanceConfig.enableSmartLocationTracking
    };

    // Adjust based on battery status
    if (this.batteryStatus) {
      if (this.batteryStatus.level <= 0.3 && !this.batteryStatus.charging) {
        baseConfig.enableHighAccuracy = false;
        baseConfig.timeout = 15000;
        baseConfig.maximumAge = 60000;
        baseConfig.distanceFilter = 100;
      }
    }

    return baseConfig;
  }

  startSmartLocationTracking(callback: (position: GeolocationPosition) => void) {
    if (this.locationWatcherId) {
      navigator.geolocation.clearWatch(this.locationWatcherId);
    }

    const config = this.getOptimalLocationConfig();
    
    this.locationWatcherId = navigator.geolocation.watchPosition(
      (position) => {
        // Check if accuracy meets requirements
        if (position.coords.accuracy <= this.performanceConfig.maxLocationAccuracy) {
          callback(position);
        } else {
          console.log('📍 Location accuracy too low:', position.coords.accuracy + 'm');
        }
      },
      (error) => {
        console.error('Location tracking error:', error);
      },
      config
    );

    console.log('📍 Smart location tracking started with config:', config);
  }

  stopLocationTracking() {
    if (this.locationWatcherId) {
      navigator.geolocation.clearWatch(this.locationWatcherId);
      this.locationWatcherId = null;
      console.log('📍 Location tracking stopped');
    }
  }

  getBatteryStatus(): BatteryStatus | null {
    return this.batteryStatus;
  }

  addBatteryListener(listener: (status: BatteryStatus) => void) {
    this.batteryListeners.push(listener);
  }

  removeBatteryListener(listener: (status: BatteryStatus) => void) {
    const index = this.batteryListeners.indexOf(listener);
    if (index > -1) {
      this.batteryListeners.splice(index, 1);
    }
  }

  updatePerformanceConfig(config: Partial<PerformanceConfig>) {
    this.performanceConfig = { ...this.performanceConfig, ...config };
    console.log('⚙️ Performance config updated:', this.performanceConfig);
  }

  getPerformanceConfig(): PerformanceConfig {
    return { ...this.performanceConfig };
  }

  async enableBackgroundProcessing() {
    if (!this.performanceConfig.enableBackgroundProcessing) return;

    try {
      // Request background sync (if available)
      if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
        const registration = await navigator.serviceWorker.ready;
        await registration.sync.register('emergency-background-sync');
      }

      // Request wake lock (if available)
      if ('wakeLock' in navigator) {
        try {
          const wakeLock = await (navigator as any).wakeLock.request('screen');
          console.log('🔒 Wake lock acquired');
        } catch (error) {
          console.warn('Wake lock not available:', error);
        }
      }
    } catch (error) {
      console.error('Failed to enable background processing:', error);
    }
  }

  async disableBackgroundProcessing() {
    try {
      // Release wake lock
      if ('wakeLock' in navigator) {
        // Wake lock is automatically released when page becomes hidden
        console.log('🔓 Wake lock will be released');
      }
    } catch (error) {
      console.error('Failed to disable background processing:', error);
    }
  }

  getPerformanceReport() {
    return {
      batteryStatus: this.batteryStatus,
      performanceConfig: this.performanceConfig,
      locationTrackingActive: this.locationWatcherId !== null,
      memoryUsage: this.getMemoryUsage(),
      cpuUsage: this.getCPUUsage()
    };
  }

  private getMemoryUsage() {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      return {
        used: memory.usedJSHeapSize,
        total: memory.totalJSHeapSize,
        limit: memory.jsHeapSizeLimit,
        usagePercent: (memory.usedJSHeapSize / memory.totalJSHeapSize) * 100
      };
    }
    return null;
  }

  private getCPUUsage() {
    // Simple CPU usage estimation
    const start = performance.now();
    return new Promise<number>((resolve) => {
      setTimeout(() => {
        const end = performance.now();
        const cpuTime = end - start;
        resolve(cpuTime);
      }, 0);
    });
  }

  optimizeForEmergency() {
    // Apply emergency optimizations
    this.performanceConfig.maxLocationAccuracy = 10; // 10 meters
    this.performanceConfig.locationUpdateInterval = 5000; // 5 seconds
    this.performanceConfig.enableBatteryOptimization = false; // Prioritize accuracy over battery
    
    console.log('🚨 Emergency mode optimizations applied');
  }

  restoreNormalOptimizations() {
    // Restore normal optimizations
    this.performanceConfig.maxLocationAccuracy = 50;
    this.performanceConfig.locationUpdateInterval = 30000;
    this.performanceConfig.enableBatteryOptimization = true;
    
    console.log('✅ Normal optimizations restored');
  }
}

export const performanceOptimizer = PerformanceOptimizer.getInstance(); 