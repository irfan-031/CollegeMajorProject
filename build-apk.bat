@echo off
echo Building Smart Emergency Response APK...
echo.

echo Step 1: Building web assets...
npm run build
if %errorlevel% neq 0 (
    echo Error: Build failed!
    pause
    exit /b 1
)

echo.
echo Step 2: Syncing with Android project...
npx cap sync android
if %errorlevel% neq 0 (
    echo Error: Sync failed!
    pause
    exit /b 1
)

echo.
echo Step 3: Building Android APK...
cd android
call gradlew assembleDebug
if %errorlevel% neq 0 (
    echo Error: APK build failed!
    pause
    exit /b 1
)

echo.
echo ✅ APK Build Complete!
echo.
echo 📱 APK Location: android\app\build\outputs\apk\debug\app-debug.apk
echo.
echo 📋 Instructions:
echo 1. Copy the APK to your phone
echo 2. Enable "Install from Unknown Sources" in your phone settings
echo 3. Install the APK on your phone
echo 4. Grant location and SMS permissions when prompted
echo.
pause 