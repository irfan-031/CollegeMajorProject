# Fix AndroidManifest.xml by removing deprecated package attribute
$manifestPath = "node_modules\capacitor-sms\android\capacitor-sms\src\main\AndroidManifest.xml"

Write-Host "Fixing AndroidManifest.xml by removing deprecated package attribute..."

# Read the current content
$content = Get-Content $manifestPath -Raw

# Remove the package attribute from the manifest tag
$content = $content -replace 'package="com\.adrbrpa\.sms\.plugin\.capacitorsms"', ''

# Write the updated content back
Set-Content $manifestPath $content

Write-Host "✅ Fixed AndroidManifest.xml!"
Write-Host "Now try building the APK again in Android Studio." 