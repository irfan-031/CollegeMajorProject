import { useEffect, useRef, useCallback } from 'react';

// Performance monitoring
export class PerformanceMonitor {
  private static metrics: Map<string, number[]> = new Map();
  private static observers: PerformanceObserver[] = [];

  /**
   * Start performance monitoring
   */
  static start(): void {
    if (typeof window === 'undefined') return;

    // Monitor long tasks
    if ('PerformanceObserver' in window) {
      const longTaskObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          console.warn('⚠️ Long task detected:', entry.duration, 'ms');
          this.recordMetric('longTasks', entry.duration);
        }
      });

      try {
        longTaskObserver.observe({ entryTypes: ['longtask'] });
        this.observers.push(longTaskObserver);
      } catch (e) {
        console.warn('Long task monitoring not supported');
      }

      // Monitor layout shifts
      const layoutShiftObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const layoutShift = entry as any;
          if (layoutShift.value > 0.1) {
            console.warn('⚠️ Layout shift detected:', layoutShift.value);
            this.recordMetric('layoutShifts', layoutShift.value);
          }
        }
      });

      try {
        layoutShiftObserver.observe({ entryTypes: ['layout-shift'] });
        this.observers.push(layoutShiftObserver);
      } catch (e) {
        console.warn('Layout shift monitoring not supported');
      }
    }
  }

  /**
   * Record a performance metric
   */
  static recordMetric(name: string, value: number): void {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    this.metrics.get(name)!.push(value);
  }

  /**
   * Get performance metrics
   */
  static getMetrics(): Record<string, { avg: number; min: number; max: number; count: number }> {
    const result: Record<string, { avg: number; min: number; max: number; count: number }> = {};

    for (const [name, values] of this.metrics.entries()) {
      if (values.length === 0) continue;

      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      const min = Math.min(...values);
      const max = Math.max(...values);

      result[name] = { avg, min, max, count: values.length };
    }

    return result;
  }

  /**
   * Stop performance monitoring
   */
  static stop(): void {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
  }

  /**
   * Measure function execution time
   */
  static async measureAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
    const start = performance.now();
    try {
      const result = await fn();
      const duration = performance.now() - start;
      this.recordMetric(name, duration);
      return result;
    } catch (error) {
      const duration = performance.now() - start;
      this.recordMetric(`${name}_error`, duration);
      throw error;
    }
  }

  /**
   * Measure synchronous function execution time
   */
  static measureSync<T>(name: string, fn: () => T): T {
    const start = performance.now();
    try {
      const result = fn();
      const duration = performance.now() - start;
      this.recordMetric(name, duration);
      return result;
    } catch (error) {
      const duration = performance.now() - start;
      this.recordMetric(`${name}_error`, duration);
      throw error;
    }
  }
}

// React performance hooks
export const usePerformance = () => {
  const renderCount = useRef(0);
  const lastRenderTime = useRef(performance.now());

  useEffect(() => {
    renderCount.current++;
    const now = performance.now();
    const timeSinceLastRender = now - lastRenderTime.current;
    lastRenderTime.current = now;

    PerformanceMonitor.recordMetric('renderTime', timeSinceLastRender);
    PerformanceMonitor.recordMetric('renderCount', renderCount.current);
  });

  return {
    renderCount: renderCount.current,
    measureAsync: PerformanceMonitor.measureAsync,
    measureSync: PerformanceMonitor.measureSync
  };
};

// Lazy loading utilities
export const lazyLoad = <T extends React.ComponentType<any>>(
  importFunc: () => Promise<{ default: T }>,
  fallback?: React.ComponentType
) => {
  const LazyComponent = React.lazy(importFunc);
  
  return (props: React.ComponentProps<T>) => (
    <React.Suspense fallback={fallback ? <fallback /> : <div>Loading...</div>}>
      <LazyComponent {...props} />
    </React.Suspense>
  );
};

// Image optimization
export const optimizeImage = (src: string, width: number, height: number): string => {
  // Add image optimization parameters
  const url = new URL(src, window.location.origin);
  url.searchParams.set('w', width.toString());
  url.searchParams.set('h', height.toString());
  url.searchParams.set('q', '85'); // Quality
  url.searchParams.set('fm', 'webp'); // Format
  return url.toString();
};

// Memory management
export class MemoryManager {
  private static cleanupTasks: (() => void)[] = [];

  /**
   * Register cleanup task
   */
  static registerCleanup(cleanup: () => void): void {
    this.cleanupTasks.push(cleanup);
  }

  /**
   * Run all cleanup tasks
   */
  static cleanup(): void {
    this.cleanupTasks.forEach(cleanup => {
      try {
        cleanup();
      } catch (error) {
        console.error('Cleanup error:', error);
      }
    });
    this.cleanupTasks = [];
  }

  /**
   * Check memory usage
   */
  static getMemoryUsage(): { used: number; total: number; percentage: number } | null {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      return {
        used: memory.usedJSHeapSize,
        total: memory.totalJSHeapSize,
        percentage: (memory.usedJSHeapSize / memory.totalJSHeapSize) * 100
      };
    }
    return null;
  }
}

// Bundle size optimization
export const bundleAnalyzer = {
  /**
   * Track component bundle size
   */
  trackComponent: (componentName: string, size: number): void => {
    PerformanceMonitor.recordMetric(`bundle_${componentName}`, size);
  },

  /**
   * Get bundle statistics
   */
  getBundleStats: (): Record<string, number> => {
    const metrics = PerformanceMonitor.getMetrics();
    const bundleMetrics: Record<string, number> = {};

    for (const [name, data] of Object.entries(metrics)) {
      if (name.startsWith('bundle_')) {
        bundleMetrics[name.replace('bundle_', '')] = data.avg;
      }
    }

    return bundleMetrics;
  }
};

// Cache management
export class CacheManager {
  private static cache = new Map<string, { data: any; timestamp: number; ttl: number }>();

  /**
   * Set cache item
   */
  static set(key: string, data: any, ttl: number = 5 * 60 * 1000): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }

  /**
   * Get cache item
   */
  static get<T>(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;

    const now = Date.now();
    if (now - item.timestamp > item.ttl) {
      this.cache.delete(key);
      return null;
    }

    return item.data as T;
  }

  /**
   * Clear expired cache items
   */
  static cleanup(): void {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now - item.timestamp > item.ttl) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clear all cache
   */
  static clear(): void {
    this.cache.clear();
  }
}

// Initialize performance monitoring
if (typeof window !== 'undefined') {
  PerformanceMonitor.start();
  
  // Cleanup on page unload
  window.addEventListener('beforeunload', () => {
    PerformanceMonitor.stop();
    MemoryManager.cleanup();
  });

  // Periodic cache cleanup
  setInterval(() => {
    CacheManager.cleanup();
  }, 60000); // Every minute
} 