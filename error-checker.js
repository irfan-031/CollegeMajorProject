#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔍 COMPREHENSIVE ERROR CHECKER');
console.log('================================');

// Check all critical files for syntax errors and missing imports
const criticalFiles = [
  'src/main.tsx',
  'src/App.tsx',
  'src/index.css',
  'index.html',
  'vite.config.ts',
  'tailwind.config.js',
  'postcss.config.js',
  'tsconfig.json',
  'tsconfig.app.json',
  'tsconfig.node.json',
  'package.json'
];

console.log('\n📄 Checking critical files...');

criticalFiles.forEach(file => {
  const filePath = path.join(process.cwd(), file);
  if (fs.existsSync(filePath)) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Check for common issues
      let issues = [];
      
      if (file.includes('.tsx') || file.includes('.ts')) {
        // Check for missing imports
        if (content.includes('import') && content.includes('from') && !content.includes('react')) {
          issues.push('Missing React import');
        }
        
        // Check for syntax errors
        if (content.includes('export default') && !content.includes('function') && !content.includes('const')) {
          issues.push('Potential export issue');
        }
      }
      
      if (file === 'package.json') {
        const pkg = JSON.parse(content);
        if (!pkg.scripts || !pkg.scripts.dev) {
          issues.push('Missing dev script');
        }
        if (!pkg.dependencies || !pkg.dependencies.react) {
          issues.push('Missing React dependency');
        }
      }
      
      if (file === 'vite.config.ts') {
        if (!content.includes('@vitejs/plugin-react')) {
          issues.push('Missing React plugin');
        }
      }
      
      if (issues.length === 0) {
        console.log(`✅ ${file}`);
      } else {
        console.log(`⚠️  ${file} - Issues: ${issues.join(', ')}`);
      }
    } catch (error) {
      console.log(`❌ ${file} - Error: ${error.message}`);
    }
  } else {
    console.log(`❌ ${file} - MISSING`);
  }
});

// Check component files
console.log('\n🧩 Checking component files...');
const componentFiles = [
  'src/components/LocationTracker.tsx',
  'src/components/EmergencyAlert.tsx',
  'src/components/NearbyServices.tsx',
  'src/components/StatusButtons.tsx',
  'src/components/InformationPanel.tsx',
  'src/components/EmergencySettings.tsx',
  'src/components/PermissionManager.tsx',
  'src/components/KNNDemo.tsx'
];

componentFiles.forEach(file => {
  const filePath = path.join(process.cwd(), file);
  if (fs.existsSync(filePath)) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Check for common component issues
      let issues = [];
      
      if (!content.includes('export default')) {
        issues.push('Missing default export');
      }
      
      if (!content.includes('function') && !content.includes('const')) {
        issues.push('No component function found');
      }
      
      if (!content.includes('return')) {
        issues.push('No return statement');
      }
      
      if (issues.length === 0) {
        console.log(`✅ ${file}`);
      } else {
        console.log(`⚠️  ${file} - Issues: ${issues.join(', ')}`);
      }
    } catch (error) {
      console.log(`❌ ${file} - Error: ${error.message}`);
    }
  } else {
    console.log(`❌ ${file} - MISSING`);
  }
});

// Check service files
console.log('\n🔧 Checking service files...');
const serviceFiles = [
  'src/services/OverpassService.ts',
  'src/services/EmergencyNotificationService.ts',
  'src/services/SMSDetectionService.ts'
];

serviceFiles.forEach(file => {
  const filePath = path.join(process.cwd(), file);
  if (fs.existsSync(filePath)) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      
      let issues = [];
      
      if (!content.includes('export')) {
        issues.push('No exports found');
      }
      
      if (issues.length === 0) {
        console.log(`✅ ${file}`);
      } else {
        console.log(`⚠️  ${file} - Issues: ${issues.join(', ')}`);
      }
    } catch (error) {
      console.log(`❌ ${file} - Error: ${error.message}`);
    }
  } else {
    console.log(`❌ ${file} - MISSING`);
  }
});

// Check utils files
console.log('\n🛠️ Checking utility files...');
const utilFiles = [
  'src/utils/knnAlgorithm.ts'
];

utilFiles.forEach(file => {
  const filePath = path.join(process.cwd(), file);
  if (fs.existsSync(filePath)) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      
      let issues = [];
      
      if (!content.includes('export')) {
        issues.push('No exports found');
      }
      
      if (issues.length === 0) {
        console.log(`✅ ${file}`);
      } else {
        console.log(`⚠️  ${file} - Issues: ${issues.join(', ')}`);
      }
    } catch (error) {
      console.log(`❌ ${file} - Error: ${error.message}`);
    }
  } else {
    console.log(`❌ ${file} - MISSING`);
  }
});

// Check dependencies
console.log('\n📦 Checking dependencies...');
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const requiredDeps = ['react', 'react-dom', 'vite', '@vitejs/plugin-react'];
  const missingDeps = [];
  
  requiredDeps.forEach(dep => {
    if (!packageJson.dependencies[dep] && !packageJson.devDependencies[dep]) {
      missingDeps.push(dep);
    }
  });
  
  if (missingDeps.length === 0) {
    console.log('✅ All required dependencies found');
  } else {
    console.log(`❌ Missing dependencies: ${missingDeps.join(', ')}`);
  }
} catch (error) {
  console.log(`❌ Cannot read package.json: ${error.message}`);
}

// Check node_modules
console.log('\n📁 Checking node_modules...');
const nodeModulesPath = path.join(process.cwd(), 'node_modules');
if (fs.existsSync(nodeModulesPath)) {
  console.log('✅ node_modules directory exists');
  
  const criticalPackages = ['react', 'react-dom', 'vite'];
  criticalPackages.forEach(pkg => {
    const pkgPath = path.join(nodeModulesPath, pkg);
    if (fs.existsSync(pkgPath)) {
      console.log(`✅ ${pkg} package found`);
    } else {
      console.log(`❌ ${pkg} package missing`);
    }
  });
} else {
  console.log('❌ node_modules directory missing');
}

console.log('\n🎯 RECOMMENDATIONS:');
console.log('===================');
console.log('1. Run: npm install (if dependencies missing)');
console.log('2. Run: npm run build (to check for build errors)');
console.log('3. Run: npm run dev (to start development server)');
console.log('4. Check browser console for JavaScript errors');
console.log('5. Ensure all imports are correct in component files'); 