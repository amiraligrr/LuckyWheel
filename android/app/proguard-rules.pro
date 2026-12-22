# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# ARION Android SDK
-keep class com.amiraligrr.arion.** { *; }
-keepclassmembers class com.amiraligrr.arion.** { *; }
-dontwarn com.amiraligrr.arion.**

# Capacitor plugins and native bridges
-keep class wheel.amiraligrr.app.** { *; }
-keepclassmembers class wheel.amiraligrr.app.** { *; }
