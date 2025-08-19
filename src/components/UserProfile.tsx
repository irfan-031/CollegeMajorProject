import React, { useState, useRef, useEffect } from 'react';
import { autoSaveService } from '../services/AutoSaveService';

interface ProfileData {
  name: string;
  email: string;
  phone: string;
  location: string;
  photo?: string;
}

const UserProfile: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profileData, setProfileData] = useState<ProfileData>({
    name: '',
    email: '',
    phone: '',
    location: '',
    photo: ''
  });
  const [isLocationDetecting, setIsLocationDetecting] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');

  // Load saved profile data on component mount
  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      const savedProfile = await autoSaveService.loadProfile();
      if (savedProfile) {
        setProfileData(savedProfile);
        console.log('✅ Profile loaded from auto-save service');
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
    }
  };

  // Save profile data whenever it changes with auto-sync
  const saveProfile = async (updatedData: ProfileData) => {
    try {
      await autoSaveService.saveProfile(updatedData);
      setProfileData(updatedData);
      setSavedMessage('Profile auto-saved & synced to Android!');
      setTimeout(() => setSavedMessage(''), 3000);
    } catch (error) {
      console.error('Failed to save profile:', error);
      setSavedMessage('Failed to save profile');
      setTimeout(() => setSavedMessage(''), 3000);
    }
  };

  const handleInputChange = (field: keyof ProfileData, value: string) => {
    const updatedData = { ...profileData, [field]: value };
    saveProfile(updatedData);
  };

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) {
          const updatedData = { ...profileData, photo: result };
          saveProfile(updatedData);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  const detectCurrentLocation = () => {
    setIsLocationDetecting(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            // Use reverse geocoding to get address
            const response = await fetch(
              `https://api.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
            );
            const data = await response.json();
            const address = data.display_name || `${latitude}, ${longitude}`;
            
            const updatedData = { ...profileData, location: address };
            saveProfile(updatedData);
          } catch (error) {
            // Fallback to coordinates if reverse geocoding fails
            const locationStr = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
            const updatedData = { ...profileData, location: locationStr };
            saveProfile(updatedData);
          }
          setIsLocationDetecting(false);
        },
        (error) => {
          console.error('Location error:', error);
          alert('Unable to detect location. Please enter manually.');
          setIsLocationDetecting(false);
        },
        { enableHighAccuracy: true }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
      setIsLocationDetecting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white p-6">
      <div className="max-w-2xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-3xl font-bold flex items-center justify-center">
            <span role="img" aria-label="profile" className="mr-2 text-blue-500">👤</span>
            User Profile
          </h1>
          <p className="text-gray-400 text-sm mt-2">Manage your personal information</p>
        </header>

        {/* Success Message */}
        {savedMessage && (
          <div className="bg-green-500/20 border border-green-500/30 rounded-lg p-4 text-green-300 text-sm mb-6 text-center">
            {savedMessage}
          </div>
        )}

        <div className="bg-slate-800 rounded-lg p-6 shadow-lg">
          {/* Profile Photo Section */}
          <div className="flex justify-center mb-8">
            <div className="relative">
              <div 
                onClick={handlePhotoClick}
                className="w-32 h-32 rounded-full overflow-hidden bg-slate-600 border-4 border-slate-500 cursor-pointer hover:border-blue-500 transition-colors flex items-center justify-center"
              >
                {profileData.photo ? (
                  <img 
                    src={profileData.photo} 
                    alt="Profile" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-6xl text-gray-400">👤</div>
                )}
              </div>
              <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-blue-700 transition-colors shadow-lg">
                <span className="text-white text-lg">📷</span>
              </div>
            </div>
          </div>
          
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />

          <div className="text-center mb-6 text-gray-300">
            Click on the photo to upload or change your profile picture
          </div>

          {/* Profile Form */}
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                <span className="mr-2">👨‍💼</span>Full Name
              </label>
              <input
                type="text"
                value={profileData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                <span className="mr-2">📧</span>Email Address
              </label>
              <input
                type="email"
                value={profileData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="Enter your email address"
                className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                <span className="mr-2">📱</span>Phone Number
              </label>
              <input
                type="tel"
                value={profileData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                placeholder="Enter your phone number"
                className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                <span className="mr-2">📍</span>Location
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={profileData.location}
                  onChange={(e) => handleInputChange('location', e.target.value)}
                  placeholder="Enter your location or detect automatically"
                  className="flex-1 px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
                <button
                  onClick={detectCurrentLocation}
                  disabled={isLocationDetecting}
                  className="px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
                >
                  {isLocationDetecting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Detecting...
                    </>
                  ) : (
                    <>
                      <span>🎯</span>
                      Detect
                    </>
                  )}
                </button>
              </div>
              <p className="text-gray-400 text-xs mt-1">
                Your location helps emergency services find you quickly
              </p>
            </div>
          </div>

          {/* Profile Summary */}
          <div className="mt-8 p-4 bg-slate-700 rounded-lg">
            <h3 className="text-lg font-medium mb-3 text-center">Profile Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400">Name:</span>
                <span className="ml-2 text-white">{profileData.name || 'Not set'}</span>
              </div>
              <div>
                <span className="text-gray-400">Email:</span>
                <span className="ml-2 text-white">{profileData.email || 'Not set'}</span>
              </div>
              <div>
                <span className="text-gray-400">Phone:</span>
                <span className="ml-2 text-white">{profileData.phone || 'Not set'}</span>
              </div>
              <div>
                <span className="text-gray-400">Location:</span>
                <span className="ml-2 text-white">{profileData.location || 'Not set'}</span>
              </div>
            </div>
          </div>

          {/* Data Storage Info */}
          <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <h4 className="text-blue-300 font-medium mb-2">📋 Auto-Save & Android Sync</h4>
            <div className="space-y-2 text-sm text-gray-300">
              <p>✅ <strong>Auto-Save:</strong> Changes saved instantly as you type</p>
              <p>📱 <strong>Android Sync:</strong> Data synced to Android storage every 30 seconds</p>
              <p>🔒 <strong>Local Storage:</strong> All data stored securely on your device</p>
              <p>🔄 <strong>Offline Mode:</strong> Works without internet connection</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile; 