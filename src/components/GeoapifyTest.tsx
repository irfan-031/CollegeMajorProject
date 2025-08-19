import React, { useState } from 'react';
import { GeoapifyService } from '../services/GeoapifyService';

interface TestLocation {
  latitude: number;
  longitude: number;
  name: string;
}

const GeoapifyTest: React.FC = () => {
  const [apiKey, setApiKey] = useState<string>(process.env.VITE_GEOAPIFY_API_KEY || '');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<TestLocation | null>(null);

  // Test locations
  const testLocations: TestLocation[] = [
    { latitude: 40.7128, longitude: -74.0060, name: 'New York City' },
    { latitude: 51.5074, longitude: -0.1278, name: 'London' },
    { latitude: 35.6762, longitude: 139.6503, name: 'Tokyo' },
    { latitude: 48.8566, longitude: 2.3522, name: 'Paris' },
    { latitude: 37.7749, longitude: -122.4194, name: 'San Francisco' }
  ];

  const handleTest = async () => {
    if (!apiKey.trim()) {
      setError('Please enter your Geoapify API key');
      return;
    }

    if (!selectedLocation) {
      setError('Please select a test location');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResults(null);

    try {
      const geoapifyService = new GeoapifyService(apiKey);
      
      console.log(`Testing Geoapify with location: ${selectedLocation.name}`);
      
      // Test nearby services
      const services = await geoapifyService.fetchNearbyServices(
        selectedLocation.latitude,
        selectedLocation.longitude,
        5 // 5km radius
      );

      // Test reverse geocoding
      const address = await geoapifyService.getAddressFromCoordinates(
        selectedLocation.latitude,
        selectedLocation.longitude
      );

      setResults({
        services,
        address,
        testLocation: selectedLocation
      });

      console.log('Geoapify test results:', { services, address });

    } catch (err: any) {
      console.error('Geoapify test error:', err);
      setError(`Test failed: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLocationSelect = (location: TestLocation) => {
    setSelectedLocation(location);
    setError(null);
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 mb-6 border border-slate-700">
      <h2 className="text-white text-xl font-bold mb-4">Geoapify API Test</h2>
      
      {/* API Key Input */}
      <div className="mb-4">
        <label className="block text-white text-sm font-medium mb-2">
          Geoapify API Key:
        </label>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="Enter your Geoapify API key"
          className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
        />
        <p className="text-slate-400 text-xs mt-1">
          Get your free API key at <a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">geoapify.com</a>
        </p>
      </div>

      {/* Test Location Selection */}
      <div className="mb-4">
        <label className="block text-white text-sm font-medium mb-2">
          Test Location:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {testLocations.map((location) => (
            <button
              key={location.name}
              onClick={() => handleLocationSelect(location)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedLocation?.name === location.name
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              {location.name}
            </button>
          ))}
        </div>
      </div>

      {/* Test Button */}
      <button
        onClick={handleTest}
        disabled={isLoading || !apiKey.trim() || !selectedLocation}
        className={`w-full px-4 py-3 rounded-lg font-medium transition-colors ${
          isLoading || !apiKey.trim() || !selectedLocation
            ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
            : 'bg-green-600 hover:bg-green-700 text-white'
        }`}
      >
        {isLoading ? 'Testing...' : 'Test Geoapify API'}
      </button>

      {/* Error Display */}
      {error && (
        <div className="mt-4 bg-red-500/20 border border-red-500 rounded-lg p-3">
          <p className="text-red-300 text-sm">{error}</p>
        </div>
      )}

      {/* Results Display */}
      {results && (
        <div className="mt-6 space-y-4">
          <div className="bg-slate-700/30 rounded-lg p-4">
            <h3 className="text-white font-medium mb-2">Test Results for {results.testLocation.name}</h3>
            
            {/* Address */}
            <div className="mb-4">
              <h4 className="text-blue-300 text-sm font-medium mb-1">Reverse Geocoding:</h4>
              <p className="text-white text-sm">{results.address}</p>
            </div>

            {/* Services */}
            <div className="space-y-3">
              <div>
                <h4 className="text-green-300 text-sm font-medium mb-1">Hospitals ({results.services.hospitals.length}):</h4>
                {results.services.hospitals.length > 0 ? (
                  <div className="space-y-2">
                    {results.services.hospitals.map((hospital: any, index: number) => (
                      <div key={index} className="bg-slate-600/50 rounded p-2 text-xs">
                        <p className="text-white font-medium">{hospital.name}</p>
                        <p className="text-slate-300">{hospital.address}</p>
                        <p className="text-blue-300">{hospital.distanceText} away</p>
                        {hospital.phone && <p className="text-green-300">📞 {hospital.phone}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-xs">No hospitals found in the area</p>
                )}
              </div>

              <div>
                <h4 className="text-red-300 text-sm font-medium mb-1">Police Stations ({results.services.policeStations.length}):</h4>
                {results.services.policeStations.length > 0 ? (
                  <div className="space-y-2">
                    {results.services.policeStations.map((police: any, index: number) => (
                      <div key={index} className="bg-slate-600/50 rounded p-2 text-xs">
                        <p className="text-white font-medium">{police.name}</p>
                        <p className="text-slate-300">{police.address}</p>
                        <p className="text-blue-300">{police.distanceText} away</p>
                        {police.phone && <p className="text-green-300">📞 {police.phone}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-xs">No police stations found in the area</p>
                )}
              </div>

              <div>
                <h4 className="text-orange-300 text-sm font-medium mb-1">Emergency Services ({results.services.emergencyServices.length}):</h4>
                {results.services.emergencyServices.length > 0 ? (
                  <div className="space-y-2">
                    {results.services.emergencyServices.map((emergency: any, index: number) => (
                      <div key={index} className="bg-slate-600/50 rounded p-2 text-xs">
                        <p className="text-white font-medium">{emergency.name}</p>
                        <p className="text-slate-300">{emergency.address}</p>
                        <p className="text-blue-300">{emergency.distanceText} away</p>
                        {emergency.phone && <p className="text-green-300">📞 {emergency.phone}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-xs">No emergency services found in the area</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GeoapifyTest; 