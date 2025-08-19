import React from 'react';
import { AlertTriangle, Shield, Activity } from 'lucide-react';

interface StatusButtonsProps {
  onStatusChange?: (status: 'emergency' | 'safety') => void;
  currentStatus?: 'emergency' | 'safety';
}

const StatusButtons: React.FC<StatusButtonsProps> = ({ 
  onStatusChange, 
  currentStatus = 'safety' 
}) => {
  const handleStatusChange = (newStatus: 'emergency' | 'safety') => {
    onStatusChange?.(newStatus);
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 mb-6 border border-slate-700">
      <div className="flex items-center justify-center mb-4">
        <Activity className="w-5 h-5 text-blue-400 mr-2" />
        <span className="text-white font-medium">Emergency Status</span>
      </div>

      <div className="flex space-x-3">
        {/* Safety Button */}
        <button
          onClick={() => handleStatusChange('safety')}
          className={`flex-1 flex items-center justify-center px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
            currentStatus === 'safety'
              ? 'bg-green-600 text-white shadow-lg shadow-green-600/25'
              : 'bg-slate-700 hover:bg-slate-600 text-gray-300'
          }`}
        >
          <Shield className={`w-4 h-4 mr-2 ${currentStatus === 'safety' ? 'text-green-200' : 'text-gray-400'}`} />
          Safe
        </button>

        {/* Emergency Button */}
        <button
          onClick={() => handleStatusChange('emergency')}
          className={`flex-1 flex items-center justify-center px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
            currentStatus === 'emergency'
              ? 'bg-red-600 text-white shadow-lg shadow-red-600/25 animate-pulse'
              : 'bg-slate-700 hover:bg-slate-600 text-gray-300'
          }`}
        >
          <AlertTriangle className={`w-4 h-4 mr-2 ${currentStatus === 'emergency' ? 'text-red-200' : 'text-gray-400'}`} />
          Emergency
        </button>
      </div>

      {/* Status Indicator */}
      <div className="mt-4 flex items-center justify-center">
        <div className={`flex items-center px-3 py-2 rounded-full text-sm font-medium ${
          currentStatus === 'safety' 
            ? 'bg-green-500/20 text-green-300 border border-green-500/30' 
            : 'bg-red-500/20 text-red-300 border border-red-500/30'
        }`}>
          <div className={`w-2 h-2 rounded-full mr-2 ${
            currentStatus === 'safety' ? 'bg-green-400 animate-pulse' : 'bg-red-400 animate-pulse'
          }`}></div>
          {currentStatus === 'safety' ? 'You are currently SAFE' : 'EMERGENCY MODE ACTIVE'}
        </div>
      </div>

      {/* Status Description */}
      <div className="mt-3 text-center">
        <p className={`text-xs ${
          currentStatus === 'safety' ? 'text-green-300' : 'text-red-300'
        }`}>
          {currentStatus === 'safety' 
            ? '✅ Your location is being tracked for safety monitoring'
            : '🚨 Emergency services will be notified of your location'
          }
        </p>
      </div>
    </div>
  );
};

export default StatusButtons;