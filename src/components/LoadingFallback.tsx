import React from 'react';

interface LoadingFallbackProps {
  message?: string;
  timeout?: number;
  onTimeout?: () => void;
}

const LoadingFallback: React.FC<LoadingFallbackProps> = ({ 
  message = "Initializing application...", 
  timeout = 10000,
  onTimeout 
}) => {
  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (onTimeout) {
        onTimeout();
      }
    }, timeout);

    return () => clearTimeout(timer);
  }, [timeout, onTimeout]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
      <div className="text-center text-white">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-400 mx-auto mb-4"></div>
        <h2 className="text-xl font-bold mb-2">Smart Emergency Response</h2>
        <p className="text-gray-300">{message}</p>
        <div className="mt-4 text-sm text-gray-400">
          <p>If this takes too long, try refreshing the page</p>
        </div>
      </div>
    </div>
  );
};

export default LoadingFallback; 