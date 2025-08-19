import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';

export interface NotificationConfig {
  id: number;
  title: string;
  body: string;
  sound?: string;
  actionTypeId?: string;
  extra?: any;
  schedule?: {
    at: Date;
    every?: 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';
  };
}

export interface EmergencyNotification {
  type: 'accident' | 'medical' | 'crime' | 'location_update' | 'service_found';
  priority: 'low' | 'medium' | 'high' | 'critical';
  data: any;
  timestamp: Date;
}

export class PushNotificationService {
  private static instance: PushNotificationService;
  private isInitialized = false;
  private notificationQueue: EmergencyNotification[] = [];
  private registeredListeners: Map<string, (data: any) => void> = new Map();

  constructor() {
    this.initializeNotifications();
  }

  static getInstance(): PushNotificationService {
    if (!PushNotificationService.instance) {
      PushNotificationService.instance = new PushNotificationService();
    }
    return PushNotificationService.instance;
  }

  private async initializeNotifications() {
    try {
      // Request permissions
      const permission = await LocalNotifications.requestPermissions();
      console.log('Notification permission:', permission);

      if (permission.display === 'granted') {
        // Register for push notifications
        await PushNotifications.register();
        
        // Set up listeners
        this.setupNotificationListeners();
        
        this.isInitialized = true;
        console.log('✅ Push notifications initialized');
      } else {
        console.warn('❌ Notification permission denied');
      }
    } catch (error) {
      console.error('Failed to initialize notifications:', error);
    }
  }

