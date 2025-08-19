import React, { useEffect, useState } from 'react';
import { MapPin, Play, Square, MessageCircle, Send, Settings, Clock, Zap, AlertTriangle, Phone, Shield, Search } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { registerPlugin } from '@capacitor/core';
import offlineEmergencyService, { OfflineEmergencyService as OfflineServiceType } from '../services/OfflineEmergencyService';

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

interface Location {
  latitude: number;
  longitude: number;
}

interface LocationTrackerProps {
  onLocationUpdate: (location: Location) => void;
  isTracking: boolean;
  onTrackingChange: (tracking: boolean) => void;
  emergencyTriggered?: boolean; // New prop to trigger emergency response
}

interface LocationWithAccuracy extends Location {
  accuracy?: number;
  timestamp?: number;
  signalQuality?: 'excellent' | 'good' | 'poor' | 'very_poor';
}

interface EmergencyContact {
  name: string;
  phone: string;
}

interface EmergencyService {
  name: string;
  type: 'hospital' | 'police';
  phone: string;
  distance: number;
}

type TrackingMode = 'manual' | 'automatic';

const LocationTracker: React.FC<LocationTrackerProps> = ({
  onLocationUpdate,
  isTracking,
  onTrackingChange,
  emergencyTriggered = false,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [currentLocation, setCurrentLocation] = useState<LocationWithAccuracy | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'getting' | 'tracking'>('idle');
  const [gpsSignalQuality, setGpsSignalQuality] = useState<string>('');
  const [isNativePlatform, setIsNativePlatform] = useState<boolean>(false);
  const [smsRecipient, setSmsRecipient] = useState<string>('');
  const [isSendingSms, setIsSendingSms] = useState<boolean>(false);
  const [trackingMode, setTrackingMode] = useState<TrackingMode>('manual');
  const [showModeSelector, setShowModeSelector] = useState<boolean>(false);
  const [autoTrackingInterval, setAutoTrackingInterval] = useState<NodeJS.Timeout | null>(null);
  const [emergencyResponseActive, setEmergencyResponseActive] = useState<boolean>(false);
  const [emergencyServices, setEmergencyServices] = useState<EmergencyService[]>([]);
  const [isFindingServices, setIsFindingServices] = useState<boolean>(false);
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false);
  const [offlineStatus, setOfflineStatus] = useState<any>(null);

  // Emergency contacts - hardcoded as requested
  const emergencyContacts: EmergencyContact[] = [
    { name: 'Venkat', phone: '+917995473820' },
    { name: 'Kedar', phone: '+917036306469' }
  ];

  // Check if running on native platform and offline status
  useEffect(() => {
    const isNative = Capacitor.isNativePlatform();
    setIsNativePlatform(isNative);
    
    // Check offline status
    const checkOfflineStatus = () => {
      const status = offlineEmergencyService.getOfflineStatus();
      setOfflineStatus(status);
      setIsOfflineMode(!status.isOnline);
    };
    
    // Initial check
    checkOfflineStatus();
    
    // Listen for online/offline changes
    window.addEventListener('online', checkOfflineStatus);
    window.addEventListener('offline', checkOfflineStatus);
    
    // Native app starts in automatic mode by default
    if (isNative) {
      setTrackingMode('automatic');
      // Start automatic tracking immediately
      setTimeout(() => {
        startAutoTracking();
      }, 1000);
    } else {
      // Web app is always manual mode
      setTrackingMode('manual');
    }
    
    return () => {
      window.removeEventListener('online', checkOfflineStatus);
      window.removeEventListener('offline', checkOfflineStatus);
    };
  }, []);

  // Emergency response trigger
  useEffect(() => {
    if (emergencyTriggered && isNativePlatform && currentLocation) {
      console.log('🚨 Emergency triggered! Starting automatic response...');
      handleEmergencyResponse();
    }
  }, [emergencyTriggered, currentLocation, isNativePlatform]);

  // Cleanup auto tracking interval on unmount
  useEffect(() => {
    return () => {
      if (autoTrackingInterval) {
        clearInterval(autoTrackingInterval);
      }
    };
  }, [autoTrackingInterval]);

  // Function to determine GPS signal quality
  const getSignalQuality = (accuracy: number): 'excellent' | 'good' | 'poor' | 'very_poor' => {
    if (accuracy <= 5) return 'excellent';
    if (accuracy <= 10) return 'good';
    if (accuracy <= 20) return 'poor';
    return 'very_poor';
  };

  // Function to get signal quality message
  const getSignalQualityMessage = (accuracy: number): string => {
    const quality = getSignalQuality(accuracy);
    switch (quality) {
      case 'excellent':
        return `Excellent GPS signal (±${accuracy.toFixed(1)}m)`;
      case 'good':
        return `Good GPS signal (±${accuracy.toFixed(1)}m)`;
      case 'poor':
        return `Poor GPS signal (±${accuracy.toFixed(1)}m) - Location may be inaccurate`;
      case 'very_poor':
        return `Very poor GPS signal (±${accuracy.toFixed(1)}m) - Please move to open area`;
    }
  };

  // Function to find nearby emergency services
  const findNearbyEmergencyServices = async (latitude: number, longitude: number): Promise<EmergencyService[]> => {
    try {
      setIsFindingServices(true);
      
      // Using Overpass API to find nearby hospitals and police stations
      const radius = 5000; // 5km radius
      const query = `
        [out:json][timeout:25];
        (
          node["amenity"="hospital"](around:${radius},${latitude},${longitude});
          node["amenity"="police"](around:${radius},${latitude},${longitude});
          way["amenity"="hospital"](around:${radius},${latitude},${longitude});
          way["amenity"="police"](around:${radius},${latitude},${longitude});
        );
        out body;
        >;
        out skel qt;
      `;

      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `data=${encodeURIComponent(query)}`
      });

      if (!response.ok) {
        throw new Error('Failed to fetch emergency services');
      }

      const data = await response.json();
      
      // Process and format the results
      const services: EmergencyService[] = [];
      
      if (data.elements) {
        data.elements.forEach((element: any) => {
          if (element.tags && (element.tags.amenity === 'hospital' || element.tags.amenity === 'police')) {
            const distance = calculateDistance(latitude, longitude, element.lat, element.lon);
            services.push({
              name: element.tags.name || `${element.tags.amenity} station`,
              type: element.tags.amenity === 'hospital' ? 'hospital' : 'police',
              phone: element.tags.phone || element.tags['contact:phone'] || 'Emergency',
              distance: distance
            });
          }
        });
      }

      // Sort by distance and take top 5
      const sortedServices = services
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 5);

      setEmergencyServices(sortedServices);
      return sortedServices;

    } catch (error) {
      console.error('Error finding emergency services:', error);
      // Fallback emergency services
      return [
        { name: 'Emergency Services', type: 'police', phone: '100', distance: 0 },
        { name: 'Ambulance', type: 'hospital', phone: '108', distance: 0 }
      ];
    } finally {
      setIsFindingServices(false);
    }
  };

  // Function to calculate distance between two points
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Function to send emergency SMS
  const sendEmergencySMS = async (phoneNumber: string, message: string): Promise<boolean> => {
    try {
      const result = await SMS.sendSMS({
        number: phoneNumber,
        message: message
      });
      return result.result.value;
    } catch (error) {
      console.error('Emergency SMS error:', error);
      return false;
    }
  };

  // Function to handle emergency response
  const handleEmergencyResponse = async () => {
    if (!currentLocation) {
      console.error('No location available for emergency response');
      return;
    }

    setEmergencyResponseActive(true);
    console.log('🚨 Starting emergency response...');

    try {
      // Create emergency message for both modes
      const emergencyMessage = `🚨 EMERGENCY ALERT 🚨
Location: ${currentLocation.latitude.toFixed(6)}, ${currentLocation.longitude.toFixed(6)}
Accuracy: ±${currentLocation.accuracy?.toFixed(1) || 'Unknown'}m
Time: ${new Date().toLocaleString()}
Sent from Smart Emergency Response App

This is an automatic emergency alert. Please respond immediately.`;

      // ALWAYS send to emergency contacts (Venkat and Kedar) - both online and offline
      console.log('📱 Sending emergency alerts to contacts (Venkat & Kedar)...');
      for (const contact of emergencyContacts) {
        try {
          await sendEmergencySMS(contact.phone, emergencyMessage);
          console.log(`✅ Emergency SMS sent to ${contact.name}`);
        } catch (error) {
          console.error(`❌ Failed to send SMS to ${contact.name}:`, error);
        }
      }

      if (isOfflineMode) {
        // Offline mode: Only send to the 2 contacts (Venkat & Kedar)
        console.log('📱 Running in offline mode - sent to contacts only');
        
        // Set offline emergency services for display (but don't send SMS to them)
        const offlineServices = offlineEmergencyService.getOfflineServices();
        setEmergencyServices(offlineServices.map((service: any) => ({
          name: service.name,
          type: service.type === 'ambulance' ? 'hospital' : service.type as 'hospital' | 'police',
          phone: service.phone,
          distance: service.distance
        })));
        
      } else {
        // Online mode: Send to contacts + nearby services from Overpass API
        console.log('🌐 Running in online mode - using Overpass API for nearby services');
        
        // 1. Find nearby emergency services using Overpass API
        const services = await findNearbyEmergencyServices(currentLocation.latitude, currentLocation.longitude);
        
        // 2. Send to nearby emergency services found by Overpass API
        console.log('🏥 Sending alerts to nearby emergency services from Overpass API...');
        for (const service of services) {
          try {
            const serviceMessage = `${emergencyMessage}
Service: ${service.name}
Distance: ${service.distance.toFixed(1)}km
Source: Overpass API (Live Data)`;
            
            await sendEmergencySMS(service.phone, serviceMessage);
            console.log(`✅ Emergency SMS sent to ${service.name} (from Overpass API)`);
          } catch (error) {
            console.error(`❌ Failed to send SMS to ${service.name}:`, error);
          }
        }

        setEmergencyServices(services);
      }

      console.log('✅ Emergency response completed');
      
    } catch (error) {
      console.error('❌ Emergency response failed:', error);
    } finally {
      setEmergencyResponseActive(false);
    }
  };

  // Function to send SMS with location
  const sendLocationSMS = async (phoneNumber: string) => {
    if (!currentLocation) {
      setError('No location available to send');
      return;
    }

    if (!phoneNumber.trim()) {
      setError('Please enter a valid phone number');
      return;
    }

    try {
      setIsSendingSms(true);
      setError(null);

      const locationMessage = `Emergency Location: ${currentLocation.latitude.toFixed(6)}, ${currentLocation.longitude.toFixed(6)}. Accuracy: ±${currentLocation.accuracy?.toFixed(1) || 'Unknown'}m. Time: ${new Date().toLocaleString()}. Sent from Smart Emergency Response App.`;

      const result = await SMS.sendSMS({
        number: phoneNumber,
        message: locationMessage
      });

      console.log('SMS sent successfully:', result);
      setSmsRecipient('');
      
      // Show success message
      setError(null);
      // You could add a success state here if needed
      
    } catch (error: any) {
      console.error('SMS sending error:', error);
      setError(`Failed to send SMS: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSendingSms(false);
    }
  };

  // Function to get current location
  const getCurrentLocation = async (): Promise<LocationWithAccuracy> => {
    if (isNativePlatform) {
      // Use Capacitor Geolocation for native platforms with cache clearing
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 0 // Force fresh location
      });

      const signalQuality = getSignalQuality(position.coords.accuracy || 100);
      const signalMessage = getSignalQualityMessage(position.coords.accuracy || 100);
      setGpsSignalQuality(signalMessage);

      console.log(`📍 Native GPS: ${position.coords.latitude}, ${position.coords.longitude}`);

      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: position.timestamp,
        signalQuality: signalQuality,
      };
    } else {
      // Use browser geolocation for web with cache clearing
      if (!navigator.geolocation) {
        throw new Error('Geolocation is not supported by your browser');
      }

      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 30000,
          maximumAge: 0 // Force fresh location
        });
      });

      const signalQuality = getSignalQuality(position.coords.accuracy || 100);
      const signalMessage = getSignalQualityMessage(position.coords.accuracy || 100);
      setGpsSignalQuality(signalMessage);

      console.log(`📍 Web GPS: ${position.coords.latitude}, ${position.coords.longitude}`);

      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: position.timestamp,
        signalQuality: signalQuality,
      };
    }
  };

  // Function to force refresh location (clear cache and get fresh coordinates)
  const forceRefreshLocation = async (): Promise<LocationWithAccuracy> => {
    console.log('🔄 Forcing fresh location update...');
    
    // Clear any cached location
    setCurrentLocation(null);
    
    // Wait a moment for GPS to refresh
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Get fresh location with validation
    const freshLocation = await getCurrentLocation();
    
    console.log(`✅ Fresh location obtained: ${freshLocation.latitude}, ${freshLocation.longitude}`);
    return freshLocation;
  };

  // Simple function to refresh location manually
  const refreshLocation = async () => {
    try {
      console.log('🔄 Refreshing location...');
      setError(null);
      setLocationStatus('getting');
      
      const freshLocation = await getCurrentLocation();
      setCurrentLocation(freshLocation);
      onLocationUpdate(freshLocation);
      
      console.log('✅ Location refreshed successfully');
      setLocationStatus('tracking');
    } catch (error: any) {
      console.error('Failed to refresh location:', error);
      setError(`Failed to refresh location: ${error.message}`);
      setLocationStatus('idle');
    }
  };

  // Function to start automatic tracking
  const startAutoTracking = () => {
    if (autoTrackingInterval) {
      clearInterval(autoTrackingInterval);
    }

    const interval = setInterval(async () => {
      try {
        console.log('🔄 Auto-updating location...');
        const location = await getCurrentLocation();
        setCurrentLocation(location);
        onLocationUpdate(location);
        setError(null);
        setLocationStatus('tracking');
        console.log(`✅ Auto-updated location: ${location.latitude}, ${location.longitude}`);
      } catch (error: any) {
        console.error('Auto tracking error:', error);
        setError(`Auto tracking error: ${error.message}`);
      }
    }, 15000); // Update every 15 seconds for more frequent updates

    setAutoTrackingInterval(interval);
    setLocationStatus('tracking');
    onTrackingChange(true);
  };

  // Function to stop automatic tracking
  const stopAutoTracking = () => {
    if (autoTrackingInterval) {
      clearInterval(autoTrackingInterval);
      setAutoTrackingInterval(null);
    }
    setLocationStatus('idle');
    onTrackingChange(false);
  };

  const startTracking = async () => {
    try {
      console.log('Starting location tracking...');
      
      setLocationStatus('getting');
      setError(null);

      const location = await getCurrentLocation();
      
      setCurrentLocation(location);
      onLocationUpdate(location);
      setError(null);
      setLocationStatus('tracking');
      onTrackingChange(true);
      
      console.log(`${isNativePlatform ? 'Native' : 'Web'} location tracking started successfully`);

    } catch (error: any) {
      console.error('Location tracking error:', error);
      let errorMessage = 'Location error: ';
      
      if (error.code === 1) {
        errorMessage += 'Location permission denied. Please enable location access in your device settings.';
      } else if (error.code === 2) {
        errorMessage += 'Location information unavailable. Please check your GPS settings and try again.';
      } else if (error.code === 3) {
        errorMessage += 'Location request timed out. Please check your GPS signal and try again.';
      } else {
        errorMessage += error.message;
      }
      
      setError(errorMessage);
      setLocationStatus('idle');
    }
  };

  const stopTracking = async () => {
    if (trackingMode === 'automatic') {
      stopAutoTracking();
    } else {
    onTrackingChange(false);
    setLocationStatus('idle');
    setCurrentLocation(null);
    setError(null);
    }
  };

  const handleModeChange = (mode: TrackingMode) => {
    setTrackingMode(mode);
    setShowModeSelector(false);
    
    if (mode === 'automatic') {
      startAutoTracking();
    } else {
      if (autoTrackingInterval) {
        stopAutoTracking();
      }
    }
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 mb-6 border border-slate-700">
      <div className="flex items-center justify-center mb-4">
        <MapPin className="w-5 h-5 text-green-400 mr-2" />
        <span className="text-white font-medium">Location Services</span>
        {isNativePlatform && (
          <span className="ml-2 px-2 py-1 bg-blue-600 text-white text-xs rounded-full">
            Native
          </span>
        )}
        {!isNativePlatform && (
          <span className="ml-2 px-2 py-1 bg-orange-600 text-white text-xs rounded-full">
            Web
          </span>
        )}
      </div>

      {/* Offline Mode Indicator */}
      {isOfflineMode && (
        <div className="mb-4 p-3 bg-yellow-500/20 border border-yellow-500 rounded-lg">
          <div className="flex items-center">
            <Shield className="w-5 h-5 text-yellow-400 mr-2" />
            <span className="text-yellow-300 font-medium">📱 Offline Mode Active</span>
          </div>
          <p className="text-yellow-200 text-sm mt-1">
            Running in offline mode. Using pre-configured emergency contacts and services.
          </p>
          {offlineStatus && (
            <div className="text-yellow-200 text-xs mt-2">
              <p>Offline Contacts: {offlineStatus.offlineContacts}</p>
              <p>Offline Services: {offlineStatus.offlineServices}</p>
            </div>
          )}
        </div>
      )}

                {/* Emergency Response Status */}
          {emergencyResponseActive && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500 rounded-lg">
              <div className="flex items-center">
                <AlertTriangle className="w-5 h-5 text-red-400 mr-2 animate-pulse" />
                <span className="text-red-300 font-medium">🚨 Emergency Response Active</span>
              </div>
              <p className="text-red-200 text-sm mt-1">
                {isOfflineMode 
                  ? 'Sending emergency alerts to Venkat & Kedar only (Offline Mode)'
                  : 'Sending emergency alerts to Venkat & Kedar + nearby services (Online Mode)'
                }
              </p>
            </div>
          )}

      {/* Mode Selector for Native Platform */}
      {isNativePlatform && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-white text-sm font-medium">Tracking Mode:</span>
            <button
              onClick={() => setShowModeSelector(!showModeSelector)}
              className="flex items-center text-blue-400 hover:text-blue-300 text-sm"
            >
              <Settings className="w-4 h-4 mr-1" />
              {trackingMode === 'manual' ? 'Manual' : 'Automatic'}
            </button>
          </div>
          
          {showModeSelector && (
            <div className="bg-slate-700/50 rounded-lg p-3 mb-3">
              <div className="space-y-2">
                <button
                  onClick={() => handleModeChange('manual')}
                  className={`w-full flex items-center justify-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    trackingMode === 'manual'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-600 text-gray-300 hover:bg-slate-500'
                  }`}
                >
                  <Clock className="w-4 h-4 mr-2" />
                  Manual Mode
                </button>
                <button
                  onClick={() => handleModeChange('automatic')}
                  className={`w-full flex items-center justify-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    trackingMode === 'automatic'
                      ? 'bg-green-600 text-white'
                      : 'bg-slate-600 text-gray-300 hover:bg-slate-500'
                  }`}
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Automatic Mode (Updates every 10s)
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="bg-red-500/20 border border-red-500 rounded-lg p-3 mb-4">
          <p className="text-red-300 text-sm mb-2">{error}</p>
          <button
            onClick={() => {
              setError(null);
              startTracking();
            }}
            className="bg-red-600 hover:bg-red-700 text-white text-xs px-3 py-1 rounded transition-colors"
          >
            Try Again
          </button>
        </div>
      )}

      <div className="flex space-x-3">
        <button
          onClick={startTracking}
          disabled={isTracking && trackingMode === 'manual'}
          className={`flex-1 flex items-center justify-center px-4 py-3 rounded-lg font-medium transition-colors ${
            (isTracking && trackingMode === 'manual')
              ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
              : 'bg-green-600 hover:bg-green-700 text-white'
          }`}
        >
          <Play className="w-4 h-4 mr-2" />
          {trackingMode === 'automatic' ? 'Start Manual' : 'Start Location'}
        </button>
        <button
          onClick={stopTracking}
          disabled={!isTracking}
          className={`flex-1 flex items-center justify-center px-4 py-3 rounded-lg font-medium transition-colors ${
            !isTracking
              ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
              : 'bg-red-600 hover:bg-red-700 text-white'
          }`}
        >
          <Square className="w-4 h-4 mr-2" />
          {trackingMode === 'automatic' ? 'Stop Auto' : 'Stop Location'}
        </button>
      </div>

      {locationStatus === 'getting' && (
        <div className="mt-3 flex items-center justify-center">
          <div className="flex items-center text-yellow-400 text-sm">
            <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse mr-2"></div>
            Getting your location...
          </div>
        </div>
      )}

      {locationStatus === 'tracking' && currentLocation && (
        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-center">
            <div className="flex items-center text-green-400 text-sm">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse mr-2"></div>
              {trackingMode === 'automatic' ? 'Auto tracking active' : 'Location tracking active'}
            </div>
          </div>
          
          <div className="bg-slate-700/30 rounded-lg p-3">
            <div className="text-center space-y-1">
              <p className="text-white text-sm font-medium">Current Location</p>
              <p className="text-blue-300 text-xs">
                {currentLocation.latitude.toFixed(6)}, {currentLocation.longitude.toFixed(6)}
              </p>
              {gpsSignalQuality && currentLocation && (
                <p className={`text-xs ${
                  currentLocation.signalQuality === 'excellent' ? 'text-green-400' :
                  currentLocation.signalQuality === 'good' ? 'text-yellow-400' :
                  currentLocation.signalQuality === 'poor' ? 'text-orange-400' :
                  'text-red-400'
                }`}>
                  {gpsSignalQuality}
                </p>
              )}
              {currentLocation.accuracy && (
                <p className="text-gray-400 text-xs">
                  Accuracy: ±{currentLocation.accuracy.toFixed(1)} meters
                </p>
              )}
              {currentLocation.timestamp && (
                <p className="text-gray-400 text-xs">
                  Updated: {new Date(currentLocation.timestamp).toLocaleTimeString()}
                </p>
              )}
            </div>
            
            {/* Refresh Location Button */}
            <div className="mt-2">
              <button
                onClick={refreshLocation}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1 rounded transition-colors"
              >
                🔄 Refresh Location
              </button>
            </div>
          </div>

          {/* Find Nearby Services Button */}
          {isNativePlatform && currentLocation && (
            <div className="bg-blue-500/20 border border-blue-500 rounded-lg p-3 mb-3">
              <div className="flex items-center mb-2">
                <Shield className="w-4 h-4 text-blue-400 mr-2" />
                <span className="text-blue-300 text-sm font-medium">Find Nearby Services</span>
              </div>
              <button
                onClick={async () => {
                  if (currentLocation) {
                    setIsFindingServices(true);
                    const services = await findNearbyEmergencyServices(currentLocation.latitude, currentLocation.longitude);
                    console.log('Found nearby services:', services);
                  }
                }}
                disabled={isFindingServices || !currentLocation}
                className={`w-full flex items-center justify-center px-4 py-2 rounded-lg font-medium transition-colors ${
                  isFindingServices || !currentLocation
                    ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {isFindingServices ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    Searching...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Find Nearby Hospitals & Police
                  </>
                )}
              </button>
            </div>
          )}

          {/* Emergency Services Found */}
          {isNativePlatform && emergencyServices.length > 0 && (
            <div className="bg-blue-500/20 border border-blue-500 rounded-lg p-3">
              <div className="flex items-center mb-2">
                <Shield className="w-4 h-4 text-blue-400 mr-2" />
                <span className="text-blue-300 text-sm font-medium">Nearby Emergency Services</span>
              </div>
              <div className="space-y-1">
                {emergencyServices.slice(0, 3).map((service, index) => (
                  <div key={index} className="flex justify-between text-xs">
                    <span className="text-blue-200">{service.name}</span>
                    <span className="text-blue-300">{service.distance.toFixed(1)}km</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SMS Functionality for Native Platform */}
          {isNativePlatform && currentLocation && (
            <div className="mt-3 bg-blue-500/20 border border-blue-500 rounded-lg p-3">
              <div className="flex items-center mb-2">
                <MessageCircle className="w-4 h-4 text-blue-400 mr-2" />
                <span className="text-blue-300 text-sm font-medium">Send Location via SMS</span>
              </div>
              
              <div className="space-y-2">
                <input
                  type="tel"
                  placeholder="Enter phone number (e.g., +1234567890)"
                  value={smsRecipient}
                  onChange={(e) => setSmsRecipient(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm placeholder-gray-400 focus:outline-none focus:border-blue-500"
                />
                
                <button
                  onClick={() => sendLocationSMS(smsRecipient)}
                  disabled={isSendingSms || !smsRecipient.trim()}
                  className={`w-full flex items-center justify-center px-4 py-2 rounded-lg font-medium transition-colors ${
                    isSendingSms || !smsRecipient.trim()
                      ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {isSendingSms ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Send Location SMS
                    </>
                  )}
                </button>
                
                <p className="text-blue-200 text-xs">
                  💡 This feature is only available in the native Android app
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* GPS Improvement Tips */}
      {locationStatus === 'tracking' && currentLocation && currentLocation.signalQuality && 
       (currentLocation.signalQuality === 'poor' || currentLocation.signalQuality === 'very_poor') && (
        <div className="mt-3 p-3 bg-yellow-500/20 border border-yellow-500 rounded-lg">
          <p className="text-yellow-300 text-xs font-medium mb-1">📡 GPS Signal Improvement Tips:</p>
          <ul className="text-yellow-200 text-xs space-y-1">
            <li>• Move to an open area away from buildings</li>
            <li>• Go outside or near windows</li>
            <li>• Wait 1-2 minutes for GPS to stabilize</li>
            <li>• Ensure GPS is enabled in device settings</li>
          </ul>
        </div>
      )}

      {/* Platform Information */}
      {!isNativePlatform && (
        <div className="mt-3 p-3 bg-orange-500/20 border border-orange-500 rounded-lg">
          <p className="text-orange-300 text-xs font-medium mb-1">📱 Native Features Available</p>
          <p className="text-orange-200 text-xs">
            Install the native Android app to access automatic tracking mode and emergency response features.
          </p>
        </div>
      )}

      {/* Auto Tracking Info for Native */}
      {isNativePlatform && trackingMode === 'automatic' && (
        <div className="mt-3 p-3 bg-green-500/20 border border-green-500 rounded-lg">
          <p className="text-green-300 text-xs font-medium mb-1">⚡ Automatic Mode Active</p>
          <p className="text-green-200 text-xs">
            Location is automatically updated every 15 seconds. Emergency response system is ready.
          </p>
        </div>
      )}
    </div>
  );
};

export default LocationTracker;