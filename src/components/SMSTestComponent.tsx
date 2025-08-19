import React, { useState, useEffect } from 'react';
import { MessageCircle, Send, CheckCircle, XCircle } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { registerPlugin } from '@capacitor/core';

interface SMSPlugin {
  sendSMS(options: {
    number: string;
    message: string;
  }): Promise<{
    result: {
      method: string;
      value: boolean;
    };
  }>;
}

const SMS = registerPlugin<SMSPlugin>('SMS');

const SMSTestComponent: React.FC = () => {
  const [isNativePlatform, setIsNativePlatform] = useState<boolean>(false);
  const [testPhoneNumber, setTestPhoneNumber] = useState<string>('');
  const [testMessage, setTestMessage] = useState<string>('Test SMS from Smart Emergency Response App');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [lastResult, setLastResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    setIsNativePlatform(Capacitor.isNativePlatform());
  }, []);

  const sendTestSMS = async () => {
    if (!testPhoneNumber.trim()) {
      setLastResult({
        success: false,
        message: 'Please enter a valid phone number'
      });
      return;
    }

    try {
      setIsSending(true);
      setLastResult(null);

      const result = await SMS.sendSMS({
        number: testPhoneNumber,
        message: testMessage
      });

      console.log('SMS Test Result:', result);

      setLastResult({
        success: result.result.value,
        message: result.result.value 
          ? 'SMS sent successfully!' 
          : 'SMS sending failed'
      });

    } catch (error: any) {
      console.error('SMS Test Error:', error);
      setLastResult({
        success: false,
        message: `Error: ${error.message || 'Unknown error'}`
      });
    } finally {
      setIsSending(false);
    }
  };

  if (!isNativePlatform) {
    return (
      <div className="bg-orange-500/20 border border-orange-500 rounded-lg p-4 mb-4">
        <div className="flex items-center mb-2">
          <XCircle className="w-5 h-5 text-orange-400 mr-2" />
          <span className="text-orange-300 font-medium">SMS Test Not Available</span>
        </div>
        <p className="text-orange-200 text-sm">
          This test is only available in the native Android app. 
          Please install the Android version to test SMS functionality.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-blue-500/20 border border-blue-500 rounded-lg p-4 mb-4">
      <div className="flex items-center mb-3">
        <MessageCircle className="w-5 h-5 text-blue-400 mr-2" />
        <span className="text-blue-300 font-medium">SMS Functionality Test</span>
        <span className="ml-2 px-2 py-1 bg-green-600 text-white text-xs rounded-full">
          Native Android
        </span>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-blue-200 text-sm mb-1">
            Test Phone Number:
          </label>
          <input
            type="tel"
            placeholder="+1234567890"
            value={testPhoneNumber}
            onChange={(e) => setTestPhoneNumber(e.target.value)}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm placeholder-gray-400 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-blue-200 text-sm mb-1">
            Test Message:
          </label>
          <textarea
            value={testMessage}
            onChange={(e) => setTestMessage(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm placeholder-gray-400 focus:outline-none focus:border-blue-500 resize-none"
          />
        </div>

        <button
          onClick={sendTestSMS}
          disabled={isSending || !testPhoneNumber.trim()}
          className={`w-full flex items-center justify-center px-4 py-2 rounded-lg font-medium transition-colors ${
            isSending || !testPhoneNumber.trim()
              ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          {isSending ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              Sending Test SMS...
            </>
          ) : (
            <>
              <Send className="w-4 h-4 mr-2" />
              Send Test SMS
            </>
          )}
        </button>

        {lastResult && (
          <div className={`p-3 rounded-lg ${
            lastResult.success 
              ? 'bg-green-500/20 border border-green-500' 
              : 'bg-red-500/20 border border-red-500'
          }`}>
            <div className="flex items-center">
              {lastResult.success ? (
                <CheckCircle className="w-4 h-4 text-green-400 mr-2" />
              ) : (
                <XCircle className="w-4 h-4 text-red-400 mr-2" />
              )}
              <span className={`text-sm ${
                lastResult.success ? 'text-green-300' : 'text-red-300'
              }`}>
                {lastResult.message}
              </span>
            </div>
          </div>
        )}

        <div className="text-blue-200 text-xs space-y-1">
          <p>💡 <strong>Testing Instructions:</strong></p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Enter a valid phone number with country code</li>
            <li>Customize the test message if needed</li>
            <li>Tap "Send Test SMS" to test functionality</li>
            <li>Check your device's SMS app for the received message</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SMSTestComponent; 