# 📱 **Android APK Build Guide**

## ✅ Setup Complete!

Your AI Traffic Control app has been successfully configured for Android!

---

## 📋 **Prerequisites**

Before building the APK, you need:

### 1. **Java Development Kit (JDK)**
- Install **JDK 17** (recommended for Android)
- Download from: https://adoptium.net/
- After install, set `JAVA_HOME` environment variable

### 2. **Android Studio**
- Download from: https://developer.android.com/studio
- Install with default settings
- Open Android Studio → SDK Manager → Install:
  - Android SDK Platform 33 (or latest)
  - Android SDK Build-Tools
  - Android SDK Command-line Tools

### 3. **Set Environment Variables** (Windows)
```powershell
# Add to System Environment Variables:
ANDROID_HOME = C:\Users\YourName\AppData\Local\Android\Sdk
JAVA_HOME = C:\Program Files\Eclipse Adoptium\jdk-17.x.x

# Add to PATH:
%ANDROID_HOME%\platform-tools
%ANDROID_HOME%\tools
%JAVA_HOME%\bin
```

---

## 🚀 **Quick Build (After Prerequisites)**

### **Option 1: Build APK via Android Studio** (Recommended)

```powershell
# 1. Open project in Android Studio
cd "c:\Users\thota\OneDrive\Desktop\AiTRAFFIC\AiTRAFFIC\map-app"
npx cap open android

# 2. In Android Studio:
# - Wait for Gradle sync to complete
# - Build → Build Bundle(s) / APK(s) → Build APK(s)
# - APK will be in: android/app/build/outputs/apk/debug/app-debug.apk
```

### **Option 2: Build via Command Line** (Faster)

```powershell
cd "c:\Users\thota\OneDrive\Desktop\AiTRAFFIC\AiTRAFFIC\map-app"

# Sync latest changes
npx cap sync android

# Build debug APK
cd android
.\gradlew assembleDebug

# APK location:
# android\app\build\outputs\apk\debug\app-debug.apk
```

### **Option 3: Build Release APK** (For Production)

```powershell
cd "c:\Users\thota\OneDrive\Desktop\AiTRAFFIC\AiTRAFFIC\map-app\android"

# Build release APK (unsigned)
.\gradlew assembleRelease

# APK location:
# android\app\build\outputs\apk\release\app-release-unsigned.apk
```

---

## 📦 **Project Structure**

```
map-app/
├── dist/                          # Built web app (created by `npm run build`)
├── android/                       # Android native project (created by Capacitor)
│   ├── app/
│   │   ├── src/main/
│   │   │   ├── assets/public/    # Your web app files
│   │   │   ├── AndroidManifest.xml
│   │   │   └── res/              # App icons, splash screens
│   │   └── build.gradle          # App build config
│   └── build/outputs/apk/        # Built APK files
├── capacitor.config.ts           # Capacitor configuration
└── package.json
```

---

## 🔧 **Configuration Files**

### **capacitor.config.ts** (Already created)
```typescript
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.aitraffic.app',
  appName: 'AI Traffic Control',
  webDir: 'dist'
};

export default config;
```

### **android/app/build.gradle** (Auto-generated)
```gradle
android {
    namespace "com.aitraffic.app"
    compileSdkVersion 33
    defaultConfig {
        applicationId "com.aitraffic.app"
        minSdkVersion 22
        targetSdkVersion 33
        versionCode 1
        versionName "1.0"
    }
}
```

---

## 📱 **Permissions** (Already configured)

Your app needs these permissions (auto-added by Capacitor):

```xml
<!-- android/app/src/main/AndroidManifest.xml -->
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
```

---

## 🎨 **Customization**

### **Change App Icon**
```powershell
# 1. Create 512x512 PNG icon
# 2. Place in: map-app/resources/icon.png
# 3. Generate all sizes:
npm install -g cordova-res
cordova-res android --icon-only

# Icons will be generated in android/app/src/main/res/
```

### **Change App Name**
```typescript
// capacitor.config.ts
const config: CapacitorConfig = {
  appName: 'AI Traffic Control', // Change this
  // ...
};
```

### **Change Package ID**
```typescript
// capacitor.config.ts
const config: CapacitorConfig = {
  appId: 'com.yourcompany.app', // Change this
  // ...
};
```

---

## 🔄 **Development Workflow**

### **1. Make Code Changes**
```powershell
# Edit files in src/
# Example: src/map-app.ts, src/main.ts, etc.
```

### **2. Rebuild Web App**
```powershell
cd "c:\Users\thota\OneDrive\Desktop\AiTRAFFIC\AiTRAFFIC\map-app"
npm run build
```

### **3. Sync to Android**
```powershell
npx cap sync android
```

### **4. Build APK**
```powershell
cd android
.\gradlew assembleDebug
```

