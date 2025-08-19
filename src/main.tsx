import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import LoadingFallback from './components/LoadingFallback.tsx';
import './index.css';

// Enhanced error boundary to prevent blank screens
class GlobalErrorBoundary {
  static handleError(error: Error, errorInfo: any) {
    console.error('App Error:', error, errorInfo);
    
    // Show user-friendly error message
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: #1e293b;
      color: white;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
      font-family: Arial, sans-serif;
      z-index: 9999;
    `;
    errorDiv.innerHTML = `
      <h1 style="color: #ef4444; margin-bottom: 20px;">⚠️ App Error</h1>
      <p style="margin-bottom: 15px; text-align: center;">
        The app encountered an error. Please refresh the page or check your internet connection.
      </p>
      <button onclick="window.location.reload()" style="
        background: #3b82f6;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 5px;
        cursor: pointer;
        font-size: 16px;
      ">Refresh App</button>
    `;
    document.body.appendChild(errorDiv);
  }
}

// Global error handler
window.addEventListener('error', (event) => {
  GlobalErrorBoundary.handleError(event.error, { lineno: event.lineno, filename: event.filename });
});

window.addEventListener('unhandledrejection', (event) => {
  GlobalErrorBoundary.handleError(new Error(event.reason), { type: 'unhandledrejection' });
});

// Check if root element exists
const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found. Check if index.html has <div id="root"></div>');
}

// Enhanced rendering with better error handling
try {
  const root = createRoot(rootElement);
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>
  );
} catch (error) {
  GlobalErrorBoundary.handleError(error as Error, { type: 'render_error' });
}
