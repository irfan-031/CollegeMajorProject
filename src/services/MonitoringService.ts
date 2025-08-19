import { Capacitor } from '@capacitor/core';

export interface ErrorReport {
  id: string;
  message: string;
  stack?: string;
  timestamp: Date;
  userAgent: string;
  url: string;
  userId?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'javascript' | 'network' | 'api' | 'native' | 'unknown';
}

export interface PerformanceMetric {
  name: string;
  value: number;
  unit: string;
  timestamp: Date;
  context?: any;
}

export interface UserEvent {
  event: string;
  properties: Record<string, any>;
  timestamp: Date;
  sessionId: string;
  userId?: string;
}

export interface AppHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  metrics: {
    errorRate: number;
    responseTime: number;
    uptime: number;
    memoryUsage: number;
  };
  lastCheck: Date;
}

export class MonitoringService {
  private static instance: MonitoringService;
  private errors: ErrorReport[] = [];
  private metrics: PerformanceMetric[] = [];
  private events: UserEvent[] = [];
  private sessionId: string;
  private userId?: string;
  private isInitialized = false;

  static getInstance(): MonitoringService {
    if (!MonitoringService.instance) {
      MonitoringService.instance = new MonitoringService();
    }
    return MonitoringService.instance;
  }

  /**
   * Initialize monitoring service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log('📊 Initializing monitoring service...');

      this.sessionId = this.generateSessionId();
      this.setupErrorHandling();
      this.setupPerformanceMonitoring();
      this.setupUserTracking();

      this.isInitialized = true;
      console.log('✅ Monitoring service initialized');

    } catch (error) {
      console.error('❌ Error initializing monitoring service:', error);
    }
  }

  /**
   * Setup global error handling
   */
  private setupErrorHandling(): void {
    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.captureError({
        message: event.reason?.message || 'Unhandled Promise Rejection',
        stack: event.reason?.stack,
        severity: 'high',
        category: 'javascript'
      });
    });

    // Handle JavaScript errors
    window.addEventListener('error', (event) => {
      this.captureError({
        message: event.message,
        stack: event.error?.stack,
        severity: 'medium',
        category: 'javascript'
      });
    });

    // Handle resource loading errors
    window.addEventListener('error', (event) => {
      if (event.target !== window) {
        this.captureError({
          message: `Resource loading error: ${event.target}`,
          severity: 'low',
          category: 'network'
        });
      }
    }, true);
  }

  /**
   * Setup performance monitoring
   */
  private setupPerformanceMonitoring(): void {
    if ('PerformanceObserver' in window) {
      // Monitor navigation timing
      const navigationObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === 'navigation') {
            const navEntry = entry as PerformanceNavigationTiming;
            this.recordMetric('pageLoadTime', navEntry.loadEventEnd - navEntry.loadEventStart, 'ms');
            this.recordMetric('domContentLoaded', navEntry.domContentLoadedEventEnd - navEntry.domContentLoadedEventStart, 'ms');
          }
        }
      });

      try {
        navigationObserver.observe({ entryTypes: ['navigation'] });
      } catch (e) {
        console.warn('Navigation timing monitoring not supported');
      }

      // Monitor resource timing
      const resourceObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === 'resource') {
            const resourceEntry = entry as PerformanceResourceTiming;
            this.recordMetric('resourceLoadTime', resourceEntry.duration, 'ms', {
              name: resourceEntry.name,
              type: resourceEntry.initiatorType
            });
          }
        }
      });

      try {
        resourceObserver.observe({ entryTypes: ['resource'] });
      } catch (e) {
        console.warn('Resource timing monitoring not supported');
      }
    }
  }

  /**
   * Setup user tracking
   */
  private setupUserTracking(): void {
    // Track page views
    let lastUrl = location.href;
    const observer = new MutationObserver(() => {
      const url = location.href;
      if (url !== lastUrl) {
        this.trackEvent('page_view', { url, previousUrl: lastUrl });
        lastUrl = url;
      }
    });

    observer.observe(document, { subtree: true, childList: true });

    // Track user interactions
    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (target.tagName === 'BUTTON' || target.tagName === 'A') {
        this.trackEvent('button_click', {
          text: target.textContent,
          tagName: target.tagName,
          className: target.className
        });
      }
    });
  }

  /**
   * Capture an error
   */
  captureError(error: {
    message: string;
    stack?: string;
    severity: ErrorReport['severity'];
    category: ErrorReport['category'];
  }): void {
    const errorReport: ErrorReport = {
      id: this.generateErrorId(),
      message: error.message,
      stack: error.stack,
      timestamp: new Date(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      userId: this.userId,
      severity: error.severity,
      category: error.category
    };

    this.errors.push(errorReport);
    console.error('🚨 Error captured:', errorReport);

    // Send to monitoring service in production
    this.sendErrorReport(errorReport);
  }

  /**
   * Record a performance metric
   */
  recordMetric(
    name: string,
    value: number,
    unit: string,
    context?: any
  ): void {
    const metric: PerformanceMetric = {
      name,
      value,
      unit,
      timestamp: new Date(),
      context
    };

    this.metrics.push(metric);

    // Keep only last 1000 metrics
    if (this.metrics.length > 1000) {
      this.metrics = this.metrics.slice(-1000);
    }
  }

  /**
   * Track a user event
   */
  trackEvent(event: string, properties: Record<string, any> = {}): void {
    const userEvent: UserEvent = {
      event,
      properties,
      timestamp: new Date(),
      sessionId: this.sessionId,
      userId: this.userId
    };

    this.events.push(userEvent);

    // Keep only last 1000 events
    if (this.events.length > 1000) {
      this.events = this.events.slice(-1000);
    }

    console.log('📊 Event tracked:', userEvent);
  }

  /**
   * Get app health status
   */
  getAppHealth(): AppHealth {
    const now = Date.now();
    const lastHour = now - (60 * 60 * 1000);

    // Calculate error rate
    const recentErrors = this.errors.filter(
      error => error.timestamp.getTime() > lastHour
    );
    const errorRate = recentErrors.length / 60; // errors per minute

    // Calculate average response time
    const recentMetrics = this.metrics.filter(
      metric => metric.timestamp.getTime() > lastHour && metric.name === 'apiResponseTime'
    );
    const avgResponseTime = recentMetrics.length > 0
      ? recentMetrics.reduce((sum, metric) => sum + metric.value, 0) / recentMetrics.length
      : 0;

    // Determine health status
    let status: AppHealth['status'] = 'healthy';
    if (errorRate > 0.1 || avgResponseTime > 5000) {
      status = 'degraded';
    }
    if (errorRate > 1 || avgResponseTime > 10000) {
      status = 'unhealthy';
    }

    return {
      status,
      metrics: {
        errorRate,
        responseTime: avgResponseTime,
        uptime: this.getUptime(),
        memoryUsage: this.getMemoryUsage()
      },
      lastCheck: new Date()
    };
  }

  /**
   * Get app uptime
   */
  private getUptime(): number {
    const startTime = localStorage.getItem('app_start_time');
    if (!startTime) {
      localStorage.setItem('app_start_time', Date.now().toString());
      return 0;
    }
    return Date.now() - parseInt(startTime);
  }

  /**
   * Get memory usage
   */
  private getMemoryUsage(): number {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      return (memory.usedJSHeapSize / memory.totalJSHeapSize) * 100;
    }
    return 0;
  }

  /**
   * Send error report to monitoring service
   */
  private async sendErrorReport(errorReport: ErrorReport): Promise<void> {
    try {
      // In production, this would send to a real monitoring service
      console.log('📤 Sending error report:', errorReport);
      
      // Simulate API call
      await fetch('/api/errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(errorReport)
      }).catch(() => {
        // Ignore errors in development
        console.log('Error report not sent (development mode)');
      });
    } catch (error) {
      console.error('Failed to send error report:', error);
    }
  }

  /**
   * Set user ID for tracking
   */
  setUserId(userId: string): void {
    this.userId = userId;
    this.trackEvent('user_identified', { userId });
  }

  /**
   * Get monitoring data
   */
  getMonitoringData(): {
    errors: ErrorReport[];
    metrics: PerformanceMetric[];
    events: UserEvent[];
    health: AppHealth;
  } {
    return {
      errors: this.errors,
      metrics: this.metrics,
      events: this.events,
      health: this.getAppHealth()
    };
  }

  /**
   * Clear monitoring data
   */
  clearData(): void {
    this.errors = [];
    this.metrics = [];
    this.events = [];
    console.log('🗑️ Monitoring data cleared');
  }

  /**
   * Generate session ID
   */
  private generateSessionId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate error ID
   */
  private generateErrorId(): string {
    return `error-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Track emergency events
   */
  trackEmergencyEvent(type: string, data: any): void {
    this.trackEvent('emergency', {
      type,
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Track API calls
   */
  trackAPICall(url: string, method: string, duration: number, success: boolean): void {
    this.recordMetric('apiResponseTime', duration, 'ms', {
      url,
      method,
      success
    });

    this.trackEvent('api_call', {
      url,
      method,
      duration,
      success
    });
  }

  /**
   * Track location events
   */
  trackLocationEvent(action: string, accuracy: number): void {
    this.trackEvent('location', {
      action,
      accuracy,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Track notification events
   */
  trackNotificationEvent(type: string, success: boolean): void {
    this.trackEvent('notification', {
      type,
      success,
      timestamp: new Date().toISOString()
    });
  }
} 