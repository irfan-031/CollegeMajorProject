import { emergencyNotificationService } from './EmergencyNotificationService';

export interface SMSMessage {
  id: string;
  sender: string;
  body: string;
  timestamp: Date;
  isEmergency: boolean;
  emergencyType?: 'accident' | 'medical' | 'crime' | 'other';
  location?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  };
}

export interface EmergencyTrigger {
  keywords: string[];
  senderNumbers: string[];
  autoResponse: boolean;
  emergencyType: 'accident' | 'medical' | 'crime' | 'other';
}

class SMSDetectionService {
  private isListening = false;
  private emergencyTriggers: EmergencyTrigger[] = [
    {
      keywords: ['accident', 'crash', 'collision', 'emergency', 'help', 'sos'],
      senderNumbers: ['*', 'GSM_MODULE', 'EMERGENCY', '911', '112', '+918886055794', '+917993473820'],
      autoResponse: true,
      emergencyType: 'accident'
    },
    {
      keywords: ['medical', 'ambulance', 'hospital', 'emergency', 'help'],
      senderNumbers: ['*', 'MEDICAL', 'AMBULANCE', '911', '112', '+918886055794', '+917993473820'],
      autoResponse: true,
      emergencyType: 'medical'
    },
    {
      keywords: ['crime', 'police', 'emergency', 'help', 'sos'],
      senderNumbers: ['*', 'POLICE', 'SECURITY', '911', '112', '+918886055794', '+917993473820'],
      autoResponse: true,
      emergencyType: 'crime'
    }
  ];

  constructor() {
    this.initializeSMSDetection();
  }

  private async initializeSMSDetection() {
    try {
      // Check if SMS API is available (Android WebView or PWA)
      if ('sms' in navigator || 'webkitSms' in navigator) {
        console.log('SMS API available');
        this.startListening();
      } else {
        console.log('SMS API not available, using fallback methods');
        this.setupFallbackDetection();
      }
    } catch (error) {
      console.error('Failed to initialize SMS detection:', error);
      this.setupFallbackDetection();
    }
  }

  private startListening() {
    if (this.isListening) return;

    try {
      // Listen for incoming SMS messages
      if ('sms' in navigator) {
        (navigator as any).sms.addEventListener('received', this.handleSMSReceived.bind(this));
      } else if ('webkitSms' in navigator) {
        (navigator as any).webkitSms.addEventListener('received', this.handleSMSReceived.bind(this));
      }

      this.isListening = true;
      console.log('SMS detection started');
    } catch (error) {
      console.error('Failed to start SMS listening:', error);
    }
  }

  private handleSMSReceived(event: any) {
    const message: SMSMessage = {
      id: event.id || Date.now().toString(),
      sender: event.sender || 'Unknown',
      body: event.body || '',
      timestamp: new Date(),
      isEmergency: this.isEmergencyMessage(event.body, event.sender)
    };

    console.log('SMS received:', message);

    if (message.isEmergency) {
      this.triggerEmergencyResponse(message);
    }
  }

  private isEmergencyMessage(body: string, sender: string): boolean {
    const lowerBody = body.toLowerCase();
    
    return this.emergencyTriggers.some(trigger => {
      const keywordMatch = trigger.keywords.some(keyword => 
        lowerBody.includes(keyword.toLowerCase())
      );
      
      const senderMatch = trigger.senderNumbers.includes('*') || 
        trigger.senderNumbers.includes(sender);
      
      return keywordMatch && senderMatch;
    });
  }

  private async triggerEmergencyResponse(message: SMSMessage) {
    console.log('Emergency SMS detected, triggering response...');
    
    // 1. Request location permission and get current location
    const location = await this.requestLocationAndStartTracking();
    
    // 2. Determine emergency type
    const emergencyType = this.determineEmergencyType(message.body, message.sender);
    
    // 3. Send emergency alert with location and message
    this.sendEmergencyAlert(message, location, emergencyType);
    
    // 4. Notify nearby services automatically
    await this.notifyNearbyServices(message, location, emergencyType);
    
    // 5. Show emergency UI with message details
    this.showEmergencyUI(message, location, emergencyType);
    
    // 6. Open app automatically (bring to foreground)
    this.bringAppToForeground();
    
    // 7. AUTOMATICALLY SEND EMERGENCY MESSAGE to +917993473820
    if (location && message.sender === '+918886055794') {
      await this.sendAutomaticEmergencyMessage(message, location, emergencyType);
    }
  }

