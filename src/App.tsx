import React, { useState, useEffect } from 'react';
import type { OSMService } from './services/OSMService';
import LocationTracker from './components/LocationTracker';
import NearbyServices from './components/NearbyServices';
import EmergencyResponseModal from './components/EmergencyResponseModal';
import StatusButtons from './components/StatusButtons';
import UserProfile from './components/UserProfile';
import { autoSaveService } from './services/AutoSaveService';

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{latitude: number, longitude: number} | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [emergencyMode, setEmergencyMode] = useState<'help' | 'accident' | null>(null);
  const [userStatus, setUserStatus] = useState<'emergency' | 'safety'>('safety');
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [nearbyHospitals, setNearbyHospitals] = useState<OSMService[]>([]);
  const [nearbyPoliceStations, setNearbyPoliceStations] = useState<OSMService[]>([]);
  const [geoapifyServices, setGeoapifyServices] = useState<any>(null);
  const [appMode, setAppMode] = useState<'manual' | 'automatic'>('automatic');
  const [smsMessage, setSmsMessage] = useState('');
  const [permissionsGranted, setPermissionsGranted] = useState(false);
  const [showPermissionManager, setShowPermissionManager] = useState(false);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [profileData, setProfileData] = useState<{name: string; email: string; phone: string; location: string; photo?: string}>({
    name: '',
    email: '',
    phone: '',
    location: '',
    photo: ''
  });
  // Removed sync status panel/state

  useEffect(() => {
    console.log('App useEffect running...');
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Load profile data using auto-save service
      const savedProfile = await autoSaveService.loadProfile();
      if (savedProfile) {
        setProfileData(savedProfile);
        console.log('✅ Profile loaded from auto-save service');
      }

      // Load app settings using auto-save service
      const savedSettings = await autoSaveService.loadAppSettings();
      if (savedSettings) {
        setAppMode(savedSettings.appMode);
        setPermissionsGranted(savedSettings.permissionsGranted);
        console.log('✅ Settings loaded from auto-save service');
      }

      setTimeout(() => {
        setIsLoading(false);
        checkPermissions();
        console.log('App loaded successfully with auto-save');
      }, 1000);
    } catch (err) {
      console.error('Error in App useEffect:', err);
      setError('Failed to initialize app');
    }
  };

  const checkPermissions = async () => {
    const hasGeolocation = 'geolocation' in navigator;
    const hasNotifications = 'Notification' in window;
    const allGranted = hasGeolocation && hasNotifications;
    setPermissionsGranted(allGranted);
    
    // Auto-save permissions status
    await autoSaveService.saveAppSettings({
      appMode,
      permissionsGranted: allGranted,
      emergencyContacts: [],
      locationTracking: isTracking,
      lastSync: new Date().toISOString()
    });
    
    if (!allGranted) {
      setShowPermissionManager(true);
    }
  };

  const handleGrantAllPermissions = async () => {
    try {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          () => console.log('Location granted'),
          () => console.log('Location denied')
        );
      }
      
      if ('Notification' in window) {
        await Notification.requestPermission();
      }
      
      setPermissionsGranted(true);
      setShowPermissionManager(false);
    } catch (error) {
      console.error('Permission error:', error);
    }
  };

  const handleEmergency = async (type: 'help' | 'accident') => {
    setEmergencyMode(type);
    
    console.log('🚨 Emergency triggered:', type);
    console.log('📍 Current location:', location);
    
    // Fetch emergency services using Overpass API (more reliable and free)
    if (location) {
      try {
        console.log('✅ Starting Overpass service...');
        
        const { overpassService } = await import('./services/OverpassService');
        
        console.log('🌐 Fetching emergency services from Overpass API...');
        console.log('📍 Location:', location.latitude, location.longitude);
        
        const services = await overpassService.fetchNearbyServices(
          location.latitude,
          location.longitude,
          10 // 10km radius for comprehensive search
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
        
        setGeoapifyServices(convertedServices);
        console.log('✅ Emergency services fetched:', convertedServices);
        console.log('🏥 Hospitals found:', convertedServices.hospitals.length);
        console.log('🚔 Police stations found:', convertedServices.policeStations.length);
        console.log('🚑 Emergency services found:', convertedServices.emergencyServices.length);
      } catch (error) {
        console.error('❌ Failed to fetch emergency services:', error);
        // Continue with existing data if Overpass fails
      }
    } else {
      console.log('❌ Missing location');
      console.log('📍 Location:', location);
    }
    
    setShowEmergencyModal(true);
  };

  const handleCallService = (phone: string, name: string) => {
    if (phone && phone !== '+91-000-0000000') {
      window.open(`tel:${phone}`, '_blank');
    } else {
      alert(`Calling ${name}...\nPhone number not available`);
    }
  };

  const handleMessageService = (phone: string, name: string) => {
    if (phone && phone !== '+91-000-0000000') {
      window.open(`sms:${phone}`, '_blank');
    } else {
      alert(`Sending message to ${name}...\nPhone number not available`);
    }
  };

  const handleLocateOnMap = () => {
    if (location) {
      const url = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;
      window.open(url, '_blank');
    }
  };

  const handleNavigation = () => {
    if (location) {
      const url = `https://www.google.com/maps/dir/?api=1&destination=${location.latitude},${location.longitude}`;
      window.open(url, '_blank');
    }
  };

  const handleNearbyHospitals = () => {
    alert('Showing nearby hospitals on map...');
  };

  const handleNearbyPolice = () => {
    alert('Showing nearby police stations on map...');
  };

  const handleSMSDetection = () => {
    const accidentKeywords = ['accident', 'crash', 'emergency', 'help'];
    const hasAccidentKeywords = accidentKeywords.some(keyword => 
      smsMessage.toLowerCase().includes(keyword)
    );

    if (hasAccidentKeywords && appMode === 'automatic') {
      console.log('🚨 ACCIDENT DETECTED - AUTO MODE');
      
      if (!isTracking) {
        setIsTracking(true);
      }

      setTimeout(() => {
        handleEmergency('accident');
      }, 2000);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-500 mb-2">Error Loading App</h2>
          <p className="text-gray-400 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
          >
            Reload App
          </button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-400 mx-auto mb-4"></div>
          <h2 className="text-xl font-bold mb-2">Smart Emergency Response</h2>
          <p className="text-gray-300">Initializing application...</p>
        </div>
      </div>
    );
  }

  try {
    return (
      <div className="min-h-screen bg-slate-900 text-white p-4 font-sans">
        {/* Permission Manager */}
        {showPermissionManager && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-slate-800 p-6 rounded-lg max-w-md mx-4">
              <h2 className="text-xl font-bold mb-4">🔐 Grant Permissions</h2>
              <p className="text-gray-300 mb-4">
                This app needs location and notification permissions to function properly.
              </p>
              <button
                onClick={handleGrantAllPermissions}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg"
              >
                🚀 Grant All Permissions
              </button>
            </div>
          </div>
        )}

        {/* Emergency Response Modal */}
        <EmergencyResponseModal
          isOpen={showEmergencyModal}
          onClose={() => {
            setShowEmergencyModal(false);
            console.log('✅ Emergency modal closed - Status remains unchanged');
          }}
          location={location}
          nearbyHospitals={nearbyHospitals}
          nearbyPoliceStations={nearbyPoliceStations}
          geoapifyServices={geoapifyServices}
          onCallService={handleCallService}
          onMessageService={handleMessageService}
          onLocateOnMap={handleLocateOnMap}
          onNavigation={handleNavigation}
          onNearbyHospitals={handleNearbyHospitals}
          onNearbyPolice={handleNearbyPolice}
          status={emergencyMode ? 'emergency' : 'safe'}
          onSafeStatusChange={() => {
            setUserStatus('safety');
            setEmergencyMode(null);
            console.log('✅ Safe status changed from modal');
          }}
        />
        
        <header className="text-center mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-600 border border-slate-500 mr-3">
                {profileData?.photo ? (
                  <img 
                    src={profileData.photo} 
                    alt="Profile" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400 text-lg">👤</div>
                )}
              </div>
              <div className="text-left">
                <div className="text-white font-medium">{profileData?.name || 'User'}</div>
                <div className="text-gray-400 text-sm">{profileData?.email}</div>
              </div>
            </div>
            <button
              onClick={() => setShowUserProfile(!showUserProfile)}
              className="bg-slate-700 hover:bg-slate-600 text-white px-3 py-2 rounded-lg text-sm transition-colors"
            >
              {showUserProfile ? 'Close Profile' : 'Profile'}
            </button>
          </div>
          
          <h1 className="text-3xl font-bold flex items-center justify-center">
            <span role="img" aria-label="alert" className="mr-2 text-red-500">🚨</span>
            Smart Emergency Response
          </h1>
          <p className="text-gray-400 text-sm">Real GPS location with OSM data - Profile Enabled</p>
          
          {/* Status Indicator */}
          <div className="mt-4 flex items-center justify-center">
            <div className={`flex items-center px-4 py-2 rounded-full text-sm font-medium ${
              userStatus === 'safety' 
                ? 'bg-green-500/20 text-green-300 border border-green-500/30' 
                : 'bg-red-500/20 text-red-300 border border-red-500/30'
            }`}>
              <div className={`w-2 h-2 rounded-full mr-2 ${
                userStatus === 'safety' ? 'bg-green-400 animate-pulse' : 'bg-red-400 animate-pulse'
              }`}></div>
              {userStatus === 'safety' ? '🛡️ SAFE MODE' : '🚨 EMERGENCY MODE'}
            </div>
          </div>
        </header>

        <div className="space-y-6">
          {/* User Profile Section */}
          {showUserProfile && (
            <UserProfile />
          )}

          {/* App Mode Toggle */}
          <div className="bg-slate-800 rounded-lg p-6 shadow-lg">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <span className="mr-2">🎛️</span> App Mode & Auto-Save
            </h2>
            <div className="flex items-center space-x-4 mb-4">
              <button 
                onClick={async () => {
                  setAppMode('manual');
                  await autoSaveService.saveAppSettings({
                    appMode: 'manual',
                    permissionsGranted,
                    emergencyContacts: [],
                    locationTracking: isTracking,
                    lastSync: new Date().toISOString()
                  });
                }}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  appMode === 'manual' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-600 text-gray-300'
                }`}
              >
                📱 Manual Mode
              </button>
              <button 
                onClick={async () => {
                  setAppMode('automatic');
                  await autoSaveService.saveAppSettings({
                    appMode: 'automatic',
                    permissionsGranted,
                    emergencyContacts: [],
                    locationTracking: isTracking,
                    lastSync: new Date().toISOString()
                  });
                }}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  appMode === 'automatic' 
                    ? 'bg-green-600 text-white' 
                    : 'bg-gray-600 text-gray-300'
                }`}
              >
                🤖 Automatic Mode
              </button>
            </div>
            <p className="text-gray-400 text-sm mb-2">
              {appMode === 'manual' 
                ? 'Manual mode: Click buttons to trigger actions'
                : 'Automatic mode: SMS detection & auto-save enabled'
              }
            </p>
          </div>

          {/* System Status */}
          <div className="bg-slate-800 rounded-lg p-6 shadow-lg">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <span className="mr-2">⚙️</span> System Status
            </h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <h3 className="font-medium text-gray-300 mb-2">Permissions:</h3>
                <p className="flex items-center">
                  {permissionsGranted ? <span className="text-green-500 mr-2">✔</span> : <span className="text-red-500 mr-2">❌</span>}
                  Location
                </p>
                <p className="flex items-center">
                  {permissionsGranted ? <span className="text-green-500 mr-2">✔</span> : <span className="text-red-500 mr-2">❌</span>}
                  Notifications
                </p>
              </div>
              <div>
                <h3 className="font-medium text-gray-300 mb-2">Features:</h3>
                <p className="flex items-center">
                  {isTracking ? <span className="text-green-500 mr-2">✔</span> : <span className="text-red-500 mr-2">❌</span>}
                  Location Tracking
                </p>
                <p className="flex items-center">
                  {emergencyMode ? <span className="text-green-500 mr-2">✔</span> : <span className="text-red-500 mr-2">❌</span>}
                  Emergency Active
                </p>
                <p className="flex items-center">
                  <span className={`mr-2 ${userStatus === 'safety' ? 'text-green-500' : 'text-red-500'}`}>
                    {userStatus === 'safety' ? '🛡️' : '🚨'}
                  </span>
                  User Status: {userStatus === 'safety' ? 'Safe' : 'Emergency'}
                </p>
              </div>
            </div>
          </div>

          {/* Status Buttons */}
          <StatusButtons
            currentStatus={userStatus}
            onStatusChange={(newStatus) => {
              setUserStatus(newStatus);
              console.log('Status changed to:', newStatus);
              
              // If emergency status is selected, trigger emergency mode
              if (newStatus === 'emergency') {
                handleEmergency('help');
              }
            }}
          />

          {/* Enhanced Location Tracker with Emergency SMS */}
          <LocationTracker
            onLocationUpdate={async (newLocation) => {
              setLocation(newLocation);
              console.log('Location updated:', newLocation);
              
              // Auto-save location data
              await autoSaveService.saveLocation(newLocation);
              
              // Update sync status
              const status = await autoSaveService.getSyncStatus();
              setSyncStatus(status);
            }}
            isTracking={isTracking}
            onTrackingChange={async (tracking) => {
              setIsTracking(tracking);
              
              // Auto-save tracking status
              await autoSaveService.saveAppSettings({
                appMode,
                permissionsGranted,
                emergencyContacts: [],
                locationTracking: tracking,
                lastSync: new Date().toISOString()
              });
            }}
            emergencyTriggered={emergencyMode !== null}
          />

          {/* Emergency Buttons */}
          <div className="grid grid-cols-3 gap-4">
            <button 
              onClick={async () => {
                handleEmergency('help');
                setUserStatus('emergency');
                
                // Auto-save emergency data
                await autoSaveService.saveEmergencyData({
                  type: 'help',
                  status: 'emergency',
                  location: location,
                  profileData: profileData
                });
              }}
              className="bg-red-600 hover:bg-red-700 text-white py-4 px-6 rounded-lg font-semibold text-lg"
            >
              🚨 I Need Help
            </button>
            <button 
              onClick={async () => {
                handleEmergency('accident');
                setUserStatus('emergency');
                
                // Auto-save emergency data
                await autoSaveService.saveEmergencyData({
                  type: 'accident',
                  status: 'emergency',
                  location: location,
                  profileData: profileData
                });
              }}
              className="bg-orange-600 hover:bg-orange-700 text-white py-4 px-6 rounded-lg font-semibold text-lg"
            >
              🚗 Accident
            </button>
            <button 
              onClick={async () => {
                setUserStatus('safety');
                setEmergencyMode(null);
                setShowEmergencyModal(false);
                console.log('✅ User marked as SAFE');
                
                // Auto-save safety status
                await autoSaveService.saveEmergencyData({
                  type: 'safe',
                  status: 'safety',
                  location: location,
                  profileData: profileData
                });
              }}
              className="bg-green-600 hover:bg-green-700 text-white py-4 px-6 rounded-lg font-semibold text-lg"
            >
              🛡️ I AM SAFE
            </button>
          </div>

          {/* Enhanced Nearby Services */}
          {location && (
            <NearbyServices location={location} />
          )}

          {/* SMS Detection (Automatic Mode) */}
          {appMode === 'automatic' && (
            <div className="bg-slate-800 rounded-lg p-6 shadow-lg">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <span className="mr-2">📱</span> SMS Detection
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Simulate SMS Message:
                  </label>
                  <input
                    type="text"
                    placeholder="Type 'accident' or 'help' to simulate emergency SMS"
                    className="w-full p-3 bg-slate-700 border border-slate-600 rounded-lg text-white"
                    onChange={(e) => setSmsMessage(e.target.value)}
                    value={smsMessage}
                  />
                </div>
                <button 
                  onClick={handleSMSDetection}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-4 rounded-lg"
                >
                  📨 Process SMS
                </button>
              </div>
            </div>
          )}

          {/* Information Panel */}
          <div className="bg-slate-800 rounded-lg p-6 shadow-lg">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <span className="mr-2">ℹ️</span> Real GPS & OSM Data
            </h2>
            <div className="space-y-3 text-sm text-gray-300">
              <p><strong>Real GPS Location:</strong> Uses your actual GPS coordinates</p>
              <p><strong>OSM Data:</strong> Fetches real hospitals and police stations from OpenStreetMap</p>
              <p><strong>Live Distance:</strong> Calculates actual distances from your location</p>
              <p><strong>Real Contact Info:</strong> Phone numbers and addresses from OSM database</p>
              <p><strong>Automatic Updates:</strong> Services update based on your real location</p>
              <p><strong>High Accuracy:</strong> Uses high accuracy GPS for precise location</p>
            </div>
          </div>
        </div>
      </div>
    );
  } catch (err) {
    console.error('Error rendering App:', err);
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-500 mb-2">App Error</h2>
          <p className="text-gray-400 mb-4">Something went wrong while rendering the app</p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
          >
            Reload App
          </button>
        </div>
      </div>
    );
  }
}

export default App;
