import React, { useEffect } from 'react';
import { AlertTriangle, X, MapPin, Navigation, Phone, Globe } from 'lucide-react';
import { Location } from '../App';
import { ServiceWithDistance } from '../utils/knnAlgorithm';
import emergencyNotificationService, { EmergencyData } from '../services/EmergencyNotificationService';
import overpassService, { OverpassService } from '../services/OverpassService';

interface EmergencyAlertProps {
  status: 'safe' | 'help' | 'accident';
  location: Location | null;
  onClose: () => void;
  nearbyHospitals: ServiceWithDistance[] | OverpassService[];
  nearbyPoliceStations: ServiceWithDistance[] | OverpassService[];
  onSafe: () => void;
  smsMessage?: {
    body: string;
    sender: string;
    timestamp: Date;
    emergencyType?: string;
  };
}

const EmergencyAlert: React.FC<EmergencyAlertProps> = ({
  status,
  location,
  onClose,
  nearbyHospitals,
  nearbyPoliceStations,
  onSafe,
  smsMessage
}) => {
  useEffect(() => {
    // Auto-send emergency alert when component mounts
    if (location) {
      sendEmergencyAlert();
    }
  }, [location]);

  const sendEmergencyAlert = async () => {
    if (!location) return;

    const emergencyData: EmergencyData = {
      type: status === 'accident' ? 'accident' : status === 'help' ? 'medical' : 'other',
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy
      },
      message: smsMessage ? `SMS Alert: ${smsMessage.body}` : `Emergency ${status} alert`,
      timestamp: new Date().toISOString(),
      source: smsMessage ? 'sms' : 'manual',
      severity: 'high'
    };

    await emergencyNotificationService.sendEmergencyAlert(emergencyData);
  };

  const getStatusColor = () => {
    switch (status) {
      case 'accident':
        return 'bg-red-600';
      case 'help':
        return 'bg-orange-600';
      case 'safe':
        return 'bg-green-600';
      default:
        return 'bg-red-600';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'accident':
        return 'ACCIDENT ALERT';
      case 'help':
        return 'NEED HELP';
      case 'safe':
        return 'SAFE ALERT';
      default:
        return 'EMERGENCY';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'accident':
        return '🚨';
      case 'help':
        return '🆘';
      case 'safe':
        return '✅';
      default:
        return '🚨';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-slate-800 rounded-xl p-6 max-w-md w-full border border-red-500/50">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className={`w-12 h-12 rounded-full ${getStatusColor()} flex items-center justify-center text-white text-xl`}>
              {getStatusIcon()}
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">{getStatusText()}</h2>
              {smsMessage && (
                <p className="text-gray-300 text-sm">SMS from: {smsMessage.sender}</p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* SMS Message Display */}
        {smsMessage && (
          <div className="bg-red-500/20 border border-red-500 rounded-lg p-4 mb-4">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center text-white text-sm">
                📱
              </div>
              <div className="flex-1">
                <p className="text-white font-medium text-sm">Emergency SMS Received</p>
                <p className="text-gray-300 text-sm mt-1">{smsMessage.body}</p>
                <p className="text-gray-400 text-xs mt-2">
                  From: {smsMessage.sender} • {smsMessage.timestamp.toLocaleTimeString()}
                </p>
              </div>
        </div>
          </div>
        )}

        {/* Location Info */}
        {location && (
          <div className="bg-slate-700/30 rounded-lg p-4 mb-4">
            <div className="flex items-center space-x-2 mb-2">
              <MapPin className="w-4 h-4 text-blue-400" />
              <span className="text-white font-medium">Current Location</span>
        </div>
            <p className="text-blue-300 text-sm">
              {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
            </p>
            {location.accuracy && (
              <p className="text-gray-400 text-xs mt-1">
                Accuracy: ±{location.accuracy.toFixed(1)} meters
              </p>
            )}
          </div>
        )}

        {/* Nearby Hospitals */}
        {nearbyHospitals.length > 0 && (
          <div className="mb-4">
            <h3 className="text-white font-medium mb-2">🏥 Nearby Hospitals</h3>
            <div className="space-y-2">
              {nearbyHospitals.slice(0, 3).map((hospital) => (
                <div key={hospital.id} className="bg-slate-700/30 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-white text-sm font-medium">{hospital.name}</p>
                      <p className="text-gray-400 text-xs">{hospital.distanceText}</p>
                    </div>
                    <a
                      href={`tel:${hospital.phone}`}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-xs flex items-center space-x-1"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Call</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Nearby Police Stations */}
        {nearbyPoliceStations.length > 0 && (
          <div className="mb-4">
            <h3 className="text-white font-medium mb-2">👮 Nearby Police Stations</h3>
            <div className="space-y-2">
              {nearbyPoliceStations.slice(0, 3).map((station) => (
                <div key={station.id} className="bg-slate-700/30 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-white text-sm font-medium">{station.name}</p>
                      <p className="text-gray-400 text-xs">{station.distanceText}</p>
                    </div>
                    <a
                      href={`tel:${station.phone}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs flex items-center space-x-1"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Call</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex space-x-3">
          <button
            onClick={onSafe}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-medium transition-colors"
          >
            I AM SAFE
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg font-medium transition-colors"
          >
            CLOSE
          </button>
        </div>

        {/* Emergency Services */}
        <div className="mt-4 pt-4 border-t border-slate-600">
          <div className="grid grid-cols-2 gap-2">
            <a
              href="tel:911"
              className="bg-red-600 hover:bg-red-700 text-white py-2 px-3 rounded text-sm text-center font-medium transition-colors"
            >
              🚨 Call 911
            </a>
            <a
              href="tel:112"
              className="bg-orange-600 hover:bg-orange-700 text-white py-2 px-3 rounded text-sm text-center font-medium transition-colors"
            >
              🆘 Call 112
            </a>
              </div>
        </div>
      </div>
    </div>
  );
};

export default EmergencyAlert;