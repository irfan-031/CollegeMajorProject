import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { Device } from '@capacitor/device';
import { LocalNotifications } from '@capacitor/local-notifications';
import { App } from '@capacitor/app';
import { emergencyNotificationService } from './EmergencyNotificationService';

export interface DeviceInfo {
  name: string;
  model: string;
  platform: string;
  operatingSystem: string;
  osVersion: string;
  manufacturer: string;
  isVirtual: boolean;
  webViewVersion: string;
}

export interface SensorData {
  accelerometer?: {
    x: number;
    y: number;
    z: number;
  };
  gyroscope?: {
    x: number;
    y: number;
    z: number;
  };
  magnetometer?: {
    x: number;
    y: number;
    z: number;
  };
  timestamp: Date;
}

export interface BackgroundLocationConfig {
  enableHighAccuracy: boolean;
  timeout: number;
  maximumAge: number;
  distanceFilter: number;
}

export interface NativeEmergencyData {
  type: 'accident' | 'medical' | 'crime' | 'other';
  location: {
    latitude: number;
    longitude: number;
    accuracy: number;
    address?: string;
  };
  message: string;
  sender: string;
  timestamp: string;
  targetNumber: string;
  autoTriggered: boolean;
}

export class NativeFeaturesService {
  private static instance: NativeFeaturesService;
  private locationWatcherId: string | null = null;
  private sensorListeners: Map<string, (data: SensorData) => void> = new Map();
  private isBackgroundLocationActive = false;
  private isNativeApp = false;
  private smsListener: any = null;
  private locationTracker: any = null;

  constructor() {
    this.checkNativeCapabilities();
  }

  private checkNativeCapabilities() {
    // Check if running in native Android app
    if (window.AndroidBridge || (window as any).capacitor) {
      this.isNativeApp = true;
      console.log('✅ Running in native Android app');
      this.initializeNativeFeatures();
    } else {
      console.log('🌐 Running in web browser');
    }
  }

  private initializeNativeFeatures() {
    if (!this.isNativeApp) return;

    try {
      // Initialize SMS listener
      this.setupSMSListener();
      
      // Initialize location tracking
      this.setupLocationTracking();
      
      // Request permissions
      this.requestPermissions();
      
      console.log('✅ Native features initialized');
    } catch (error) {
      console.error('❌ Failed to initialize native features:', error);
    }
  }

  private async requestPermissions() {
    try {
      // Request SMS permissions
      if (window.AndroidBridge) {
        await window.AndroidBridge.requestSMSPermission();
        await window.AndroidBridge.requestLocationPermission();
        console.log('✅ Permissions requested');
      }
    } catch (error) {
      console.error('❌ Permission request failed:', error);
    }
  }

  private setupSMSListener() {
    if (!this.isNativeApp) return;

    try {
      // Listen for incoming SMS messages
      if (window.AndroidBridge) {
        window.AndroidBridge.onSMSReceived = (smsData: any) => {
          console.log('📱 Native SMS received:', smsData);
          this.handleNativeSMS(smsData);
        };
      }
    } catch (error) {
      console.error('❌ Failed to setup SMS listener:', error);
    }
  }

  private setupLocationTracking() {
    if (!this.isNativeApp) return;

    try {
      // Start background location tracking
      if (window.AndroidBridge) {
        window.AndroidBridge.startLocationTracking();
        console.log('📍 Native location tracking started');
      }
    } catch (error) {
      console.error('❌ Failed to setup location tracking:', error);
    }
  }

  private async handleNativeSMS(smsData: any) {
    try {
      const { sender, message, timestamp } = smsData;
      
      // Check if it's from the specific number with accident message
      if (sender === '+918886055794' && message.toLowerCase().includes('accident')) {
        console.log('🚨 ACCIDENT SMS DETECTED from +918886055794');
        
        // Get current location
        const location = await this.getCurrentLocation();
        
        // Create emergency data
        const emergencyData: NativeEmergencyData = {
          type: 'accident',
          location: location,
          message: message,
          sender: sender,
          timestamp: new Date().toISOString(),
          targetNumber: '+917993473820',
          autoTriggered: true
        };
        
        // Send automatic emergency message
        await this.sendNativeEmergencyMessage(emergencyData);
        
        // Trigger emergency UI
        this.triggerEmergencyUI(emergencyData);
        
        // Bring app to foreground
        this.bringAppToForeground();
      }
    } catch (error) {
      console.error('❌ Error handling native SMS:', error);
    }
  }

