# Fix AndroidX migration issues in capacitor-sms plugin
$smsJavaPath = "node_modules\capacitor-sms\android\capacitor-sms\src\main\java\com\adrbrpa\sms\plugin\SMS.java"
$buildGradlePath = "node_modules\capacitor-sms\android\capacitor-sms\build.gradle"

Write-Host "Fixing AndroidX migration issues..."

# Fix the Java file imports
if (Test-Path $smsJavaPath) {
    $content = Get-Content $smsJavaPath -Raw
    
    # Replace old support library imports with AndroidX
    $content = $content -replace "import android\.support\.v4\.app\.ActivityCompat;", "import androidx.core.app.ActivityCompat;"
    $content = $content -replace "import android\.support\.v4\.content\.ContextCompat;", "import androidx.core.content.ContextCompat;"
    
    # Fix JSObject success method
    $content = $content -replace "call\.success\(ret\);", "call.resolve(ret);"
    
    Set-Content $smsJavaPath $content
    Write-Host "✅ Fixed SMS.java imports"
}

# Fix the build.gradle file
if (Test-Path $buildGradlePath) {
    $content = Get-Content $buildGradlePath -Raw
    
    # Update dependencies to use AndroidX
    $content = $content -replace "implementation 'com\.android\.support:.*'", "implementation 'androidx.appcompat:appcompat:1.6.1'"
    $content = $content -replace "androidTestImplementation 'com\.android\.support\.test:runner:.*'", "androidTestImplementation 'androidx.test.ext:junit:1.1.5'"
    $content = $content -replace "androidTestImplementation 'com\.android\.support\.test\.espresso:espresso-core:.*'", "androidTestImplementation 'androidx.test.espresso:espresso-core:3.5.1'"
    
    # Add AndroidX migration
    $content = $content -replace "android \{", "android {
    namespace 'capacitor.sms'
    compileSdkVersion 34
    defaultConfig {
        minSdkVersion 21
        targetSdkVersion 34"
    
    Set-Content $buildGradlePath $content
    Write-Host "✅ Fixed build.gradle dependencies"
}

Write-Host "✅ AndroidX migration completed!"
Write-Host "Now try building the APK again in Android Studio." 