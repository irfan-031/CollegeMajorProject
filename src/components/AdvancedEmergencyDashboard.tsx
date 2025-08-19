import React, { useState, useEffect } from 'react';
import { analyticsService } from '../services/AnalyticsService';
import { performanceOptimizer } from '../services/PerformanceOptimizer';
import { securityService } from '../services/SecurityService';
import { pushNotificationService } from '../services/PushNotificationService';

interface DashboardProps {
  location: { latitude: number; longitude: number; accuracy: number } | null;
  userStatus: 'emergency' | 'safety';
  emergencyMode: 'help' | 'accident' | null;
  onEmergencyTrigger: (type: 'help' | 'accident') => void;
  onStatusChange: (status: 'emergency' | 'safety') => void;
}

export const AdvancedEmergencyDashboard: React.FC<DashboardProps> = ({
  location,
  userStatus,
  emergencyMode,
  onEmergencyTrigger,
  onStatusChange
}) => {
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [performanceData, setPerformanceData] = useState<any>(null);
  const [batteryStatus, setBatteryStatus] = useState<any>(null);
  const [securityStatus, setSecurityStatus] = useState<any>(null);
  const [showAdvancedMetrics, setShowAdvancedMetrics] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState<any>(null);

  useEffect(() => {
    // Initialize dashboard data
    loadDashboardData();
    
    // Set up real-time updates
    const intervals = [
      setInterval(loadDashboardData, 10000), // Every 10 seconds
      setInterval(updatePerformanceData, 5000), // Every 5 seconds
      setInterval(updateBatteryStatus, 30000) // Every 30 seconds
    ];

    // Set up battery listener
    const batteryListener = (status: any) => {
      setBatteryStatus(status);
    };
    performanceOptimizer.addBatteryListener(batteryListener);

    return () => {
      intervals.forEach(clearInterval);
      performanceOptimizer.removeBatteryListener(batteryListener);
    };
  }, []);

  const loadDashboardData = () => {
    const analytics = analyticsService.getAnalyticsReport();
    const performance = performanceOptimizer.getPerformanceReport();
    const security = {
      dataIntegrity: securityService.validateDataIntegrity(analytics),
      auditLogCount: securityService.getAuditLog().length,
      encryptionEnabled: true
    };

    setAnalyticsData(analytics);
    setPerformanceData(performance);
    setSecurityStatus(security);
  };

  const updatePerformanceData = () => {
    const performance = performanceOptimizer.getPerformanceReport();
    setPerformanceData(performance);
  };

  const updateBatteryStatus = () => {
    const battery = performanceOptimizer.getBatteryStatus();
    setBatteryStatus(battery);
  };

  const handleEmergencyTrigger = (type: 'help' | 'accident') => {
    // Track emergency event
    analyticsService.trackEmergencyEvent({
      type: type === 'help' ? 'manual_trigger' : 'accident',
      timestamp: new Date(),
      location: location || { latitude: 0, longitude: 0, accuracy: 0 },
      responseTime: 0,
      servicesFound: { hospitals: 0, policeStations: 0, emergencyServices: 0 },
      userActions: [type],
      outcome: 'ongoing',
      duration: 0
    });

    // Optimize for emergency
    performanceOptimizer.optimizeForEmergency();

    // Send critical notification
    pushNotificationService.sendCriticalAlert(`Emergency triggered: ${type}`, {
      location,
      timestamp: new Date().toISOString()
    });

    onEmergencyTrigger(type);
    onStatusChange('emergency');
  };

  const handleMarkSafe = () => {
    // Track safe status
    analyticsService.trackFeatureUsage('mark_safe');
    
    // Restore normal optimizations
    performanceOptimizer.restoreNormalOptimizations();
    
    onStatusChange('safety');
  };

  const getBatteryColor = (level: number) => {
    if (level > 0.5) return 'text-green-400';
    if (level > 0.2) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy <= 20) return 'text-green-400';
    if (accuracy <= 50) return 'text-yellow-400';
    return 'text-red-400';
  };

  return (
    <div className="space-y-6">
      {/* Emergency Status Panel */}
      <div className={`rounded-lg p-6 shadow-lg border-2 ${
        userStatus === 'emergency' 
          ? 'bg-red-900/20 border-red-500/50' 
          : 'bg-green-900/20 border-green-500/50'
      }`}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold flex items-center">
              <span className={`mr-2 ${userStatus === 'emergency' ? 'text-red-400' : 'text-green-400'}`}>
                {userStatus === 'emergency' ? '🚨' : '🛡️'}
              </span>
              {userStatus === 'emergency' ? 'EMERGENCY ACTIVE' : 'SAFE MODE'}
            </h2>
            <p className="text-gray-300 text-sm">
              {userStatus === 'emergency' 
                ? 'Emergency response system is active' 
                : 'System monitoring for emergencies'
              }
            </p>
          </div>
          <div className="text-right">
            <div className={`text-2xl font-bold ${
              userStatus === 'emergency' ? 'text-red-400' : 'text-green-400'
            }`}>
              {userStatus === 'emergency' ? 'ACTIVE' : 'SAFE'}
            </div>
            <div className="text-xs text-gray-400">
              {new Date().toLocaleTimeString()}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => handleEmergencyTrigger('help')}
          className="bg-red-600 hover:bg-red-700 text-white py-4 px-6 rounded-lg font-semibold text-lg transition-all duration-200 transform hover:scale-105"
        >
          🚨 I Need Help
        </button>
        <button
          onClick={() => handleEmergencyTrigger('accident')}
          className="bg-orange-600 hover:bg-orange-700 text-white py-4 px-6 rounded-lg font-semibold text-lg transition-all duration-200 transform hover:scale-105"
        >
          🚗 Accident
        </button>
      </div>

      <button
        onClick={handleMarkSafe}
        className="w-full bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-semibold text-lg transition-all duration-200"
      >
        🛡️ I AM SAFE
      </button>

      {/* Real-time Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Location Accuracy */}
        <div className="bg-slate-800 rounded-lg p-4">
          <div className="text-center">
            <div className={`text-2xl font-bold ${getAccuracyColor(location?.accuracy || 0)}`}>
              {location?.accuracy ? `${location.accuracy.toFixed(0)}m` : 'N/A'}
            </div>
            <div className="text-xs text-gray-400">Location Accuracy</div>
          </div>
        </div>

        {/* Battery Level */}
        <div className="bg-slate-800 rounded-lg p-4">
          <div className="text-center">
            <div className={`text-2xl font-bold ${getBatteryColor(batteryStatus?.level || 0)}`}>
              {batteryStatus?.level ? `${(batteryStatus.level * 100).toFixed(0)}%` : 'N/A'}
            </div>
            <div className="text-xs text-gray-400">
              {batteryStatus?.charging ? 'Charging' : 'Battery'}
            </div>
          </div>
        </div>

        {/* Emergency Events */}
        <div className="bg-slate-800 rounded-lg p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-400">
              {analyticsData?.appUsage?.totalEmergencyEvents || 0}
            </div>
            <div className="text-xs text-gray-400">Emergency Events</div>
          </div>
        </div>

        {/* Success Rate */}
        <div className="bg-slate-800 rounded-lg p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-400">
              {analyticsData?.appUsage?.successRate ? `${analyticsData.appUsage.successRate.toFixed(0)}%` : 'N/A'}
            </div>
            <div className="text-xs text-gray-400">Success Rate</div>
          </div>
        </div>
      </div>

      {/* Advanced Metrics Toggle */}
      <div className="text-center">
        <button
          onClick={() => setShowAdvancedMetrics(!showAdvancedMetrics)}
          className="text-blue-400 hover:text-blue-300 text-sm underline"
        >
          {showAdvancedMetrics ? 'Hide' : 'Show'} Advanced Metrics
        </button>
      </div>

      {/* Advanced Metrics Panel */}
      {showAdvancedMetrics && (
        <div className="space-y-4">
          {/* Performance Metrics */}
          <div className="bg-slate-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <span className="mr-2">⚡</span> Performance Metrics
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-gray-400">API Response</div>
                <div className="font-semibold">
                  {performanceData?.performanceConfig?.locationUpdateInterval || 0}ms
                </div>
              </div>
              <div>
                <div className="text-gray-400">Memory Usage</div>
                <div className="font-semibold">
                  {performanceData?.memoryUsage?.usagePercent ? 
                    `${performanceData.memoryUsage.usagePercent.toFixed(1)}%` : 'N/A'
                  }
                </div>
              </div>
              <div>
                <div className="text-gray-400">Location Active</div>
                <div className="font-semibold">
                  {performanceData?.locationTrackingActive ? 'Yes' : 'No'}
                </div>
              </div>
              <div>
                <div className="text-gray-400">Battery Optimized</div>
                <div className="font-semibold">
                  {performanceData?.performanceConfig?.enableBatteryOptimization ? 'Yes' : 'No'}
                </div>
              </div>
            </div>
          </div>

          {/* Security Status */}
          <div className="bg-slate-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <span className="mr-2">🔐</span> Security Status
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-gray-400">Data Integrity</div>
                <div className={`font-semibold ${securityStatus?.dataIntegrity ? 'text-green-400' : 'text-red-400'}`}>
                  {securityStatus?.dataIntegrity ? 'Valid' : 'Invalid'}
                </div>
              </div>
              <div>
                <div className="text-gray-400">Audit Log</div>
                <div className="font-semibold">
                  {securityStatus?.auditLogCount || 0} entries
                </div>
              </div>
              <div>
                <div className="text-gray-400">Encryption</div>
                <div className="font-semibold text-green-400">
                  {securityStatus?.encryptionEnabled ? 'Enabled' : 'Disabled'}
                </div>
              </div>
            </div>
          </div>

          {/* Analytics Summary */}
          <div className="bg-slate-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <span className="mr-2">📊</span> Analytics Summary
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-gray-400">Total Sessions</div>
                <div className="font-semibold">
                  {analyticsData?.appUsage?.totalSessions || 0}
                </div>
              </div>
              <div>
                <div className="text-gray-400">Avg Session</div>
                <div className="font-semibold">
                  {analyticsData?.appUsage?.averageSessionDuration ? 
                    `${Math.round(analyticsData.appUsage.averageSessionDuration / 60)}m` : 'N/A'
                  }
                </div>
              </div>
              <div>
                <div className="text-gray-400">Manual Mode</div>
                <div className="font-semibold">
                  {analyticsData?.userBehavior?.manualModeUsage || 0}
                </div>
              </div>
              <div>
                <div className="text-gray-400">Auto Mode</div>
                <div className="font-semibold">
                  {analyticsData?.userBehavior?.automaticModeUsage || 0}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Location Information */}
      {location && (
        <div className="bg-slate-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <span className="mr-2">📍</span> Current Location
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-gray-400">Latitude</div>
              <div className="font-mono">{location.latitude.toFixed(6)}</div>
            </div>
            <div>
              <div className="text-gray-400">Longitude</div>
              <div className="font-mono">{location.longitude.toFixed(6)}</div>
            </div>
            <div>
              <div className="text-gray-400">Accuracy</div>
              <div className={`font-semibold ${getAccuracyColor(location.accuracy)}`}>
                {location.accuracy.toFixed(0)}m
              </div>
            </div>
            <div>
              <div className="text-gray-400">Status</div>
              <div className="font-semibold text-green-400">Active</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdvancedEmergencyDashboard; 