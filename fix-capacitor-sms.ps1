# Fix capacitor-sms dependency issue
$buildGradlePath = "node_modules\capacitor-sms\android\capacitor-sms\build.gradle"

Write-Host "Fixing capacitor-sms dependency issue..."

# Read the current content
$content = Get-Content $buildGradlePath -Raw

# Replace the old dependency with the new one
$content = $content -replace "implementation 'ionic-team:capacitor-android:1\+'", "implementation 'com.capacitorjs:core:7.0.0'"

# Write the updated content back
Set-Content $buildGradlePath $content

Write-Host "✅ Fixed capacitor-sms dependency!"
Write-Host "Now try building the APK again in Android Studio." 