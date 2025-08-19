# Emergency Response Behavior

## Overview

The Smart Emergency Response app now has a clear and consistent emergency response behavior that ensures your emergency contacts (Venkat and Kedar) are always notified, regardless of internet connectivity.

## 🚨 **Emergency Response Logic**

### **Core Principle**
- **ALWAYS send to Venkat & Kedar**: Both online and offline modes
- **Online Mode**: Send to contacts + nearby services (Overpass API)
- **Offline Mode**: Send to contacts only (no internet required)

## 📱 **Online Mode Behavior**

### **When Emergency is Triggered:**
1. **✅ Send to Venkat**: +917995473820
2. **✅ Send to Kedar**: +917036306469
3. **✅ Find Nearby Services**: Using Overpass API
4. **✅ Send to Nearby Services**: Hospitals and police stations found by API

### **Overpass API Integration:**
```typescript
// Online mode: Send to contacts + nearby services
if (!isOfflineMode) {
  // 1. ALWAYS send to Venkat & Kedar
  for (const contact of emergencyContacts) {
    await sendEmergencySMS(contact.phone, emergencyMessage);
  }
  
  // 2. Find nearby services using Overpass API
  const services = await findNearbyEmergencyServices(latitude, longitude);
  
  // 3. Send to nearby services
  for (const service of services) {
    await sendEmergencySMS(service.phone, serviceMessage);
  }
}
```

### **Online Mode Message to Services:**
```
🚨 EMERGENCY ALERT 🚨
Location: 40.7128, -74.0060
Accuracy: ±5.2m
Time: 12/25/2024, 2:30:45 PM
Sent from Smart Emergency Response App

This is an automatic emergency alert. Please respond immediately.

Service: City General Hospital
Distance: 2.1km
Source: Overpass API (Live Data)
```

## 📱 **Offline Mode Behavior**

### **When Emergency is Triggered:**
1. **✅ Send to Venkat**: +917995473820
2. **✅ Send to Kedar**: +917036306469
3. **❌ No Nearby Services**: Cannot access Overpass API
4. **❌ No Additional Alerts**: Only personal contacts

### **Offline Mode Logic:**
```typescript
// Offline mode: Send to contacts only
if (isOfflineMode) {
  // 1. ALWAYS send to Venkat & Kedar
  for (const contact of emergencyContacts) {
    await sendEmergencySMS(contact.phone, emergencyMessage);
  }
  
  // 2. No nearby services (no internet for Overpass API)
  console.log('📱 Running in offline mode - sent to contacts only');
}
```

### **Offline Mode Message:**
```
🚨 EMERGENCY ALERT 🚨
Location: 40.7128, -74.0060
Accuracy: ±5.2m
Time: 12/25/2024, 2:30:45 PM
Sent from Smart Emergency Response App

This is an automatic emergency alert. Please respond immediately.

Note: This alert was sent in offline mode. Please verify location and respond accordingly.
```

## 🎯 **Key Features**

### **✅ Always Reliable**
- **Venkat & Kedar**: Always notified regardless of internet
- **GPS Location**: Always included in emergency messages
- **SMS Capability**: Works on cellular network (no internet needed)

### **✅ Online Enhancements**
- **Live Services**: Real-time nearby hospital/police discovery
- **Dynamic Results**: Location-based service finding
- **Current Data**: Up-to-date service information

### **✅ Offline Fallback**
- **No Internet Required**: Works without internet connection
- **Cellular SMS**: Uses mobile network for SMS
- **Core Functionality**: Essential emergency response preserved

## 📊 **Emergency Contacts Configuration**

### **Personal Contacts (Always Notified):**
```typescript
const emergencyContacts = [
  { name: 'Venkat', phone: '+917995473820' },
  { name: 'Kedar', phone: '+917036306469' }
];
```

### **Online Mode Additional Recipients:**
- **Nearby Hospitals**: Found by Overpass API
- **Nearby Police**: Found by Overpass API
- **Emergency Services**: Real-time data

### **Offline Mode Recipients:**
- **Venkat**: +917995473820
- **Kedar**: +917036306469
- **No Additional Services**: Cannot access live data

## 🔄 **Mode Detection**

### **Automatic Detection:**
```typescript
// Check network connectivity
const checkOfflineStatus = () => {
  const status = offlineEmergencyService.getOfflineStatus();
  setIsOfflineMode(!status.isOnline);
};

// Listen for connectivity changes
window.addEventListener('online', checkOfflineStatus);
window.addEventListener('offline', checkOfflineStatus);
```

