import React, { useState, useEffect } from 'react';
import { AlertTriangle, Bell, Shield, Phone, MessageCircle } from 'lucide-react';
import { Capacitor } from '@capacitor/core';

interface EmergencyTriggerProps {
  onEmergencyTriggered: (triggered: boolean) => void;
  isEmergencyActive: boolean;
}

const EmergencyTrigger: React.FC<EmergencyTriggerProps> = ({
  onEmergencyTriggered,
  isEmergencyActive,
}) => {
  const [isNativePlatform, setIsNativePlatform] = useState<boolean>(false);
  const [emergencyMessage, setEmergencyMessage] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [lastTriggerTime, setLastTriggerTime] = useState<Date | null>(null);

  useEffect(() => {
    setIsNativePlatform(Capacitor.isNativePlatform());
  }, []);

  // Emergency keywords that will trigger the response
  const emergencyKeywords = [
    'emergency', 'help', 'sos', 'urgent', 'danger', 'accident', 'injury',
    'hospital', 'ambulance', 'police', 'fire', 'bleeding', 'unconscious',
    'heart attack', 'stroke', 'broken', 'fracture', 'wound', 'pain'
  ];

  // Function to detect emergency keywords in message
  const detectEmergencyKeywords = (message: string): boolean => {
    const lowerMessage = message.toLowerCase();
    return emergencyKeywords.some(keyword => lowerMessage.includes(keyword));
  };

  // Function to trigger emergency response
  const triggerEmergencyResponse = () => {
    if (isEmergencyActive) {
      console.log('Emergency response already active, ignoring duplicate trigger');
      return;
    }

    console.log('🚨 EMERGENCY TRIGGERED!');
    setLastTriggerTime(new Date());
    onEmergencyTriggered(true);
    
    // Reset after 30 seconds to allow for new emergency
    setTimeout(() => {
      onEmergencyTriggered(false);
    }, 30000);
  };

  // Function to handle emergency message input
  const handleEmergencyMessage = (message: string) => {
    setEmergencyMessage(message);
    
    if (detectEmergencyKeywords(message)) {
      console.log('🚨 Emergency keywords detected in message!');
      triggerEmergencyResponse();
    }
  };

  // Function to manually trigger emergency (for testing)
  const manualEmergencyTrigger = () => {
    console.log('🚨 Manual emergency trigger activated');
    triggerEmergencyResponse();
  };

  // Function to simulate incoming emergency message
  const simulateEmergencyMessage = () => {
    const emergencyMessages = [
      'I need emergency help immediately!',
      'SOS - I am injured and need assistance',
      'Emergency: Accident occurred, need ambulance',
      'URGENT: Heart attack symptoms, need help',
      'Emergency situation - bleeding and unconscious'
    ];
    
    const randomMessage = emergencyMessages[Math.floor(Math.random() * emergencyMessages.length)];
    handleEmergencyMessage(randomMessage);
    setEmergencyMessage(randomMessage);
  };

  if (!isNativePlatform) {
    return (
      <div className="bg-orange-500/20 border border-orange-500 rounded-lg p-4 mb-4">
        <div className="flex items-center mb-2">
          <AlertTriangle className="w-5 h-5 text-orange-400 mr-2" />
          <span className="text-orange-300 font-medium">Emergency Trigger Not Available</span>
        </div>
        <p className="text-orange-200 text-sm">
          Emergency response system is only available in the native Android app.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-red-500/20 border border-red-500 rounded-lg p-4 mb-4">
      <div className="flex items-center mb-3">
        <AlertTriangle className="w-5 h-5 text-red-400 mr-2" />
        <span className="text-red-300 font-medium">Emergency Response System</span>
        <span className="ml-2 px-2 py-1 bg-green-600 text-white text-xs rounded-full">
          Active
        </span>
      </div>

      <div className="space-y-3">
        {/* Emergency Status */}
        {isEmergencyActive && (
          <div className="bg-red-600/30 border border-red-500 rounded-lg p-3">
            <div className="flex items-center">
              <Bell className="w-4 h-4 text-red-400 mr-2 animate-pulse" />
              <span className="text-red-300 font-medium">🚨 Emergency Response Active</span>
            </div>
            <p className="text-red-200 text-xs mt-1">
              Sending automatic alerts to emergency contacts and nearby services...
            </p>
            {lastTriggerTime && (
              <p className="text-red-200 text-xs mt-1">
                Triggered: {lastTriggerTime.toLocaleTimeString()}
              </p>
            )}
          </div>
        )}

        {/* Emergency Message Input */}
        <div>
          <label className="block text-red-200 text-sm mb-1">
            Emergency Message Detection:
          </label>
          <textarea
            value={emergencyMessage}
            onChange={(e) => handleEmergencyMessage(e.target.value)}
            placeholder="Type or paste emergency message here to test automatic detection..."
            rows={3}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm placeholder-gray-400 focus:outline-none focus:border-red-500 resize-none"
          />
        </div>

        {/* Emergency Keywords */}
        <div className="bg-slate-700/30 rounded-lg p-3">
          <p className="text-red-200 text-xs font-medium mb-2">Emergency Keywords:</p>
          <div className="flex flex-wrap gap-1">
            {emergencyKeywords.slice(0, 10).map((keyword, index) => (
              <span key={index} className="px-2 py-1 bg-red-600/30 text-red-200 text-xs rounded">
                {keyword}
              </span>
            ))}
            <span className="px-2 py-1 bg-gray-600 text-gray-300 text-xs rounded">
              +{emergencyKeywords.length - 10} more
            </span>
          </div>
        </div>

        {/* Test Buttons */}
        <div className="space-y-2">
          <button
            onClick={simulateEmergencyMessage}
            disabled={isEmergencyActive}
            className={`w-full flex items-center justify-center px-4 py-2 rounded-lg font-medium transition-colors ${
              isEmergencyActive
                ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                : 'bg-red-600 hover:bg-red-700 text-white'
            }`}
          >
            <MessageCircle className="w-4 h-4 mr-2" />
            Simulate Emergency Message
          </button>

          <button
            onClick={manualEmergencyTrigger}
            disabled={isEmergencyActive}
            className={`w-full flex items-center justify-center px-4 py-2 rounded-lg font-medium transition-colors ${
              isEmergencyActive
                ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                : 'bg-orange-600 hover:bg-orange-700 text-white'
            }`}
          >
            <AlertTriangle className="w-4 h-4 mr-2" />
            Manual Emergency Trigger
          </button>
        </div>

        {/* System Information */}
        <div className="text-red-200 text-xs space-y-1">
          <p>💡 <strong>How it works:</strong></p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>System automatically detects emergency keywords in messages</li>
            <li>When triggered, sends alerts to Venkat and Kedar</li>
            <li>Finds nearby hospitals and police stations automatically</li>
            <li>Sends location data with emergency message</li>
            <li>All processes happen automatically without user interaction</li>
          </ul>
        </div>

        {/* Emergency Contacts */}
        <div className="bg-purple-500/20 border border-purple-500 rounded-lg p-3">
          <p className="text-purple-300 text-xs font-medium mb-1">📞 Emergency Contacts:</p>
          <div className="text-purple-200 text-xs space-y-1">
            <div className="flex justify-between">
              <span>Venkat</span>
              <span>+917995473820</span>
            </div>
            <div className="flex justify-between">
              <span>Kedar</span>
              <span>+917036306469</span>
            </div>
          </div>
        </div>

        {/* System Status */}
        <div className="bg-green-500/20 border border-green-500 rounded-lg p-3">
          <p className="text-green-300 text-xs font-medium mb-1">✅ System Status:</p>
          <div className="text-green-200 text-xs space-y-1">
            <div className="flex justify-between">
              <span>Emergency Detection</span>
              <span className="text-green-400">Active</span>
            </div>
            <div className="flex justify-between">
              <span>Location Tracking</span>
              <span className="text-green-400">Live</span>
            </div>
            <div className="flex justify-between">
              <span>SMS Capability</span>
              <span className="text-green-400">Ready</span>
            </div>
            <div className="flex justify-between">
              <span>Emergency Services</span>
              <span className="text-green-400">Auto-Detect</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmergencyTrigger; 