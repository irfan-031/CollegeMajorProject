export interface EmergencyEvent {
  id: string;
  type: 'accident' | 'medical' | 'crime' | 'manual_trigger';
  timestamp: Date;
  location: {
    latitude: number;
    longitude: number;
    accuracy: number;
  };
  responseTime: number; // milliseconds
  servicesFound: {
    hospitals: number;
    policeStations: number;
    emergencyServices: number;
  };
  userActions: string[];
  outcome: 'resolved' | 'ongoing' | 'failed';
  duration: number; // seconds
}

export interface PerformanceMetrics {
  locationAccuracy: number;
  apiResponseTime: number;
  serviceDiscoveryTime: number;
  notificationDeliveryTime: number;
  batteryUsage: number;
  memoryUsage: number;
}

export interface UserBehavior {
  sessionDuration: number;
  emergencyTriggers: number;
  manualModeUsage: number;
  automaticModeUsage: number;
  locationPermissionGranted: boolean;
  notificationPermissionGranted: boolean;
  mostUsedFeatures: string[];
}

export interface AnalyticsData {
  emergencyEvents: EmergencyEvent[];
  performanceMetrics: PerformanceMetrics[];
  userBehavior: UserBehavior;
  appUsage: {
    totalSessions: number;
    averageSessionDuration: number;
    totalEmergencyEvents: number;
    successRate: number;
  };
}

export class AnalyticsService {
  private static instance: AnalyticsService;
  private emergencyEvents: EmergencyEvent[] = [];
  private performanceMetrics: PerformanceMetrics[] = [];
  private userBehavior: UserBehavior;
  private sessionStartTime: Date;
  private isTracking = false;

  constructor() {
    this.sessionStartTime = new Date();
    this.userBehavior = {
      sessionDuration: 0,
      emergencyTriggers: 0,
      manualModeUsage: 0,
      automaticModeUsage: 0,
      locationPermissionGranted: false,
      notificationPermissionGranted: false,
      mostUsedFeatures: []
    };
    this.initializeAnalytics();
  }

  static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  private initializeAnalytics() {
    // Load existing data
    this.loadAnalyticsData();
    
    // Start performance monitoring
    this.startPerformanceMonitoring();
    
    // Track user behavior
    this.trackUserBehavior();
    
    console.log('✅ Analytics service initialized');
  }

  private loadAnalyticsData() {
    try {
      const stored = localStorage.getItem('emergency_analytics');
      if (stored) {
        const data: AnalyticsData = JSON.parse(stored);
        this.emergencyEvents = data.emergencyEvents || [];
        this.performanceMetrics = data.performanceMetrics || [];
        this.userBehavior = data.userBehavior || this.userBehavior;
      }
    } catch (error) {
      console.error('Failed to load analytics data:', error);
    }
  }

