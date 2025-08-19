#!/usr/bin/env node

// Startup Check Script - Validates app setup and prevents blank screens
const fs = require('fs');
const path = require('path');

console.log('🔍 Smart Emergency Response - Startup Check');
console.log('==========================================');

// Check critical files
const criticalFiles = [
  'src/main.tsx',
  'src/App.tsx',
  'src/index.css',
  'index.html',
  'package.json',
  'vite.config.ts',
  'tailwind.config.js',
  'public/sw.js',
  'public/manifest.json'
];

let allFilesExist = true;
console.log('\n📁 Checking critical files...');

criticalFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - MISSING`);
    allFilesExist = false;
  }
});

// Check package.json dependencies
console.log('\n📦 Checking dependencies...');
try {
  const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
  const requiredDeps = [
    'react',
    'react-dom',
    '@capacitor/core',
    '@capacitor/geolocation',
    '@capacitor/device',
    '@capacitor/status-bar',
    'lucide-react'
  ];
  
  const missingDeps = [];
  requiredDeps.forEach(dep => {
    if (!packageJson.dependencies[dep] && !packageJson.devDependencies[dep]) {
      missingDeps.push(dep);
    }
  });
  
  if (missingDeps.length === 0) {
    console.log('✅ All required dependencies found');
  } else {
    console.log('❌ Missing dependencies:', missingDeps.join(', '));
    allFilesExist = false;
  }
} catch (error) {
  console.log('❌ Cannot read package.json');
  allFilesExist = false;
}

// Check build configuration
console.log('\n⚙️ Checking build configuration...');
try {
  const viteConfig = fs.readFileSync(path.join(__dirname, 'vite.config.ts'), 'utf8');
  if (viteConfig.includes('@vitejs/plugin-react') && viteConfig.includes('vite-plugin-pwa')) {
    console.log('✅ Vite configuration looks good');
  } else {
    console.log('⚠️ Vite configuration may need updates');
  }
} catch (error) {
  console.log('❌ Cannot read vite.config.ts');
  allFilesExist = false;
}

// Check TypeScript configuration
console.log('\n🔧 Checking TypeScript configuration...');
try {
  const tsConfig = JSON.parse(fs.readFileSync(path.join(__dirname, 'tsconfig.app.json'), 'utf8'));
  if (tsConfig.compilerOptions && tsConfig.compilerOptions.jsx === 'react-jsx') {
    console.log('✅ TypeScript configuration looks good');
  } else {
    console.log('⚠️ TypeScript configuration may need updates');
  }
} catch (error) {
  console.log('❌ Cannot read tsconfig.app.json');
  allFilesExist = false;
}

// Check Capacitor configuration
console.log('\n📱 Checking Capacitor configuration...');
try {
  const capacitorConfig = fs.readFileSync(path.join(__dirname, 'capacitor.config.ts'), 'utf8');
  if (capacitorConfig.includes('@capacitor/cli') && capacitorConfig.includes('smartemergencyresponse')) {
    console.log('✅ Capacitor configuration looks good');
  } else {
    console.log('⚠️ Capacitor configuration may need updates');
  }
} catch (error) {
  console.log('❌ Cannot read capacitor.config.ts');
  allFilesExist = false;
}

// Check for common issues
console.log('\n🔍 Checking for common issues...');

// Check if node_modules exists
if (fs.existsSync(path.join(__dirname, 'node_modules'))) {
  console.log('✅ node_modules directory exists');
} else {
  console.log('❌ node_modules directory missing - run npm install');
  allFilesExist = false;
}

// Check if dist directory exists (for production)
if (fs.existsSync(path.join(__dirname, 'dist'))) {
  console.log('✅ dist directory exists (production build)');
} else {
  console.log('ℹ️ dist directory not found (development mode)');
}

// Final result
console.log('\n📊 Startup Check Results');
console.log('========================');

if (allFilesExist) {
  console.log('✅ All checks passed! App should start successfully.');
  console.log('\n🚀 To start the app:');
  console.log('   npm run dev     # Development mode');
  console.log('   npm run build   # Production build');
  console.log('   npx cap run android  # Android app');
  console.log('   npx cap run ios      # iOS app');
} else {
  console.log('❌ Some checks failed. Please fix the issues above.');
  console.log('\n🔧 Common fixes:');
  console.log('   npm install     # Install dependencies');
  console.log('   npm run build   # Build the app');
  console.log('   npx cap sync    # Sync with native platforms');
}

console.log('\n📝 For more help, check the documentation or run:');
console.log('   npm run dev -- --help');
console.log('   npx cap --help'); 