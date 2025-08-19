# Fix the corrupted build.gradle file
$buildGradlePath = "node_modules\capacitor-sms\android\capacitor-sms\build.gradle"

Write-Host "Fixing corrupted build.gradle file..."

# Create a clean build.gradle content
$cleanContent = @"
buildscript {
    repositories {
        jcenter()
        google()
    }
    dependencies {
        classpath 'com.android.tools.build:gradle:8.1.0'
    }
}

apply plugin: 'com.android.library'

android {
    namespace 'capacitor.sms'
    compileSdkVersion 34
    
    defaultConfig {
        minSdkVersion 21
        targetSdkVersion 34
        versionCode 1
        versionName "1.0"
        testInstrumentationRunner "androidx.test.runner.AndroidJUnitRunner"
    }
    
    buildTypes {
        release {
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
    
    lintOptions {
        abortOnError false
    }
}

repositories {
    google()
    jcenter()
    mavenCentral()
    maven {
        url "https://dl.bintray.com/ionic-team/capacitor"
    }
}

dependencies {
    implementation fileTree(dir: 'libs', include: ['*.jar'])
    implementation 'com.capacitorjs:core:7.0.0'
    testImplementation 'junit:junit:4.12'
    androidTestImplementation 'androidx.test.ext:junit:1.1.5'
    androidTestImplementation 'androidx.test.espresso:espresso-core:3.5.1'
}
"@

# Write the clean content
Set-Content $buildGradlePath $cleanContent

Write-Host "✅ Fixed build.gradle file!"
Write-Host "Now try building the APK again in Android Studio." 