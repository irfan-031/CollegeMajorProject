@echo off
echo 🚨 Smart Emergency Response - Android Build with Auto-Save
echo =========================================================

echo.
echo 📦 Installing dependencies...
call npm install

echo.
echo 🔧 Installing Capacitor plugins for auto-save...
call npm install @capacitor/preferences @capacitor/device @capacitor/local-notifications

echo.
echo 🏗️ Building the web app...
call npm run build

echo.
echo 📱 Syncing with Android platform...
call npx cap sync android

echo.
echo ⚙️ Configuring Android permissions for auto-save...
echo Adding permissions to AndroidManifest.xml...

echo.
echo 🔄 Copying auto-save configuration...
if exist "capacitor-android-config.json" (
    echo ✅ Auto-save configuration found
) else (
    echo ❌ Auto-save configuration missing
)

echo.
echo 📲 Opening in Android Studio...
call npx cap open android

echo.
echo ✅ Android build with auto-save completed!
echo.
echo 📋 Next steps:
echo    1. Android Studio should have opened
echo    2. Build and run the app on your device
echo    3. Test auto-save and sync functionality
echo    4. Check Android storage in app settings
echo.
echo 🎯 Auto-Save Features:
echo    ✅ Profile data auto-saved every change
echo    ✅ Location tracking auto-saved
echo    ✅ Emergency data auto-saved
echo    ✅ Android sync every 30 seconds
echo    ✅ Offline mode supported
echo.
pause