  private async getCurrentLocation(): Promise<{latitude: number, longitude: number, accuracy: number}> {
    try {
      if (window.AndroidBridge) {
        const location = await window.AndroidBridge.getCurrentLocation();
        console.log('📍 Native location obtained:', location);
        return location;
      } else {
        // Fallback to browser geolocation
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
          });
        });
        
        return {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        };
      }
    } catch (error) {
      console.error('❌ Failed to get location:', error);
      return { latitude: 0, longitude: 0, accuracy: 0 };
    }
  }

  private async sendNativeEmergencyMessage(emergencyData: NativeEmergencyData) {
    try {
      console.log('🔄 SENDING NATIVE EMERGENCY MESSAGE to +917993473820...');
      
      if (window.AndroidBridge) {
        // Use native Android SMS sending
        const success = await window.AndroidBridge.sendSMS(
          emergencyData.targetNumber,
          this.formatEmergencyMessage(emergencyData)
        );
        
        if (success) {
          console.log('✅ NATIVE EMERGENCY MESSAGE SENT successfully!');
          this.showSuccessNotification();
        } else {
          console.error('❌ Failed to send native emergency message');
        }
      } else {
        // Fallback to web-based SMS sending
        await this.sendWebBasedEmergencyMessage(emergencyData);
      }
    } catch (error) {
      console.error('❌ Error sending native emergency message:', error);
    }
  }

  private formatEmergencyMessage(emergencyData: NativeEmergencyData): string {
    return `🚨 AUTOMATIC EMERGENCY ALERT 🚨

📱 Source: ${emergencyData.sender}
📝 Message: ${emergencyData.message}
📍 Location: ${emergencyData.location.latitude}, ${emergencyData.location.longitude}
🎯 Accuracy: ±${emergencyData.location.accuracy}m
⏰ Time: ${new Date().toLocaleString()}
🚨 Type: ${emergencyData.type.toUpperCase()}

This is an automatic emergency alert triggered by SMS detection.`;
  }

  private async sendWebBasedEmergencyMessage(emergencyData: NativeEmergencyData) {
    try {
      const success = await emergencyNotificationService.sendEmergencyAlert(emergencyData);
      
      if (success) {
        console.log('✅ Web-based emergency message sent');
        this.showSuccessNotification();
      }
    } catch (error) {
      console.error('❌ Error sending web-based emergency message:', error);
    }
  }

  private triggerEmergencyUI(emergencyData: NativeEmergencyData) {
    // Dispatch custom event to trigger emergency UI
    const emergencyEvent = new CustomEvent('nativeEmergencyDetected', {
      detail: {
        status: 'accident',
        message: emergencyData.message,
        sender: emergencyData.sender,
        timestamp: emergencyData.timestamp,
        location: emergencyData.location,
        emergencyType: emergencyData.type,
        autoTriggered: true
      }
    });
    
    window.dispatchEvent(emergencyEvent);
  }

  private bringAppToForeground() {
    try {
      if (window.AndroidBridge) {
        window.AndroidBridge.bringToForeground();
        console.log('📱 App brought to foreground');
      }
    } catch (error) {
      console.error('❌ Failed to bring app to foreground:', error);
    }
  }

  private showSuccessNotification() {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('✅ Emergency Message Sent', {
        body: `Automatic emergency message sent to +917993473820 with location data`,
        icon: '/icons/icon-192.png',
        tag: 'emergency-sent'
      });
    }
  }

  static getInstance(): NativeFeaturesService {
    if (!NativeFeaturesService.instance) {
      NativeFeaturesService.instance = new NativeFeaturesService();
    }
    return NativeFeaturesService.instance;
  }

  /**
   * Get device information
   */
  async getDeviceInfo(): Promise<DeviceInfo> {
    try {
      const info = await Device.getInfo();
      return {
        name: info.name,
        model: info.model,
        platform: info.platform,
        operatingSystem: info.operatingSystem,
        osVersion: info.osVersion,
        manufacturer: info.manufacturer,
        isVirtual: info.isVirtual,
        webViewVersion: info.webViewVersion
      };
    } catch (error) {
      console.error('Error getting device info:', error);
      return {
        name: 'Unknown',
        model: 'Unknown',
        platform: 'web',
        operatingSystem: 'Unknown',
        osVersion: 'Unknown',
        manufacturer: 'Unknown',
        isVirtual: false,
        webViewVersion: 'Unknown'
      };
    }
  }

  /**
   * Start background location tracking
   */
  async startBackgroundLocation(
    config: BackgroundLocationConfig = {
      enableHighAccuracy: true,
      timeout: 30000,
      maximumAge: 0,
      distanceFilter: 10
    }
  ): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      console.warn('Background location only available on native platforms');
      return;
    }

    try {
      console.log('🔄 Starting background location tracking...');

      // Request permissions
      const permissions = await Geolocation.requestPermissions();
      if (permissions.location !== 'granted') {
        throw new Error('Location permission denied');
      }

      // Start watching position
      this.locationWatcherId = await Geolocation.watchPosition(
        {
          enableHighAccuracy: config.enableHighAccuracy,
          timeout: config.timeout,
          maximumAge: config.maximumAge
        },
        (position) => {
          console.log('📍 Background location update:', position);
          this.handleLocationUpdate(position);
        }
      );

      this.isBackgroundLocationActive = true;
      console.log('✅ Background location tracking started');

    } catch (error) {
      console.error('❌ Error starting background location:', error);
      throw error;
    }
  }

  /**
   * Stop background location tracking
   */
  async stopBackgroundLocation(): Promise<void> {
    if (this.locationWatcherId) {
      try {
        await Geolocation.clearWatch({ id: this.locationWatcherId });
        this.locationWatcherId = null;
        this.isBackgroundLocationActive = false;
        console.log('✅ Background location tracking stopped');
      } catch (error) {
        console.error('❌ Error stopping background location:', error);
      }
    }
  }

  /**
   * Handle location updates
   */
  private handleLocationUpdate(position: any): void {
    const locationData = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      timestamp: new Date(position.timestamp)
    };

    // Dispatch custom event for location updates
    window.dispatchEvent(new CustomEvent('background-location-update', {
      detail: locationData
    }));

    // Check for significant location changes
    this.checkSignificantLocationChange(locationData);
  }

  /**
   * Check for significant location changes
   */
  private checkSignificantLocationChange(locationData: any): void {
    // In a real app, you would compare with previous location
    // and trigger actions based on significant changes
    console.log('📍 Location change detected:', locationData);
  }

  /**
   * Get current battery level
   */
  async getBatteryLevel(): Promise<number> {
    if (!Capacitor.isNativePlatform()) {
      return 100; // Mock for web
    }

    try {
      // This would use a battery plugin in a real app
      return 85; // Mock value
    } catch (error) {
      console.error('Error getting battery level:', error);
      return 0;
    }
  }

  /**
   * Check if device is charging
   */
  async isCharging(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      return false; // Mock for web
    }

    try {
      // This would use a battery plugin in a real app
      return false; // Mock value
    } catch (error) {
      console.error('Error checking charging status:', error);
      return false;
    }
  }

  /**
   * Get device orientation
   */
  async getDeviceOrientation(): Promise<string> {
    if (!Capacitor.isNativePlatform()) {
      return 'portrait'; // Mock for web
    }

    try {
      // This would use a device orientation plugin
      return 'portrait'; // Mock value
    } catch (error) {
      console.error('Error getting device orientation:', error);
      return 'unknown';
    }
  }

  /**
   * Start sensor monitoring
   */
  async startSensorMonitoring(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      console.warn('Sensor monitoring only available on native platforms');
      return;
    }

    try {
      console.log('🔄 Starting sensor monitoring...');

      // In a real app, you would use sensor plugins
      // For now, we'll simulate sensor data
      setInterval(() => {
        const sensorData: SensorData = {
          accelerometer: {
            x: Math.random() * 2 - 1,
            y: Math.random() * 2 - 1,
            z: Math.random() * 2 - 1
          },
          gyroscope: {
            x: Math.random() * 360,
            y: Math.random() * 360,
            z: Math.random() * 360
          },
          magnetometer: {
            x: Math.random() * 100,
            y: Math.random() * 100,
            z: Math.random() * 100
          },
          timestamp: new Date()
        };

        this.handleSensorData(sensorData);
      }, 1000);

      console.log('✅ Sensor monitoring started');

    } catch (error) {
      console.error('❌ Error starting sensor monitoring:', error);
    }
  }

  /**
   * Handle sensor data
   */
  private handleSensorData(data: SensorData): void {
    // Check for emergency indicators (sudden movements, falls, etc.)
    this.detectEmergencyIndicators(data);

    // Notify listeners
    this.sensorListeners.forEach(listener => {
      listener(data);
    });
  }

  /**
   * Detect emergency indicators from sensor data
   */
  private detectEmergencyIndicators(data: SensorData): void {
    if (!data.accelerometer) return;

    const { x, y, z } = data.accelerometer;
    const magnitude = Math.sqrt(x * x + y * y + z * z);

    // Detect sudden impact or fall
    if (magnitude > 15) {
      console.warn('⚠️ Sudden impact detected:', magnitude);
      this.triggerEmergencyDetection('impact', { magnitude });
    }

    // Detect unusual movement patterns
    if (Math.abs(x) > 0.8 || Math.abs(y) > 0.8 || Math.abs(z) > 0.8) {
      console.warn('⚠️ Unusual movement detected');
      this.triggerEmergencyDetection('movement', { x, y, z });
    }
  }

  /**
   * Trigger emergency detection
   */
  private triggerEmergencyDetection(type: string, data: any): void {
    window.dispatchEvent(new CustomEvent('emergency-detection', {
      detail: { type, data, timestamp: new Date() }
    }));
  }

  /**
   * Add sensor data listener
   */
  addSensorListener(id: string, listener: (data: SensorData) => void): void {
    this.sensorListeners.set(id, listener);
  }

  /**
   * Remove sensor data listener
   */
  removeSensorListener(id: string): void {
    this.sensorListeners.delete(id);
  }

  /**
   * Show local notification
   */
  async showNotification(
    title: string,
    body: string,
    data?: any
  ): Promise<void> {
    try {
      await LocalNotifications.schedule({
        notifications: [{
          id: Date.now(),
          title,
          body,
          sound: 'default',
          schedule: { at: new Date() },
          extra: data
        }]
      });
    } catch (error) {
      console.error('Error showing notification:', error);
    }
  }

  /**
   * Get app state
   */
  async getAppState(): Promise<'active' | 'inactive' | 'background'> {
    if (!Capacitor.isNativePlatform()) {
      return 'active';
    }

    try {
      const state = await App.getState();
      return state.isActive ? 'active' : 'background';
    } catch (error) {
      console.error('Error getting app state:', error);
      return 'active';
    }
  }

  /**
   * Check if app is in background
   */
  async isInBackground(): Promise<boolean> {
    const state = await this.getAppState();
    return state === 'background';
  }

  /**
   * Get available native features
   */
  getAvailableFeatures(): string[] {
    const features: string[] = [];

    if (Capacitor.isNativePlatform()) {
      features.push('background-location');
      features.push('sensors');
      features.push('notifications');
      features.push('device-info');
    }

    if ('geolocation' in navigator) {
      features.push('geolocation');
    }

    if ('serviceWorker' in navigator) {
      features.push('service-worker');
    }

    if ('indexedDB' in window) {
      features.push('offline-storage');
    }

    return features;
  }

  /**
   * Check if feature is available
   */
  isFeatureAvailable(feature: string): boolean {
    return this.getAvailableFeatures().includes(feature);
  }

  public isNative(): boolean {
    return this.isNativeApp;
  }

  public getCapabilities() {
    return {
      isNative: this.isNativeApp,
      smsReading: this.isNativeApp,
      locationTracking: this.isNativeApp,
      backgroundProcessing: this.isNativeApp,
      autoMessageSending: this.isNativeApp
    };
  }
}

// Create singleton instance
export const nativeFeaturesService = new NativeFeaturesService();
export default nativeFeaturesService; 