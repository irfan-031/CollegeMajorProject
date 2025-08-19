# Native Android SMS Features

## Overview

The Smart Emergency Response app now includes native SMS functionality when running on Android devices. This allows users to send their current location via SMS to emergency contacts or family members.

## Features Available in Native Android Version

### 1. Enhanced Location Tracking
- **Native GPS Access**: Uses Android's native GPS APIs for better accuracy
- **Real-time Location Updates**: Continuous location tracking with high precision
- **GPS Signal Quality Monitoring**: Shows signal strength and accuracy metrics

### 2. SMS Location Sharing
- **Send Location via SMS**: Share current coordinates with emergency contacts
- **Automatic Location Formatting**: Includes coordinates, accuracy, and timestamp
- **Phone Number Validation**: Ensures proper phone number format
- **Error Handling**: Comprehensive error messages for failed SMS attempts

### 3. Platform Detection
- **Automatic Detection**: App detects if running on native Android or web
- **Feature Availability**: SMS features only appear on native Android
- **Web Fallback**: Web version shows information about native features

## How to Use SMS Location Sharing

### Prerequisites
1. **Android Device**: Must be running the native Android app
2. **SMS Permissions**: App will request SMS permissions on first use
3. **Location Permissions**: GPS must be enabled and location access granted

### Steps to Send Location via SMS

1. **Start Location Tracking**
   - Tap "Start Location" button
   - Wait for GPS signal to stabilize
   - Ensure good signal quality (green or yellow indicator)

2. **Enter Recipient Phone Number**
   - In the SMS section, enter the recipient's phone number
   - Use international format: `+1234567890`
   - Include country code for international numbers

3. **Send Location SMS**
   - Tap "Send Location SMS" button
   - App will format location data and send SMS
   - Confirmation will be shown on successful send

### SMS Message Format

The app sends SMS messages in this format:
```
Emergency Location: 40.7128, -74.0060. Accuracy: ±5.2m. Time: 12/25/2024, 2:30:45 PM. Sent from Smart Emergency Response App.
```

## Technical Implementation

### Native Platform Detection
```typescript
import { Capacitor } from '@capacitor/core';

const isNativePlatform = Capacitor.isNativePlatform();
```

### SMS Plugin Integration
```typescript
import { registerPlugin } from '@capacitor/core';

interface SMSPlugin {
  sendSMS(options: {
    number: string;
    message: string;
  }): Promise<{
    result: {
      method: string;
      value: boolean;
    };
  }>;
}

const SMS = registerPlugin<SMSPlugin>('SMS');
```

### Location Data Structure
```typescript
interface LocationWithAccuracy {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp?: number;
  signalQuality?: 'excellent' | 'good' | 'poor' | 'very_poor';
}
```

## Android Permissions Required

The following permissions are automatically added to the Android manifest:

```xml
<!-- SMS Permissions -->
<uses-permission android:name="android.permission.SEND_SMS" />
<uses-permission android:name="android.permission.READ_PHONE_STATE" />

<!-- Location Permissions -->
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
```

## Building for Android

### Prerequisites
- Android Studio installed
- Android SDK configured
- Java Development Kit (JDK) 11 or higher

### Build Commands
```bash
# Build the web assets
npm run build

# Sync with Android project
npx cap sync android

# Open in Android Studio
npx cap open android

# Or run directly on device/emulator
npx cap run android
```

## Testing SMS Functionality

### Development Testing
1. **Use Android Emulator**: SMS functionality works in emulator
2. **Test with Real Device**: For production testing
3. **Check Permissions**: Ensure SMS permissions are granted

### Testing Checklist
- [ ] Location tracking works
- [ ] SMS permissions are granted
- [ ] Phone number validation works
- [ ] SMS sends successfully
- [ ] Error handling works for invalid numbers
- [ ] GPS signal quality is accurate

## Troubleshooting

### Common Issues

1. **SMS Not Sending**
   - Check SMS permissions in Android settings
   - Verify phone number format
   - Ensure device has SMS capability

2. **Location Not Available**
   - Enable GPS in device settings
   - Grant location permissions to app
   - Move to open area for better GPS signal

3. **App Crashes**
   - Check Android Studio logs
   - Verify all Capacitor plugins are synced
   - Rebuild the project

### Debug Commands
```bash
# Check Capacitor plugins
npx cap ls

# Sync plugins
npx cap sync

# Check Android build
npx cap build android
```

## Security Considerations

### SMS Permissions
- App only requests SMS permissions when needed
- Users can deny SMS permissions
- App gracefully handles permission denials

### Location Privacy
- Location data is only sent when user explicitly requests
- No location data is stored permanently
- SMS messages are sent directly to user-specified numbers

## Future Enhancements

### Planned Features
1. **Contact Integration**: Import contacts from phone
2. **Emergency Contacts**: Pre-configured emergency numbers
3. **Location History**: Track recent locations
4. **Offline Maps**: Show location on offline maps
5. **Emergency Services Integration**: Direct integration with emergency services

### API Improvements
1. **Batch SMS**: Send to multiple recipients
2. **SMS Templates**: Customizable message templates
3. **Location Sharing**: Share via other apps (WhatsApp, etc.)
4. **Real-time Tracking**: Continuous location sharing

## Support

For issues with native SMS functionality:
1. Check Android device compatibility
2. Verify all permissions are granted
3. Test with different phone numbers
4. Check Android Studio logs for errors

## Version Compatibility

- **Android**: API level 21+ (Android 5.0+)
- **Capacitor**: 7.4.2+
- **SMS Plugin**: capacitor-sms@0.0.1-alpha.1-31
- **Geolocation Plugin**: @capacitor/geolocation@7.1.4 