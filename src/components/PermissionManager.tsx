import React, { useState, useEffect } from 'react';
import { Shield, CheckCircle, AlertCircle, X } from 'lucide-react';
import { Geolocation } from '@capacitor/geolocation';

interface PermissionStatus {
  location: string;
  notifications: string;
  camera?: string;
  microphone?: string;
}

interface PermissionManagerProps {
  onClose: () => void;
  onPermissionsGranted?: () => void;
}

const PermissionManager: React.FC<PermissionManagerProps> = ({ onClose, onPermissionsGranted }) => {
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>({
    location: 'prompt',
    notifications: 'default'
  });
  const [isRequesting, setIsRequesting] = useState(false);
  const [requestProgress, setRequestProgress] = useState<string>('');

  useEffect(() => {
    checkCurrentPermissions();
  }, []);

  const checkCurrentPermissions = async () => {
    try {
      // Check location permission
      const locationPermission = await Geolocation.checkPermissions();
      
      // Check notification permission
      const notificationPermission = 'Notification' in window ? Notification.permission : 'default';
      
      setPermissionStatus({
        location: locationPermission.location,
        notifications: notificationPermission
      });
    } catch (error) {
      console.error('Error checking permissions:', error);
    }
  };

  const requestAllPermissions = async () => {
    setIsRequesting(true);
    setRequestProgress('Requesting permissions...');
    
    const results = {
      location: false,
      notifications: false
    };

    try {
      // Request location permission
      setRequestProgress('Requesting location permission...');
      const locationResult = await Geolocation.requestPermissions();
      results.location = locationResult.location === 'granted';
      setPermissionStatus(prev => ({ ...prev, location: locationResult.location }));

      // Request notification permission
      setRequestProgress('Requesting notification permission...');
      if ('Notification' in window) {
        const notificationResult = await Notification.requestPermission();
        results.notifications = notificationResult === 'granted';
        setPermissionStatus(prev => ({ ...prev, notifications: notificationResult }));
      }

      // Check if all permissions were granted
      const allGranted = results.location && results.notifications;
      
      if (allGranted) {
        setRequestProgress('All permissions granted!');
        setTimeout(() => {
          onPermissionsGranted?.();
          onClose();
        }, 1500);
      } else {
        setRequestProgress('Some permissions were denied. Please check your device settings.');
      }

    } catch (error) {
      console.error('Error requesting permissions:', error);
      setRequestProgress('Error requesting permissions. Please try again.');
    } finally {
      setTimeout(() => {
        setIsRequesting(false);
        setRequestProgress('');
      }, 2000);
    }
  };

  const getPermissionIcon = (permission: string) => {
    switch (permission) {
      case 'granted':
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'denied':
        return <AlertCircle className="w-5 h-5 text-red-400" />;
      default:
        return <AlertCircle className="w-5 h-5 text-yellow-400" />;
    }
  };

  const getPermissionText = (permission: string) => {
    switch (permission) {
      case 'granted':
        return 'Granted';
      case 'denied':
        return 'Denied';
      default:
        return 'Not Requested';
    }
  };

  const getPermissionColor = (permission: string) => {
    switch (permission) {
      case 'granted':
        return 'text-green-400';
      case 'denied':
        return 'text-red-400';
      default:
        return 'text-yellow-400';
    }
  };

  const allPermissionsGranted = permissionStatus.location === 'granted' && 
                               permissionStatus.notifications === 'granted';

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-xl p-6 max-w-md w-full">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <Shield className="w-6 h-6 text-blue-400 mr-2" />
            <h2 className="text-xl font-bold text-white">Permission Manager</h2>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 mb-6">
          <p className="text-gray-300 text-sm">
            This app needs the following permissions to function properly for emergency services:
          </p>

          {/* Location Permission */}
          <div className="bg-slate-700 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-semibold">Location Access</h3>
                <p className="text-gray-400 text-sm">
                  Required for emergency location tracking and nearby service detection
                </p>
              </div>
              {getPermissionIcon(permissionStatus.location)}
            </div>
            <div className="mt-2">
              <span className={`text-sm ${getPermissionColor(permissionStatus.location)}`}>
                Status: {getPermissionText(permissionStatus.location)}
              </span>
            </div>
          </div>

          {/* Notification Permission */}
          <div className="bg-slate-700 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-semibold">Notifications</h3>
                <p className="text-gray-400 text-sm">
                  Required for emergency alerts and important updates
                </p>
              </div>
              {getPermissionIcon(permissionStatus.notifications)}
            </div>
            <div className="mt-2">
              <span className={`text-sm ${getPermissionColor(permissionStatus.notifications)}`}>
                Status: {getPermissionText(permissionStatus.notifications)}
              </span>
            </div>
          </div>
        </div>

        {/* Progress Indicator */}
        {isRequesting && (
          <div className="mb-4 p-3 bg-blue-600/20 border border-blue-400 rounded-lg">
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-400 mr-2"></div>
              <span className="text-blue-300 text-sm">{requestProgress}</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          {!allPermissionsGranted ? (
            <button
              onClick={requestAllPermissions}
              disabled={isRequesting}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg font-semibold transition-colors"
            >
              {isRequesting ? 'Requesting Permissions...' : 'Grant All Permissions'}
            </button>
          ) : (
            <div className="p-3 bg-green-600/20 border border-green-400 rounded-lg">
              <div className="flex items-center">
                <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                <span className="text-green-300 text-sm">All permissions granted!</span>
              </div>
            </div>
          )}

          <button
            onClick={onClose}
            className="w-full bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg"
          >
            Close
          </button>
        </div>

        {/* Help Text */}
        <div className="mt-4 p-3 bg-slate-700 rounded-lg">
          <p className="text-gray-400 text-xs">
            <strong>Note:</strong> If permissions are denied, you may need to enable them manually in your device settings.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PermissionManager; 