### **Visual Indicators:**
- **Online Mode**: Green indicators, "Online Mode" label
- **Offline Mode**: Yellow indicators, "Offline Mode" label
- **Emergency Active**: Red indicators with mode-specific messages

## 🚨 **Emergency Response Flow**

### **Online Mode Flow:**
```
Emergency Triggered
    ↓
1. Send SMS to Venkat (+917995473820)
    ↓
2. Send SMS to Kedar (+917036306469)
    ↓
3. Find nearby services (Overpass API)
    ↓
4. Send SMS to nearby hospitals
    ↓
5. Send SMS to nearby police stations
    ↓
Emergency Response Complete
```

### **Offline Mode Flow:**
```
Emergency Triggered
    ↓
1. Send SMS to Venkat (+917995473820)
    ↓
2. Send SMS to Kedar (+917036306469)
    ↓
Emergency Response Complete
```

## 📱 **User Interface**

### **Online Mode Status:**
```
🚨 Emergency Response Active
Sending emergency alerts to Venkat & Kedar + nearby services (Online Mode)
```

### **Offline Mode Status:**
```
🚨 Emergency Response Active
Sending emergency alerts to Venkat & Kedar only (Offline Mode)
```

### **Mode Indicators:**
- **Online**: 🌐 "Online Mode" badge
- **Offline**: 📱 "Offline Mode" badge
- **Emergency**: 🚨 "Emergency Response Active"

## 🛠️ **Technical Implementation**

### **Emergency Response Function:**
```typescript
const handleEmergencyResponse = async () => {
  // Create emergency message
  const emergencyMessage = `🚨 EMERGENCY ALERT 🚨...`;
  
  // ALWAYS send to Venkat & Kedar (both modes)
  for (const contact of emergencyContacts) {
    await sendEmergencySMS(contact.phone, emergencyMessage);
  }
  
  if (isOfflineMode) {
    // Offline: Only contacts
    console.log('📱 Running in offline mode - sent to contacts only');
  } else {
    // Online: Contacts + nearby services
    const services = await findNearbyEmergencyServices(latitude, longitude);
    for (const service of services) {
      await sendEmergencySMS(service.phone, serviceMessage);
    }
  }
};
```

### **SMS Sending Function:**
```typescript
const sendEmergencySMS = async (phoneNumber: string, message: string) => {
  const result = await SMS.sendSMS({
    number: phoneNumber,
    message: message
  });
  return result.result.value;
};
```

## 🎯 **Benefits**

### **For Users:**
1. **Reliable**: Venkat & Kedar always notified
2. **Flexible**: Works with or without internet
3. **Comprehensive**: Online mode includes nearby services
4. **Fast**: Immediate response regardless of mode

### **For Emergency Response:**
1. **Guaranteed Contact**: Personal contacts always reached
2. **Location Data**: GPS coordinates always included
3. **Mode Awareness**: Clear indication of response type
4. **Fallback System**: Works in poor network areas

## 🧪 **Testing Scenarios**

### **Online Mode Testing:**
1. **Connect to Internet**: Ensure online mode is active
2. **Trigger Emergency**: Activate emergency response
3. **Verify SMS**: Check Venkat & Kedar received SMS
4. **Check Services**: Verify nearby services were found
5. **Service SMS**: Confirm services received alerts

### **Offline Mode Testing:**
1. **Disconnect Internet**: Turn off WiFi and mobile data
2. **Trigger Emergency**: Activate emergency response
3. **Verify SMS**: Check Venkat & Kedar received SMS
4. **No Services**: Confirm no nearby service alerts
5. **Mode Indicator**: Verify offline mode is shown

## 📞 **Emergency Contacts**

### **Always Notified:**
- **Venkat**: +917995473820
- **Kedar**: +917036306469

### **Online Mode Additional:**
- **Nearby Hospitals**: Found by Overpass API
- **Nearby Police**: Found by Overpass API
- **Emergency Services**: Real-time data

## 🔒 **Security & Privacy**

### **Data Handling:**
- **Personal Contacts**: Stored locally on device
- **Location Data**: Only sent during emergencies
- **No Tracking**: No user behavior monitoring
- **Secure SMS**: Direct device-to-device communication

### **Privacy Features:**
- **Local Processing**: Emergency logic runs locally
- **No Cloud Storage**: No emergency data stored remotely
- **User Control**: Users control all data access
- **Minimal Data**: Only essential information shared

This emergency response system ensures that your critical contacts (Venkat and Kedar) are always notified in emergency situations, while providing enhanced capabilities when internet connectivity is available. 