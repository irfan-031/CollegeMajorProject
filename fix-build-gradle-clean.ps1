# Create a clean build.gradle file with proper AndroidX dependencies
$buildGradlePath = "node_modules\capacitor-sms\android\capacitor-sms\build.gradle"

Write-Host "Creating clean build.gradle file with proper AndroidX dependencies..."

# Create a clean build.gradle content
$cleanContent = @"
buildscript {
    repositories {
        jcenter()
        google()
    }
    dependencies {
        classpath 'com.android.tools.build:gradle:8.7.2'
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
    implementation 'androidx.core:core:1.12.0'
    implementation 'androidx.appcompat:appcompat:1.6.1'
    implementation 'androidx.activity:activity:1.8.2'
    testImplementation 'junit:junit:4.12'
    androidTestImplementation 'androidx.test.ext:junit:1.1.5'
    androidTestImplementation 'androidx.test.espresso:espresso-core:3.5.1'
}
"@

# Write the clean content
Set-Content $buildGradlePath $cleanContent

Write-Host "✅ Created clean build.gradle file with proper AndroidX dependencies!"
Write-Host "Now try building the APK again in Android Studio." 