  private determineEmergencyType(messageBody: string, sender: string): 'accident' | 'medical' | 'crime' | 'other' {
    const lowerBody = messageBody.toLowerCase();
    
    if (lowerBody.includes('accident') || lowerBody.includes('crash') || lowerBody.includes('collision')) {
      return 'accident';
    } else if (lowerBody.includes('medical') || lowerBody.includes('ambulance') || lowerBody.includes('hospital')) {
      return 'medical';
    } else if (lowerBody.includes('crime') || lowerBody.includes('police')) {
      return 'crime';
    } else {
      return 'other';
    }
  }

  private async requestLocationAndStartTracking() {
    try {
      // Request location permission
      const permission = await navigator.permissions.query({ name: 'geolocation' });
      
      if (permission.state === 'granted' || permission.state === 'prompt') {
        // Get current location
        const position = await this.getCurrentPosition();
        
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp
        };
        
        // Store location for emergency services
        localStorage.setItem('emergencyLocation', JSON.stringify(location));
        
        console.log('Location obtained for emergency:', location);
        return location;
      }
    } catch (error) {
      console.error('Failed to get location for emergency:', error);
    }
    return null;
  }

  private getCurrentPosition(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      });
    });
  }

  private sendEmergencyAlert(message: SMSMessage, location: any, emergencyType: string) {
    // Create and dispatch custom event for emergency
    const emergencyEvent = new CustomEvent('emergencySMSDetected', {
      detail: {
        message: message.body,
        sender: message.sender,
        location: location,
        emergencyType: emergencyType,
        timestamp: new Date().toISOString(),
        autoTriggered: true
      }
    });
    
    window.dispatchEvent(emergencyEvent);
    
    // Show browser notification
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('🚨 EMERGENCY SMS ALERT', {
        body: `Emergency SMS from ${message.sender}: ${message.body}`,
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        tag: 'emergency-alert',
        requireInteraction: true,
        actions: [
          { action: 'view', title: 'View Details' },
          { action: 'dismiss', title: 'Dismiss' }
        ]
      });
    }
  }

  private async notifyNearbyServices(message: SMSMessage, location: any, emergencyType: string) {
    try {
      if (location && location.latitude && location.longitude) {
        // Send to emergency services API
        const emergencyData = {
          type: 'sms_emergency',
          emergencyType: emergencyType,
          message: message.body,
          sender: message.sender,
          location: {
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy
          },
          timestamp: new Date().toISOString(),
          autoTriggered: true,
          targetNumber: '+918886055794' // Your specific emergency number
        };
        
        console.log('Sending emergency data to services:', emergencyData);
        
        // Send to multiple emergency services
        await this.sendToEmergencyAPI(emergencyData);
        await this.sendToHospitals(emergencyData);
        await this.sendToPoliceStations(emergencyData);
        
        // Store emergency data for UI display
        localStorage.setItem('lastEmergencyData', JSON.stringify(emergencyData));
      }
    } catch (error) {
      console.error('Failed to notify nearby services:', error);
    }
  }

  private async sendToHospitals(emergencyData: any) {
    try {
      // Send to nearby hospitals
      const hospitalData = {
        ...emergencyData,
        serviceType: 'hospital',
        priority: 'high',
        message: `EMERGENCY: ${emergencyData.message}. Location: ${emergencyData.location.latitude}, ${emergencyData.location.longitude}`
      };
      
      console.log('Sending to hospitals:', hospitalData);
      
      // In a real implementation, you would send this to hospital APIs
      // For now, we'll simulate the API call
      const response = await fetch('https://your-hospital-api.com/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(hospitalData)
      });
      
      if (response.ok) {
        console.log('Emergency alert sent to hospitals successfully');
      }
    } catch (error) {
      console.error('Failed to send to hospitals:', error);
    }
  }

  private async sendToPoliceStations(emergencyData: any) {
    try {
      // Send to nearby police stations
      const policeData = {
        ...emergencyData,
        serviceType: 'police',
        priority: 'high',
        message: `EMERGENCY: ${emergencyData.message}. Location: ${emergencyData.location.latitude}, ${emergencyData.location.longitude}`
      };
      
      console.log('Sending to police stations:', policeData);
      
      // In a real implementation, you would send this to police APIs
      // For now, we'll simulate the API call
      const response = await fetch('https://your-police-api.com/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(policeData)
      });
      
      if (response.ok) {
        console.log('Emergency alert sent to police stations successfully');
      }
    } catch (error) {
      console.error('Failed to send to police stations:', error);
    }
  }

  private async sendToEmergencyAPI(data: any) {
    // This would be your actual emergency services API endpoint
    const apiUrl = 'https://your-emergency-api.com/alert';
    
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });
      
      if (response.ok) {
        console.log('Emergency alert sent successfully');
      } else {
        console.error('Failed to send emergency alert');
      }
    } catch (error) {
      console.error('Error sending emergency alert:', error);
    }
  }

  private showEmergencyUI(message: SMSMessage, location: any, emergencyType: string) {
    // Trigger the emergency alert UI in the main app
    const emergencyEvent = new CustomEvent('showEmergencyAlert', {
      detail: {
        status: emergencyType === 'accident' ? 'accident' : 'help',
        message: message.body,
        sender: message.sender,
        timestamp: message.timestamp,
        location: location,
        emergencyType: emergencyType,
        autoTriggered: true
      }
    });
    
    window.dispatchEvent(emergencyEvent);
  }

  private bringAppToForeground() {
    // Bring app to foreground and focus
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(registration => {
        registration.active?.postMessage({
          type: 'BRING_TO_FOREGROUND',
          data: { timestamp: new Date().toISOString() }
        });
      });
    }
    
    // Focus the app window
    window.focus();
    
    // Show app if it's in background
    if (document.hidden) {
      document.dispatchEvent(new Event('visibilitychange'));
    }
  }

  private setupFallbackDetection() {
    // Fallback for when SMS API is not available
    console.log('Setting up fallback SMS detection');
    
    // For demo purposes, we'll simulate SMS detection
    // In a real app, you might use:
    // - WebSocket connection to your server
    // - Server-sent events
    // - Periodic API polling
    // - Native app bridge
    
    this.simulateSMSDetection();
  }

  private simulateSMSDetection() {
    // Simulate SMS detection after 5 seconds
    setTimeout(() => {
      console.log('🧪 Simulating SMS detection from +918886055794...');
      
      const simulatedSMS = {
        id: 'sim-' + Date.now(),
        sender: '+918886055794',
        body: 'accident alert - car crash on highway near exit 15, need immediate assistance',
        timestamp: new Date(),
        isEmergency: true,
        emergencyType: 'accident',
        location: {
          latitude: 16.4537,
          longitude: 80.5286,
          accuracy: 5.2
        }
      };
      
      console.log('📱 Simulated SMS:', simulatedSMS);
      this.handleSMSReceived(simulatedSMS);
    }, 5000); // Simulate after 5 seconds
  }

  private async sendAutomaticEmergencyMessage(message: SMSMessage, location: any, emergencyType: string) {
    try {
      console.log('🔄 AUTOMATICALLY SENDING EMERGENCY MESSAGE to +917993473820...');
      
      // Create comprehensive emergency data
      const emergencyData = {
        type: emergencyType as 'accident' | 'medical' | 'crime' | 'other',
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy
        },
        message: `🚨 AUTOMATIC EMERGENCY ALERT 🚨
        
📱 Source: ${message.sender}
📝 Message: ${message.body}
📍 Location: ${location.latitude}, ${location.longitude}
🎯 Accuracy: ±${location.accuracy}m
⏰ Time: ${new Date().toLocaleString()}
🚨 Type: ${emergencyType.toUpperCase()}

This is an automatic emergency alert triggered by SMS detection.`,
        timestamp: new Date().toISOString(),
        source: 'sms' as const,
        severity: 'high' as const,
        targetNumber: '+917993473820',
        autoTriggered: true
      };
      
      // Send emergency alert to +917993473820 with location
      const success = await emergencyNotificationService.sendEmergencyAlert(emergencyData);
      
      if (success) {
        console.log('✅ AUTOMATIC EMERGENCY MESSAGE SENT to +917993473820 successfully!');
        console.log('📍 Location included:', location);
        
        // Show success notification
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('✅ Emergency Message Sent', {
            body: `Automatic emergency message sent to +917993473820 with location data`,
            icon: '/icons/icon-192.png',
            tag: 'emergency-sent'
          });
        }
        
        // Store the sent message for reference
        localStorage.setItem('lastAutoEmergencyMessage', JSON.stringify(emergencyData));
        
      } else {
        console.error('❌ Failed to send automatic emergency message');
      }
      
    } catch (error) {
      console.error('❌ Error sending automatic emergency message:', error);
    }
  }

  public addEmergencyTrigger(trigger: EmergencyTrigger) {
    this.emergencyTriggers.push(trigger);
  }

  public removeEmergencyTrigger(index: number) {
    this.emergencyTriggers.splice(index, 1);
  }

  public getEmergencyTriggers(): EmergencyTrigger[] {
    return [...this.emergencyTriggers];
  }

  public stopListening() {
    this.isListening = false;
    console.log('SMS detection stopped');
  }
}

// Create singleton instance
export const smsDetectionService = new SMSDetectionService();
export default smsDetectionService; 