  private saveAnalyticsData() {
    try {
      const data: AnalyticsData = {
        emergencyEvents: this.emergencyEvents,
        performanceMetrics: this.performanceMetrics,
        userBehavior: this.userBehavior,
        appUsage: this.calculateAppUsage()
      };
      localStorage.setItem('emergency_analytics', JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save analytics data:', error);
    }
  }

  private startPerformanceMonitoring() {
    this.isTracking = true;
    
    // Monitor location accuracy
    setInterval(() => {
      this.trackLocationAccuracy();
    }, 30000); // Every 30 seconds

    // Monitor API performance
    setInterval(() => {
      this.trackAPIPerformance();
    }, 60000); // Every minute

    // Monitor battery and memory
    setInterval(() => {
      this.trackSystemResources();
    }, 120000); // Every 2 minutes
  }

  private trackUserBehavior() {
    // Track feature usage
    const trackFeature = (feature: string) => {
      if (!this.userBehavior.mostUsedFeatures.includes(feature)) {
        this.userBehavior.mostUsedFeatures.push(feature);
      }
      this.saveAnalyticsData();
    };

    // Track permission status
    const trackPermissions = () => {
      this.userBehavior.locationPermissionGranted = 'geolocation' in navigator;
      this.userBehavior.notificationPermissionGranted = 'Notification' in window;
      this.saveAnalyticsData();
    };

    // Set up event listeners
    window.addEventListener('feature_used', (event: any) => {
      trackFeature(event.detail.feature);
    });

    window.addEventListener('permission_changed', () => {
      trackPermissions();
    });
  }

  trackEmergencyEvent(event: Omit<EmergencyEvent, 'id'>) {
    const emergencyEvent: EmergencyEvent = {
      ...event,
      id: `emergency_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };

    this.emergencyEvents.push(emergencyEvent);
    this.userBehavior.emergencyTriggers++;
    this.saveAnalyticsData();

    console.log('📊 Emergency event tracked:', emergencyEvent);
    return emergencyEvent.id;
  }

  trackPerformanceMetric(metric: Partial<PerformanceMetrics>) {
    const performanceMetric: PerformanceMetrics = {
      locationAccuracy: metric.locationAccuracy || 0,
      apiResponseTime: metric.apiResponseTime || 0,
      serviceDiscoveryTime: metric.serviceDiscoveryTime || 0,
      notificationDeliveryTime: metric.notificationDeliveryTime || 0,
      batteryUsage: metric.batteryUsage || 0,
      memoryUsage: metric.memoryUsage || 0
    };

    this.performanceMetrics.push(performanceMetric);
    this.saveAnalyticsData();
  }

  trackFeatureUsage(feature: string) {
    const event = new CustomEvent('feature_used', { detail: { feature } });
    window.dispatchEvent(event);
  }

  trackModeUsage(mode: 'manual' | 'automatic') {
    if (mode === 'manual') {
      this.userBehavior.manualModeUsage++;
    } else {
      this.userBehavior.automaticModeUsage++;
    }
    this.saveAnalyticsData();
  }

  private trackLocationAccuracy() {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.trackPerformanceMetric({
            locationAccuracy: position.coords.accuracy
          });
        },
        () => {
          this.trackPerformanceMetric({
            locationAccuracy: -1 // Error state
          });
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  }

  private trackAPIPerformance() {
    const startTime = performance.now();
    
    // Test API response time
    fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'data=[out:json];node["amenity"="hospital"](around:1000,0,0);out;'
    })
    .then(() => {
      const responseTime = performance.now() - startTime;
      this.trackPerformanceMetric({
        apiResponseTime: responseTime
      });
    })
    .catch(() => {
      this.trackPerformanceMetric({
        apiResponseTime: -1 // Error state
      });
    });
  }

  private trackSystemResources() {
    // Battery level (if available)
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        this.trackPerformanceMetric({
          batteryUsage: battery.level * 100
        });
      });
    }

    // Memory usage (if available)
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      this.trackPerformanceMetric({
        memoryUsage: (memory.usedJSHeapSize / memory.totalJSHeapSize) * 100
      });
    }
  }

  private calculateAppUsage() {
    const totalSessions = parseInt(localStorage.getItem('total_sessions') || '0') + 1;
    localStorage.setItem('total_sessions', totalSessions.toString());

    const totalEmergencyEvents = this.emergencyEvents.length;
    const resolvedEvents = this.emergencyEvents.filter(e => e.outcome === 'resolved').length;
    const successRate = totalEmergencyEvents > 0 ? (resolvedEvents / totalEmergencyEvents) * 100 : 0;

    const sessionDuration = (Date.now() - this.sessionStartTime.getTime()) / 1000;
    const averageSessionDuration = sessionDuration; // Simplified for demo

    return {
      totalSessions,
      averageSessionDuration,
      totalEmergencyEvents,
      successRate
    };
  }

  getAnalyticsReport(): AnalyticsData {
    return {
      emergencyEvents: this.emergencyEvents,
      performanceMetrics: this.performanceMetrics,
      userBehavior: this.userBehavior,
      appUsage: this.calculateAppUsage()
    };
  }

  getEmergencyEventStats() {
    const stats = {
      total: this.emergencyEvents.length,
      byType: {} as Record<string, number>,
      averageResponseTime: 0,
      successRate: 0
    };

    this.emergencyEvents.forEach(event => {
      stats.byType[event.type] = (stats.byType[event.type] || 0) + 1;
    });

    if (this.emergencyEvents.length > 0) {
      const totalResponseTime = this.emergencyEvents.reduce((sum, event) => sum + event.responseTime, 0);
      stats.averageResponseTime = totalResponseTime / this.emergencyEvents.length;
      
      const resolvedEvents = this.emergencyEvents.filter(e => e.outcome === 'resolved').length;
      stats.successRate = (resolvedEvents / this.emergencyEvents.length) * 100;
    }

    return stats;
  }

  getPerformanceReport() {
    if (this.performanceMetrics.length === 0) {
      return {
        averageLocationAccuracy: 0,
        averageAPIResponseTime: 0,
        averageBatteryUsage: 0,
        averageMemoryUsage: 0
      };
    }

    const latestMetrics = this.performanceMetrics.slice(-10); // Last 10 measurements
    
    return {
      averageLocationAccuracy: this.calculateAverage(latestMetrics, 'locationAccuracy'),
      averageAPIResponseTime: this.calculateAverage(latestMetrics, 'apiResponseTime'),
      averageBatteryUsage: this.calculateAverage(latestMetrics, 'batteryUsage'),
      averageMemoryUsage: this.calculateAverage(latestMetrics, 'memoryUsage')
    };
  }

  private calculateAverage(metrics: PerformanceMetrics[], key: keyof PerformanceMetrics): number {
    const validMetrics = metrics.filter(m => m[key] > 0);
    if (validMetrics.length === 0) return 0;
    
    const sum = validMetrics.reduce((total, metric) => total + (metric[key] as number), 0);
    return sum / validMetrics.length;
  }

  exportAnalyticsData(): string {
    const data = this.getAnalyticsReport();
    return JSON.stringify(data, null, 2);
  }

  clearAnalyticsData() {
    this.emergencyEvents = [];
    this.performanceMetrics = [];
    this.userBehavior = {
      sessionDuration: 0,
      emergencyTriggers: 0,
      manualModeUsage: 0,
      automaticModeUsage: 0,
      locationPermissionGranted: false,
      notificationPermissionGranted: false,
      mostUsedFeatures: []
    };
    localStorage.removeItem('emergency_analytics');
    console.log('✅ Analytics data cleared');
  }

  stopTracking() {
    this.isTracking = false;
    this.userBehavior.sessionDuration = (Date.now() - this.sessionStartTime.getTime()) / 1000;
    this.saveAnalyticsData();
  }
}

export const analyticsService = AnalyticsService.getInstance(); 