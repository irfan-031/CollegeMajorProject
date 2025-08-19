# Fix missing AndroidX dependencies in capacitor-sms plugin
$buildGradlePath = "node_modules\capacitor-sms\android\capacitor-sms\build.gradle"

Write-Host "Adding missing AndroidX dependencies..."

# Read the current content
$content = Get-Content $buildGradlePath -Raw

# Add the missing AndroidX dependencies
$content = $content -replace "dependencies \{", "dependencies {
    implementation 'androidx.core:core:1.12.0'
    implementation 'androidx.appcompat:appcompat:1.6.1'
    implementation 'androidx.activity:activity:1.8.2'"

# Write the updated content back
Set-Content $buildGradlePath $content

Write-Host "✅ Added AndroidX dependencies!"
Write-Host "Now try building the APK again in Android Studio." 