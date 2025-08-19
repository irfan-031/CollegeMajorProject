import { Capacitor } from '@capacitor/core';

export interface OfflineEmergencyContact {
  name: string;
  phone: string;
  type: 'personal' | 'emergency' | 'hospital' | 'police';
  priority: number;
}

export interface OfflineEmergencyService {
  name: string;
  type: 'hospital' | 'police' | 'ambulance';
  phone: string;
  distance: number;
  region: string;
}

class OfflineEmergencyService {
  // Pre-configured emergency contacts for offline use
  private offlineContacts: OfflineEmergencyContact[] = [
    // Personal emergency contacts (hardcoded as requested)
    { name: 'Venkat', phone: '+917995473820', type: 'personal', priority: 1 },
    { name: 'Kedar', phone: '+917036306469', type: 'personal', priority: 2 },
    
    // National emergency numbers
    { name: 'Police Emergency', phone: '100', type: 'emergency', priority: 3 },
    { name: 'Ambulance', phone: '108', type: 'emergency', priority: 4 },
    { name: 'Fire Emergency', phone: '101', type: 'emergency', priority: 5 },
    { name: 'Women Helpline', phone: '1091', type: 'emergency', priority: 6 },
    { name: 'Child Helpline', phone: '1098', type: 'emergency', priority: 7 },
  ];

  // Pre-configured emergency services for major cities
  private offlineServices: OfflineEmergencyService[] = [
    // Major hospitals in common areas
    { name: 'Government General Hospital', type: 'hospital', phone: '108', distance: 0, region: 'general' },
    { name: 'City Hospital', type: 'hospital', phone: '108', distance: 0, region: 'general' },
    { name: 'District Hospital', type: 'hospital', phone: '108', distance: 0, region: 'general' },
    { name: 'Medical College Hospital', type: 'hospital', phone: '108', distance: 0, region: 'general' },
    
    // Police stations
    { name: 'Local Police Station', type: 'police', phone: '100', distance: 0, region: 'general' },
    { name: 'District Police Office', type: 'police', phone: '100', distance: 0, region: 'general' },
    { name: 'Traffic Police', type: 'police', phone: '100', distance: 0, region: 'general' },
    
    // Ambulance services
    { name: 'Emergency Ambulance', type: 'ambulance', phone: '108', distance: 0, region: 'general' },
    { name: 'Private Ambulance', type: 'ambulance', phone: '108', distance: 0, region: 'general' },
  ];

  // Check if device is online
  private isOnline(): boolean {
    return navigator.onLine;
  }

  // Get offline emergency contacts
  public getOfflineContacts(): OfflineEmergencyContact[] {
    return this.offlineContacts.sort((a, b) => a.priority - b.priority);
  }

  // Get offline emergency services
  public getOfflineServices(): OfflineEmergencyService[] {
    return this.offlineServices;
  }

  // Create emergency message for offline use
  public createOfflineEmergencyMessage(location: { latitude: number; longitude: number; accuracy?: number }): string {
    const timestamp = new Date().toLocaleString();
    const accuracy = location.accuracy ? `±${location.accuracy.toFixed(1)}m` : 'Unknown';
    
    return `🚨 EMERGENCY ALERT 🚨
Location: ${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}
Accuracy: ${accuracy}
Time: ${timestamp}
Sent from Smart Emergency Response App (Offline Mode)

This is an automatic emergency alert. Please respond immediately.

Note: This alert was sent in offline mode. Please verify location and respond accordingly.`;
  }

  // Send offline emergency alerts (only to personal contacts)
  public async sendOfflineEmergencyAlerts(location: { latitude: number; longitude: number; accuracy?: number }): Promise<{
    success: boolean;
    contactsReached: number;
    totalContacts: number;
    errors: string[];
  }> {
    const message = this.createOfflineEmergencyMessage(location);
    // Only send to personal contacts (Venkat & Kedar) when offline
    const personalContacts = this.getPersonalContacts();
    const errors: string[] = [];
    let contactsReached = 0;

    console.log('📱 Sending offline emergency alerts to personal contacts only...');

    for (const contact of personalContacts) {
      try {
        // Use Capacitor SMS plugin for native Android
        if (Capacitor.isNativePlatform()) {
          const { SMS } = await import('capacitor-sms');
          const result = await SMS.sendSMS({
            number: contact.phone,
            message: message
          });
          
          if (result.result.value) {
            console.log(`✅ Offline SMS sent to ${contact.name} (${contact.phone})`);
            contactsReached++;
          } else {
            console.log(`❌ Failed to send SMS to ${contact.name}`);
            errors.push(`Failed to send to ${contact.name}`);
          }
        } else {
          // Web fallback - show alert
          console.log(`📱 Would send SMS to ${contact.name}: ${contact.phone}`);
          contactsReached++;
        }
      } catch (error) {
        console.error(`❌ Error sending to ${contact.name}:`, error);
        errors.push(`Error sending to ${contact.name}: ${error}`);
      }
    }

    return {
      success: contactsReached > 0,
      contactsReached,
      totalContacts: personalContacts.length,
      errors
    };
  }

  // Get offline status information
  public getOfflineStatus(): {
    isOnline: boolean;
    offlineContacts: number;
    offlineServices: number;
    capabilities: string[];
  } {
    return {
      isOnline: this.isOnline(),
      offlineContacts: this.offlineContacts.length,
      offlineServices: this.offlineServices.length,
      capabilities: [
        'Location tracking (GPS)',
        'SMS sending (native Android)',
        'Emergency contacts (pre-configured)',
        'Emergency services (fallback)',
        'Offline emergency alerts'
      ]
    };
  }

  // Add custom emergency contact for offline use
  public addOfflineContact(contact: Omit<OfflineEmergencyContact, 'priority'>): void {
    const maxPriority = Math.max(...this.offlineContacts.map(c => c.priority));
    this.offlineContacts.push({
      ...contact,
      priority: maxPriority + 1
    });
  }

  // Remove offline contact
  public removeOfflineContact(phone: string): void {
    this.offlineContacts = this.offlineContacts.filter(c => c.phone !== phone);
  }

  // Get emergency services by type
  public getEmergencyServicesByType(type: 'hospital' | 'police' | 'ambulance'): OfflineEmergencyService[] {
    return this.offlineServices.filter(service => service.type === type);
  }

  // Get personal contacts only
  public getPersonalContacts(): OfflineEmergencyContact[] {
    return this.offlineContacts.filter(contact => contact.type === 'personal');
  }

  // Get emergency numbers only
  public getEmergencyNumbers(): OfflineEmergencyContact[] {
    return this.offlineContacts.filter(contact => contact.type === 'emergency');
  }
}

// Export singleton instance
const offlineEmergencyService = new OfflineEmergencyService();
export default offlineEmergencyService; 