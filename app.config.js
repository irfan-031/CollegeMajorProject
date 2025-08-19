// App Configuration - Prevents blank screens and ensures proper setup
const appConfig = {
  // App metadata
  name: 'Smart Emergency Response',
  version: '1.0.0',
  description: 'Emergency response system with real-time location tracking',
  
  // Required files for app to function
  requiredFiles: [
    'src/main.tsx',
    'src/App.tsx',
    'src/index.css',
    'index.html',
    'package.json',
    'vite.config.ts',
    'tailwind.config.js',
    'public/sw.js',
    'public/manifest.json'
  ],
  
  // Required dependencies
  requiredDependencies: [
    'react',
    'react-dom',
    '@capacitor/core',
    '@capacitor/geolocation',
    '@capacitor/device',
    '@capacitor/status-bar',
    'lucide-react'
  ],
  
  // Build configuration
  build: {
    target: 'esnext',
    minify: 'terser',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          capacitor: ['@capacitor/core', '@capacitor/geolocation', '@capacitor/device'],
          icons: ['lucide-react']
        }
      }
    }
  },
  
  // Development server configuration
  devServer: {
    port: 5173,
    host: 'localhost',
    https: false,
    open: true
  },
  
  // Error handling configuration
  errorHandling: {
    showErrorScreen: true,
    logErrors: true,
    retryOnError: true,
    maxRetries: 3
  },
  
  // Performance configuration
  performance: {
    lazyLoad: true,
    preloadCritical: true,
    cacheStrategy: 'stale-while-revalidate'
  },
  
  // PWA configuration
  pwa: {
    enabled: true,
    registerType: 'autoUpdate',
    workboxMode: 'generateSW',
    includeManifestIcons: true,
    includeDirectoryDescription: true
  },
  
  // Capacitor configuration
  capacitor: {
    android: {
      minSdkVersion: 22,
      targetSdkVersion: 33
    },
    ios: {
      deploymentTarget: '13.0'
    }
  }
};

// Validation functions
const validateAppSetup = () => {
  const errors = [];
  
  // Check if all required files exist
  appConfig.requiredFiles.forEach(file => {
    try {
      require.resolve(`./${file}`);
    } catch (error) {
      errors.push(`Missing required file: ${file}`);
    }
  });
  
  // Check package.json dependencies
  try {
    const packageJson = require('./package.json');
    appConfig.requiredDependencies.forEach(dep => {
      if (!packageJson.dependencies[dep] && !packageJson.devDependencies[dep]) {
        errors.push(`Missing required dependency: ${dep}`);
      }
    });
  } catch (error) {
    errors.push('Cannot read package.json');
  }
  
  return errors;
};

// Export configuration
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { appConfig, validateAppSetup };
} else {
  window.appConfig = appConfig;
  window.validateAppSetup = validateAppSetup;
} 