---

## 📤 **Install APK on Device**

### **Method 1: USB Cable**
```powershell
# 1. Enable USB debugging on Android phone:
#    Settings → About Phone → Tap "Build Number" 7 times
#    Settings → Developer Options → Enable "USB Debugging"

# 2. Connect phone via USB

# 3. Install APK
cd "c:\Users\thota\OneDrive\Desktop\AiTRAFFIC\AiTRAFFIC\map-app\android"
.\gradlew installDebug

# Or manually:
adb install app\build\outputs\apk\debug\app-debug.apk
```

### **Method 2: Transfer File**
```powershell
# 1. Copy APK to phone:
#    android\app\build\outputs\apk\debug\app-debug.apk

# 2. On phone:
#    - Open file manager
#    - Tap APK file
#    - Allow "Install from unknown sources"
#    - Tap "Install"
```

---

## 🐛 **Troubleshooting**

### **"JAVA_HOME not set"**
```powershell
# Set environment variable:
setx JAVA_HOME "C:\Program Files\Eclipse Adoptium\jdk-17.x.x"

# Restart terminal and verify:
echo %JAVA_HOME%
java -version
```

### **"Android SDK not found"**
```powershell
# Set environment variable:
setx ANDROID_HOME "C:\Users\YourName\AppData\Local\Android\Sdk"

# Add to PATH:
setx PATH "%PATH%;%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\tools"
```

### **"Gradle build failed"**
```powershell
# Clean and rebuild:
cd android
.\gradlew clean
.\gradlew assembleDebug
```

### **"Module was compiled with an incompatible version"**
```powershell
# Update Gradle wrapper:
cd android
.\gradlew wrapper --gradle-version=8.2
```

---

## 📊 **Build Variants**

### **Debug APK** (For testing)
- Larger file size
- Includes debug symbols
- Not optimized
- **Location**: `android/app/build/outputs/apk/debug/app-debug.apk`

```powershell
.\gradlew assembleDebug
```

### **Release APK** (For production)
- Smaller file size
- Optimized
- Requires signing
- **Location**: `android/app/build/outputs/apk/release/app-release.apk`

```powershell
.\gradlew assembleRelease
```

---

## 🔐 **Signing Release APK** (For Google Play)

### **1. Generate Keystore**
```powershell
keytool -genkey -v -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
```

### **2. Configure Signing**
```gradle
// android/app/build.gradle
android {
    signingConfigs {
        release {
            storeFile file("my-release-key.keystore")
            storePassword "your-password"
            keyAlias "my-key-alias"
            keyPassword "your-password"
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
```

### **3. Build Signed APK**
```powershell
.\gradlew assembleRelease
```

---

## 📈 **App Size Optimization**

### **Current Size**: ~240 KB (web bundle) + ~8 MB (Android runtime) = **~8.5 MB**

### **Optimization Tips**:
1. **Enable ProGuard** (minify code)
2. **Remove unused dependencies**
3. **Use WebP images** instead of PNG
4. **Enable APK splitting** (multiple APKs per architecture)

```gradle
// android/app/build.gradle
android {
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt')
        }
    }
    splits {
        abi {
            enable true
            reset()
            include 'armeabi-v7a', 'arm64-v8a', 'x86', 'x86_64'
            universalApk true
        }
    }
}
```

---

## ✅ **Quick Start Commands** (After Prerequisites)

```powershell
# 1. Navigate to project
cd "c:\Users\thota\OneDrive\Desktop\AiTRAFFIC\AiTRAFFIC\map-app"

# 2. Build web app
npm run build

# 3. Sync to Android
npx cap sync android

# 4. Open in Android Studio
npx cap open android

# 5. In Android Studio: Build → Build APK
# Or via command line:
cd android
.\gradlew assembleDebug

# 6. APK location:
# android\app\build\outputs\apk\debug\app-debug.apk
```

---

## 🎉 **Next Steps**

1. **Install Prerequisites** (Java + Android Studio)
2. **Build APK** using commands above
3. **Test on device** via USB or file transfer
4. **Customize** app icon and name
5. **Sign APK** for production release
6. **Upload to Google Play Store**

---

## 📚 **Resources**

- **Capacitor Docs**: https://capacitorjs.com/docs
- **Android Studio**: https://developer.android.com/studio
- **Gradle Guide**: https://gradle.org/guides/
- **Google Play Console**: https://play.google.com/console

---

## 📱 **Your App Info**

- **App Name**: AI Traffic Control
- **Package ID**: com.aitraffic.app
- **Min Android**: API 22 (Android 5.1)
- **Target Android**: API 33 (Android 13)
- **Version**: 1.0 (versionCode 1)

**Your Android project is ready! Install Java + Android Studio, then build your APK!** 🚀
