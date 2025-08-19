# 🔧 Troubleshooting Guide - Smart Emergency Response App

## 🚨 Common Issues and Solutions

### **Blank Screen Issues**

#### **1. App Shows Blank Screen**
**Symptoms:** White/blank screen, no content loads
**Solutions:**
```bash
# Check if all dependencies are installed
npm install

# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install

# Run startup check
npm run check

# Start development server
npm run dev
```

#### **2. Build Errors**
**Symptoms:** Build fails, TypeScript errors
**Solutions:**
```bash
# Check TypeScript configuration
npm run check

# Fix TypeScript errors
npx tsc --noEmit

# Clean build
rm -rf dist
npm run build
```

#### **3. Capacitor Issues**
**Symptoms:** Native features not working, app crashes
**Solutions:**
```bash
# Sync Capacitor
npx cap sync

# Update Capacitor
npm install @capacitor/core@latest

# Rebuild native projects
npx cap build android
npx cap build ios
```

### **Development Environment Issues**

#### **1. Node.js Version Issues**
**Required:** Node.js >= 16.0.0
**Check:** `node --version`
**Fix:** Update Node.js from [nodejs.org](https://nodejs.org/)

#### **2. Package Manager Issues**
**Symptoms:** npm/yarn errors, missing dependencies
**Solutions:**
```bash
# Clear npm cache
npm cache clean --force

# Clear yarn cache
yarn cache clean

# Reinstall dependencies
rm -rf node_modules
npm install
```

#### **3. Port Conflicts**
**Symptoms:** "Port 5173 is already in use"
**Solutions:**
```bash
# Kill process on port 5173
npx kill-port 5173

# Or use different port
npm run dev -- --port 3000
```

### **Runtime Issues**

#### **1. Permission Errors**
**Symptoms:** Location/notification permissions not working
**Solutions:**
- Check browser permissions
- Clear browser cache
- Test in incognito mode
- Check device settings (mobile)

#### **2. API Errors**
**Symptoms:** "Failed to fetch live data"
**Solutions:**
- Check internet connection
- Verify Overpass API availability
- Check console for specific errors
- Try fallback data mode

#### **3. Service Worker Issues**
**Symptoms:** PWA features not working
**Solutions:**
```bash
# Clear service worker
navigator.serviceWorker.getRegistrations().then(registrations => {
  registrations.forEach(registration => registration.unregister());
});

# Or clear browser cache
# Chrome: Settings > Privacy > Clear browsing data
```

### **Mobile App Issues**

#### **1. Android Build Issues**
**Symptoms:** APK build fails, app crashes
**Solutions:**
```bash
# Check Android SDK
npx cap doctor android

# Update Android project
npx cap sync android

# Clean Android build
cd android
./gradlew clean
cd ..

# Rebuild
npx cap build android
```

#### **2. iOS Build Issues**
**Symptoms:** iOS build fails, simulator issues
**Solutions:**
```bash
# Check iOS setup
npx cap doctor ios

# Update iOS project
npx cap sync ios

# Open in Xcode
npx cap open ios
```

### **Performance Issues**

#### **1. Slow Loading**
**Symptoms:** App takes long to load
**Solutions:**
- Check network connection
- Clear browser cache
- Disable browser extensions
- Check device memory

#### **2. Memory Issues**
**Symptoms:** App crashes, slow performance
**Solutions:**
- Close other apps
- Restart device
- Check available memory
- Update device OS

### **Debugging Tools**

#### **1. Browser Developer Tools**
```javascript
// Check for errors
console.error('Debug info:', error);

// Check app state
console.log('App state:', state);

// Check network requests
// Open Network tab in DevTools
```

#### **2. Mobile Debugging**
```bash
# Android debugging
adb logcat

# iOS debugging
# Use Xcode console
```

#### **3. Capacitor Debugging**
```bash
# Check Capacitor status
npx cap doctor

# List plugins
npx cap ls

# Check platform status
npx cap status
```

### **Prevention Checklist**

#### **Before Starting Development:**
- [ ] Node.js >= 16.0.0 installed
- [ ] All dependencies installed (`npm install`)
- [ ] Startup check passes (`npm run check`)
- [ ] No TypeScript errors (`npx tsc --noEmit`)
- [ ] Capacitor properly configured (`npx cap doctor`)

#### **Before Building:**
- [ ] All tests pass
- [ ] No console errors
- [ ] PWA features working
- [ ] Native features tested
- [ ] Performance acceptable

#### **Before Deployment:**
- [ ] Production build successful
- [ ] All assets loading correctly
- [ ] Service worker registered
- [ ] Offline functionality working
- [ ] Cross-browser compatibility

### **Emergency Recovery**

#### **If App Completely Broken:**
```bash
# 1. Backup current state
git stash

# 2. Clean everything
rm -rf node_modules dist android ios

# 3. Fresh install
npm install

# 4. Rebuild everything
npm run build
npx cap sync

# 5. Test
npm run dev
```

#### **If Native App Broken:**
```bash
# 1. Remove native projects
rm -rf android ios

# 2. Recreate native projects
npx cap add android
npx cap add ios

# 3. Sync and build
npx cap sync
npx cap build android
npx cap build ios
```

### **Contact Support**

If issues persist:
1. Check this troubleshooting guide
2. Search existing issues
3. Create new issue with:
   - Error messages
   - Steps to reproduce
   - Device/browser info
   - Console logs

### **Useful Commands**

```bash
# Development
npm run dev          # Start dev server
npm run check        # Run startup check
npm run validate     # Full validation

# Building
npm run build        # Production build
npm run preview      # Preview build

# Mobile
npm run android      # Build and run Android
npm run ios          # Build and run iOS
npm run sync         # Sync with native platforms

# Debugging
npm run check        # Check setup
npx cap doctor       # Check Capacitor
npx tsc --noEmit     # Check TypeScript
```

This guide should resolve most issues. If problems persist, check the console for specific error messages and refer to the appropriate section above. 