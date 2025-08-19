import React, { useEffect, useState } from 'react';
import { MapPin, Play, Square, Navigation, Phone } from 'lucide-react';
import { GeoapifyService } from '../services/GeoapifyService';

interface Location {
  latitude: number;
  longitude: number;
}

interface LocationTrackerProps {
  onLocationUpdate: (location: Location) => void;
  isTracking: boolean;
  onTrackingChange: (tracking: boolean) => void;
  geoapifyApiKey?: string; // Optional API key for enhanced features
}

interface LocationWithAccuracy extends Location {
  accuracy?: number;
  timestamp?: number;
  signalQuality?: 'excellent' | 'good' | 'poor' | 'very_poor';
  address?: string; // Added address from Geoapify
}

const LocationTrackerWithGeoapify: React.FC<LocationTrackerProps> = ({
  onLocationUpdate,
  isTracking,
  onTrackingChange,
  geoapifyApiKey
}) => {
  const [error, setError] = useState<string | null>(null);
  const [currentLocation, setCurrentLocation] = useState<LocationWithAccuracy | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'getting' | 'tracking'>('idle');
  const [gpsSignalQuality, setGpsSignalQuality] = useState<string>('');
  const [nearbyServices, setNearbyServices] = useState<any>(null);
  const [isLoadingServices, setIsLoadingServices] = useState(false);

  // Overpass API is used instead of Geoapify (more reliable and free)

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

  // Enhanced location tracking with Geoapify integration
  const startTracking = async () => {
    try {
      console.log('Starting location tracking with browser geolocation...');
      
      if (!navigator.geolocation) {
        setError('Geolocation is not supported by your browser');
        return;
      }

      setLocationStatus('getting');
      setError(null);

      // Use browser geolocation
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 30000,
          maximumAge: 0
        });
      });

      console.log('Location obtained:', position.coords);

      const signalQuality = getSignalQuality(position.coords.accuracy || 100);
      const signalMessage = getSignalQualityMessage(position.coords.accuracy || 100);
      setGpsSignalQuality(signalMessage);

      let address = 'Address not available';

      // Note: Address lookup removed - using Overpass API for services instead

      const location: LocationWithAccuracy = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: position.timestamp,
        signalQuality: signalQuality,
        address: address,
      };
      
      setCurrentLocation(location);
      onLocationUpdate(location);
      setError(null);
      setLocationStatus('tracking');
      console.log('Location tracking started successfully');

      // Fetch nearby services using Overpass API
      fetchNearbyServices(location);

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

  // Fetch nearby services using Overpass API (more reliable and free)
  const fetchNearbyServices = async (location: LocationWithAccuracy) => {
    setIsLoadingServices(true);
    try {
      console.log('Fetching nearby services from Overpass API...');
      
      // Import and use Overpass service instead of Geoapify
      const { overpassService } = await import('../services/OverpassService');
      const services = await overpassService.fetchNearbyServices(
        location.latitude,
        location.longitude,
        5 // 5km radius
      );
      
      // Convert Overpass format to Geoapify format for compatibility
      const convertedServices = {
        hospitals: services.hospitals.map(h => ({
          id: h.id,
          name: h.name,
          latitude: h.latitude,
          longitude: h.longitude,
          phone: h.phone,
          type: 'hospital' as const,
          address: h.address,
          distance: h.distance || 0,
          distanceText: h.distanceText || '',
          rating: undefined,
          website: h.website
        })),
        policeStations: services.policeStations.map(p => ({
          id: p.id,
          name: p.name,
          latitude: p.latitude,
          longitude: p.longitude,
          phone: p.phone,
          type: 'police' as const,
          address: p.address,
          distance: p.distance || 0,
          distanceText: p.distanceText || '',
          rating: undefined,
          website: p.website
        })),
        emergencyServices: [] // Overpass doesn't separate emergency services
      };
      
      setNearbyServices(convertedServices);
      console.log('Nearby services fetched:', convertedServices);
    } catch (error) {
      console.error('Failed to fetch nearby services:', error);
      // Don't show error to user as this is optional
    } finally {
      setIsLoadingServices(false);
    }
  };

  const stopTracking = async () => {
    onTrackingChange(false);
    setLocationStatus('idle');
    setCurrentLocation(null);
    setNearbyServices(null);
    setError(null);
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 mb-6 border border-slate-700">
      <div className="flex items-center justify-center mb-4">
        <MapPin className="w-5 h-5 text-green-400 mr-2" />
        <span className="text-white font-medium">Location Services</span>
        <span className="ml-2 px-2 py-1 bg-green-600 text-white text-xs rounded-full">
          Overpass Enhanced
        </span>
      </div>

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
          disabled={isTracking}
          className={`flex-1 flex items-center justify-center px-4 py-3 rounded-lg font-medium transition-colors ${
            isTracking
              ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
              : 'bg-green-600 hover:bg-green-700 text-white'
          }`}
        >
          <Play className="w-4 h-4 mr-2" />
          Start Location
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
          Stop Location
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
              Location tracking active
            </div>
          </div>
          
          <div className="bg-slate-700/30 rounded-lg p-3">
            <div className="text-center space-y-1">
              <p className="text-white text-sm font-medium">Current Location</p>
              <p className="text-blue-300 text-xs">
                {currentLocation.latitude.toFixed(6)}, {currentLocation.longitude.toFixed(6)}
              </p>
              
              {/* Enhanced address display */}
              {currentLocation.address && currentLocation.address !== 'Address not available' && (
                <p className="text-green-300 text-xs">
                  📍 {currentLocation.address}
                </p>
              )}
              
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
          </div>

          {/* Nearby Services Section */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-white text-sm font-medium">Nearby Emergency Services</h4>
              {isLoadingServices && (
                <div className="flex items-center text-yellow-400 text-xs">
                  <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse mr-1"></div>
                  Loading...
                </div>
              )}
            </div>
            
            {nearbyServices && (
              <div className="space-y-2">
                {/* Hospitals */}
                {nearbyServices.hospitals.length > 0 && (
                  <div className="bg-slate-700/30 rounded-lg p-2">
                    <h5 className="text-green-300 text-xs font-medium mb-1">🏥 Hospitals</h5>
                    {nearbyServices.hospitals.slice(0, 2).map((hospital: any, index: number) => (
                      <div key={index} className="text-xs mb-1 last:mb-0">
                        <p className="text-white">{hospital.name}</p>
                        <p className="text-blue-300">{hospital.distanceText} away</p>
                        {hospital.phone && (
                          <p className="text-green-300 flex items-center">
                            <Phone className="w-3 h-3 mr-1" />
                            {hospital.phone}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Police Stations */}
                {nearbyServices.policeStations.length > 0 && (
                  <div className="bg-slate-700/30 rounded-lg p-2">
                    <h5 className="text-red-300 text-xs font-medium mb-1">🚔 Police Stations</h5>
                    {nearbyServices.policeStations.slice(0, 2).map((police: any, index: number) => (
                      <div key={index} className="text-xs mb-1 last:mb-0">
                        <p className="text-white">{police.name}</p>
                        <p className="text-blue-300">{police.distanceText} away</p>
                        {police.phone && (
                          <p className="text-green-300 flex items-center">
                            <Phone className="w-3 h-3 mr-1" />
                            {police.phone}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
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
    </div>
  );
};

export default LocationTrackerWithGeoapify; 