  private setupNotificationListeners() {
    // Handle notification registration
    PushNotifications.addListener('registration', (token) => {
      console.log('Push registration success:', token.value);
      this.storeNotificationToken(token.value);
    });

    // Handle notification errors
    PushNotifications.addListener('registrationError', (error) => {
      console.error('Push registration failed:', error);
    });

    // Handle incoming notifications
    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('Push notification received:', notification);
      this.handleIncomingNotification(notification);
    });

    // Handle notification clicks
    PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
      console.log('Push notification action performed:', notification);
      this.handleNotificationAction(notification);
    });
  }

  private storeNotificationToken(token: string) {
    localStorage.setItem('push_notification_token', token);
  }

  private handleIncomingNotification(notification: any) {
    const emergencyData = notification.data;
    
    if (emergencyData.type === 'emergency') {
      this.triggerEmergencyResponse(emergencyData);
    }
  }

  private handleNotificationAction(notification: any) {
    const action = notification.actionId;
    const data = notification.notification.data;

    switch (action) {
      case 'CALL_EMERGENCY':
        this.callEmergencyService(data.phone, data.name);
        break;
      case 'SHOW_LOCATION':
        this.showLocationOnMap(data.latitude, data.longitude);
        break;
      case 'MARK_SAFE':
        this.markUserAsSafe();
        break;
      default:
        console.log('Unknown notification action:', action);
    }
  }

  async sendEmergencyNotification(notification: EmergencyNotification) {
    if (!this.isInitialized) {
      this.notificationQueue.push(notification);
      return;
    }

    try {
      const config: NotificationConfig = {
        id: Date.now(),
        title: this.getNotificationTitle(notification.type),
        body: this.getNotificationBody(notification),
        sound: notification.priority === 'critical' ? 'emergency_alarm.wav' : 'notification.wav',
        actionTypeId: 'EMERGENCY_ACTIONS',
        extra: notification.data
      };

      await LocalNotifications.schedule({
        notifications: [config]
      });

      console.log('✅ Emergency notification sent:', notification.type);
    } catch (error) {
      console.error('Failed to send notification:', error);
    }
  }

  private getNotificationTitle(type: string): string {
    switch (type) {
      case 'accident':
        return '🚨 ACCIDENT DETECTED';
      case 'medical':
        return '🏥 MEDICAL EMERGENCY';
      case 'crime':
        return '🚔 CRIME ALERT';
      case 'location_update':
        return '📍 Location Updated';
      case 'service_found':
        return '🏥 Emergency Services Found';
      default:
        return '🚨 Emergency Alert';
    }
  }

  private getNotificationBody(notification: EmergencyNotification): string {
    const { type, data, priority } = notification;
    
    switch (type) {
      case 'accident':
        return `Accident detected at ${data.location}. Nearest hospital: ${data.nearestHospital}`;
      case 'medical':
        return `Medical emergency. ${data.symptoms}. Calling ambulance...`;
      case 'crime':
        return `Crime alert in your area. Police notified. Stay safe.`;
      case 'location_update':
        return `Your location has been updated. Accuracy: ${data.accuracy}m`;
      case 'service_found':
        return `Found ${data.serviceCount} emergency services nearby`;
      default:
        return 'Emergency situation detected. Please check the app.';
    }
  }

  async sendCriticalAlert(message: string, data?: any) {
    const criticalNotification: EmergencyNotification = {
      type: 'accident',
      priority: 'critical',
      data: data || {},
      timestamp: new Date()
    };

    await this.sendEmergencyNotification(criticalNotification);
    
    // Also trigger system alert for critical emergencies
    if ('vibrate' in navigator) {
      navigator.vibrate([200, 100, 200, 100, 200]);
    }
  }

  async sendLocationUpdate(location: any) {
    const locationNotification: EmergencyNotification = {
      type: 'location_update',
      priority: 'low',
      data: {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy
      },
      timestamp: new Date()
    };

    await this.sendEmergencyNotification(locationNotification);
  }

  async sendServiceFoundNotification(services: any) {
    const serviceNotification: EmergencyNotification = {
      type: 'service_found',
      priority: 'medium',
      data: {
        serviceCount: services.hospitals.length + services.policeStations.length,
        hospitals: services.hospitals.length,
        policeStations: services.policeStations.length
      },
      timestamp: new Date()
    };

    await this.sendEmergencyNotification(serviceNotification);
  }

  private triggerEmergencyResponse(data: any) {
    // Dispatch custom event for UI update
    const event = new CustomEvent('emergencyNotification', { detail: data });
    window.dispatchEvent(event);
  }

  private callEmergencyService(phone: string, name: string) {
    if (phone) {
      window.open(`tel:${phone}`, '_blank');
    }
  }

  private showLocationOnMap(latitude: number, longitude: number) {
    const url = `https://www.google.com/maps?q=${latitude},${longitude}`;
    window.open(url, '_blank');
  }

  private markUserAsSafe() {
    const event = new CustomEvent('markUserSafe');
    window.dispatchEvent(event);
  }

  // Queue management
  async processNotificationQueue() {
    if (this.notificationQueue.length > 0) {
      console.log(`Processing ${this.notificationQueue.length} queued notifications`);
      
      for (const notification of this.notificationQueue) {
        await this.sendEmergencyNotification(notification);
      }
      
      this.notificationQueue = [];
    }
  }

  // Notification management
  async cancelAllNotifications() {
    try {
      await LocalNotifications.cancel({ notifications: [] });
      console.log('✅ All notifications cancelled');
    } catch (error) {
      console.error('Failed to cancel notifications:', error);
    }
  }

  async getScheduledNotifications() {
    try {
      const notifications = await LocalNotifications.getPending();
      return notifications.notifications;
    } catch (error) {
      console.error('Failed to get scheduled notifications:', error);
      return [];
    }
  }

  // Register custom listeners
  onNotificationReceived(callback: (data: any) => void) {
    const listenerId = `listener_${Date.now()}`;
    this.registeredListeners.set(listenerId, callback);
    
    window.addEventListener('emergencyNotification', (event: any) => {
      callback(event.detail);
    });

    return listenerId;
  }

  removeListener(listenerId: string) {
    this.registeredListeners.delete(listenerId);
  }
}

export const pushNotificationService = PushNotificationService.getInstance(); 