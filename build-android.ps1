# Android Build Script for Smart Emergency Response App
Write-Host "🚀 Building Smart Emergency Response App for Android..." -ForegroundColor Green

# Step 1: Build web assets
Write-Host "📦 Step 1: Building web assets..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Build failed!" -ForegroundColor Red
    pause
    exit 1
}

# Step 2: Sync with Android
Write-Host "📱 Step 2: Syncing with Android project..." -ForegroundColor Yellow
npx cap sync android
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Sync failed!" -ForegroundColor Red
    pause
    exit 1
}

# Step 3: Open Android Studio
Write-Host "🔧 Step 3: Opening Android Studio..." -ForegroundColor Yellow
npx cap open android

Write-Host "✅ Build process completed!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Next Steps:" -ForegroundColor Cyan
Write-Host "1. Wait for Android Studio to load the project" -ForegroundColor White
Write-Host "2. Click Build → Build Bundle(s) / APK(s) → Build APK(s)" -ForegroundColor White
Write-Host "3. Find your APK at: android\app\build\outputs\apk\debug\app-debug.apk" -ForegroundColor White
Write-Host "4. Copy APK to your phone and install it" -ForegroundColor White
Write-Host "5. Grant location and SMS permissions when prompted" -ForegroundColor White
Write-Host ""
Write-Host "🎯 Your app is ready to sync to Android!" -ForegroundColor Green
pause 