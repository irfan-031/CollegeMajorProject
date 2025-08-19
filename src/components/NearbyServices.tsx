import React, { useState, useEffect } from 'react';
import { Heart, Shield, MapPin, Phone, Navigation, Settings, Search, Globe, ExternalLink } from 'lucide-react';
import { Location } from '../App';
import { findNearestServices, findServicesInRadius, ServiceWithDistance } from '../utils/knnAlgorithm';
import overpassService, { OverpassService } from '../services/OverpassService';

interface NearbyServicesProps {
  location: Location | null;
}



const NearbyServices: React.FC<NearbyServicesProps> = ({ location }) => {
  const [nearestHospitals, setNearestHospitals] = useState<OverpassService[]>([]);
  const [nearestPoliceStations, setNearestPoliceStations] = useState<OverpassService[]>([]);
  const [searchRadius, setSearchRadius] = useState<number>(5); // Default 5km radius
  const [kValue, setKValue] = useState<number>(3); // Default k=3 for KNN
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [useRadiusSearch, setUseRadiusSearch] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [useOverpassAPI, setUseOverpassAPI] = useState<boolean>(true); // Default to Overpass API

  // Update nearby services when location changes
  useEffect(() => {
    if (location) {
      setLoading(true);
      setError(null);
      
      if (useOverpassAPI) {
        // Use Overpass API for live data
        console.log('Fetching from Overpass API...');
        overpassService.fetchNearbyServices(location.latitude, location.longitude, searchRadius)
          .then(({ hospitals, policeStations }) => {
            console.log('Overpass API success:', { hospitals: hospitals.length, policeStations: policeStations.length });
            setNearestHospitals(hospitals);
            setNearestPoliceStations(policeStations);
            setLoading(false);
            setError(null);
          })
          .catch((e) => {
            console.error('Overpass API failed:', e);
            setError('Failed to fetch live data. Falling back to static data.');
            // Fallback to static data
            fallbackToStaticData();
          });
      } else {
        // Use static data
        fallbackToStaticData();
      }
    }
  }, [location, searchRadius, useRadiusSearch, kValue, useOverpassAPI]);

  const fallbackToStaticData = () => {
    if (useRadiusSearch) {
      const servicesInRadius = findServicesInRadius(location!.latitude, location!.longitude, searchRadius);
      setNearestHospitals(servicesInRadius.hospitals.slice(0, 4));
      setNearestPoliceStations(servicesInRadius.policeStations.slice(0, 4));
    } else {
      const nearestServices = findNearestServices(location!.latitude, location!.longitude, kValue);
      setNearestHospitals(nearestServices.hospitals.slice(0, 4));
      setNearestPoliceStations(nearestServices.policeStations.slice(0, 4));
    }
    setLoading(false);
  };

  // Debug function to test coordinates
  const debugLocation = () => {
    if (location) {
      console.log('🔍 DEBUG: Current location data:', {
        latitude: location.latitude,
        longitude: location.longitude,
        latType: typeof location.latitude,
        lonType: typeof location.longitude,
        isValidLat: location.latitude >= -90 && location.latitude <= 90,
        isValidLon: location.longitude >= -180 && location.longitude <= 180,
        isZero: location.latitude === 0 && location.longitude === 0,
        googleMapsUrl: `https://www.google.com/maps?q=${location.latitude},${location.longitude}`
      });
      
      // Test with a known location (Mumbai, India)
      const testLat = 19.0760;
      const testLon = 72.8777;
      console.log('🧪 DEBUG: Testing with known location (Mumbai):', { testLat, testLon });
      
      overpassService.fetchNearbyServices(testLat, testLon, 5)
        .then(result => {
          console.log('✅ Test with Mumbai location successful:', result);
        })
        .catch(error => {
          console.error('❌ Test with Mumbai location failed:', error);
        });
    } else {
      console.log('❌ DEBUG: No location available');
    }
  };

  const handleCall = (service: OverpassService) => {
    const phone = overpassService.getEmergencyContact(service);
    window.open(`tel:${phone}`, '_self');
  };

  const handleNavigate = (service: OverpassService) => {
    if (location) {
      const url = overpassService.getNavigationUrl(location.latitude, location.longitude, service);
      window.open(url, '_blank');
    }
  };

  const handleViewOnMap = (service: OverpassService) => {
    const url = overpassService.getMapsUrl(service);
    window.open(url, '_blank');
  };

  const ServiceCard: React.FC<{ service: OverpassService }> = ({ service }) => (
    <div className="bg-slate-700/50 rounded-lg p-3 border border-slate-600">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center">
          {service.type === 'hospital' ? (
            <Heart className="w-4 h-4 text-red-400 mr-2" />
          ) : (
            <Shield className="w-4 h-4 text-blue-400 mr-2" />
          )}
          <span className="text-white text-sm font-medium">{service.name}</span>
        </div>
        <span className="text-gray-300 text-xs">{service.distanceText}</span>
      </div>
      {service.address && (
        <p className="text-gray-400 text-xs mb-2">{service.address}</p>
      )}
      {service.operator && (
        <p className="text-gray-500 text-xs mb-2">Operator: {service.operator}</p>
      )}
      <div className="flex space-x-2">
        <button
          onClick={() => handleCall(service)}
          className="flex-1 bg-green-600 hover:bg-green-700 text-white py-1.5 px-2 rounded text-xs font-medium transition-colors flex items-center justify-center"
        >
          <Phone className="w-3 h-3 mr-1" />
          Call
        </button>
        <button
          onClick={() => handleNavigate(service)}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-1.5 px-2 rounded text-xs font-medium transition-colors flex items-center justify-center"
        >
          <Navigation className="w-3 h-3 mr-1" />
          Navigate
        </button>
        <button
          onClick={() => handleViewOnMap(service)}
          className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-1.5 px-2 rounded text-xs font-medium transition-colors flex items-center justify-center"
        >
          <Globe className="w-3 h-3 mr-1" />
          Map
        </button>
      </div>
    </div>
  );

  if (!location) {
    return (
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 mb-6 border border-slate-700">
        <p className="text-gray-400 text-center">Enable location to find nearby services</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 mb-6">
      {/* Settings Panel */}
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center">
            <Search className="w-5 h-5 text-purple-400 mr-2" />
            <span className="text-white font-medium">Search Settings</span>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={async () => {
                if (location) {
                  console.log('Manual test of Overpass API...');
                  try {
                    const result = await overpassService.fetchNearbyServices(location.latitude, location.longitude, 5);
                    console.log('Manual test result:', result);
                    alert(`Found ${result.hospitals.length} hospitals and ${result.policeStations.length} police stations`);
                  } catch (error) {
                    console.error('Manual test failed:', error);
                    alert('Manual test failed: ' + error.message);
                  }
                } else {
                  alert('No location available for testing');
                }
              }}
              className="flex items-center px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Globe className="w-4 h-4 mr-1" />
              Test API
            </button>
            <button
              onClick={debugLocation}
              className="flex items-center px-3 py-1 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors"
            >
              <Search className="w-4 h-4 mr-1" />
              Debug Location
            </button>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="flex items-center px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
            >
              <Settings className="w-4 h-4 mr-1" />
              {showSettings ? 'Hide' : 'Settings'}
            </button>
          </div>
        </div>
        
        {showSettings && (
          <div className="space-y-3 p-3 bg-slate-700/50 rounded-lg">
            {/* Overpass API Toggle */}
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="useOverpassAPI"
                checked={useOverpassAPI}
                onChange={(e) => setUseOverpassAPI(e.target.checked)}
                className="rounded"
              />
              <label htmlFor="useOverpassAPI" className="text-white text-sm">
                Use Overpass API (Live Data)
              </label>
            </div>
            
            {useOverpassAPI ? (
              <div className="space-y-3">
                <div>
                  <label className="text-white text-sm block mb-1">Search Radius (km):</label>
                  <input
                    type="range"
                    min="1"
                    max="30"
                    value={searchRadius}
                    onChange={(e) => setSearchRadius(Number(e.target.value))}
                    className="w-full"
                  />
                  <span className="text-gray-300 text-xs">{searchRadius} km</span>
                </div>
                <div className="text-green-400 text-xs">
                  ✓ Using live data from OpenStreetMap via Overpass API (4 main services each)
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="useRadiusSearch"
                    checked={useRadiusSearch}
                    onChange={(e) => setUseRadiusSearch(e.target.checked)}
                    className="rounded"
                  />
                  <label htmlFor="useRadiusSearch" className="text-white text-sm">
                    Use radius search instead of KNN
                  </label>
                </div>
                
                {useRadiusSearch ? (
                  <div>
                    <label className="text-white text-sm block mb-1">Search Radius (km):</label>
                    <input
                      type="range"
                      min="1"
                      max="30"
                      value={searchRadius}
                      onChange={(e) => setSearchRadius(Number(e.target.value))}
                      className="w-full"
                    />
                    <span className="text-gray-300 text-xs">{searchRadius} km</span>
                  </div>
                ) : (
                  <div>
                    <label className="text-white text-sm block mb-1">K Value (number of nearest services):</label>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={kValue}
                      onChange={(e) => setKValue(Number(e.target.value))}
                      className="w-full"
                    />
                    <span className="text-gray-300 text-xs">{kValue} nearest services</span>
                  </div>
                )}
                <div className="text-yellow-400 text-xs">
                  ⚠ Using static data (limited to predefined locations)
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Nearby Hospitals */}
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700">
        <div className="flex items-center justify-center mb-3">
          <Heart className="w-5 h-5 text-red-400 mr-2" />
          <span className="text-white font-medium">
            {useOverpassAPI 
              ? `4 Main Hospitals within ${searchRadius}km (Live Data)` 
              : (useRadiusSearch ? `Hospitals within ${searchRadius}km` : `${kValue} Nearest Hospitals`)
            }
          </span>
        </div>
        {loading && <p className="text-yellow-400 text-center text-sm">Loading nearby hospitals...</p>}
        {error && <p className="text-red-400 text-center text-sm">{error}</p>}
        <div className="space-y-2">
          {nearestHospitals.length > 0 && !loading ? (
            nearestHospitals.map((hospital) => (
              <ServiceCard key={hospital.id} service={hospital} />
            ))
          ) : !loading && (
            <p className="text-gray-400 text-center text-sm">No hospitals found in the specified range</p>
          )}
        </div>
      </div>

      {/* Nearby Police Stations */}
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700">
        <div className="flex items-center justify-center mb-3">
          <Shield className="w-5 h-5 text-blue-400 mr-2" />
          <span className="text-white font-medium">
            {useOverpassAPI 
              ? `4 Main Police Stations within ${searchRadius}km (Live Data)` 
              : (useRadiusSearch ? `Police Stations within ${searchRadius}km` : `${kValue} Nearest Police Stations`)
            }
          </span>
        </div>
        {loading && <p className="text-yellow-400 text-center text-sm">Loading nearby police stations...</p>}
        {error && <p className="text-red-400 text-center text-sm">{error}</p>}
        <div className="space-y-2">
          {nearestPoliceStations.length > 0 && !loading ? (
            nearestPoliceStations.map((station) => (
              <ServiceCard key={station.id} service={station} />
            ))
          ) : !loading && (
            <p className="text-gray-400 text-center text-sm">No police stations found in the specified range</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default NearbyServices;