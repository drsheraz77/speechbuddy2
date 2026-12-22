const { withAndroidManifest } = require("@expo/config-plugins");

const BLOCKED_PERMISSIONS = new Set([
  "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",
  "android.permission.READ_EXTERNAL_STORAGE",
  "android.permission.WRITE_EXTERNAL_STORAGE",
  "android.permission.SYSTEM_ALERT_WINDOW",
]);

/**
 * Keeps the native Android manifest aligned with BabblyBloom's child-safe use
 * of microphone access: recording begins only after an explicit tap and the
 * app does not require storage, overlays, or background media services.
 */
function withChildSafeAndroid(config) {
  return withAndroidManifest(config, (updatedConfig) => {
    const manifest = updatedConfig.modResults.manifest;
    const permissions = manifest["uses-permission"] ?? [];

    manifest["uses-permission"] = permissions.filter(
      (permission) => !BLOCKED_PERMISSIONS.has(permission.$?.["android:name"]),
    );

    return updatedConfig;
  });
}

module.exports = withChildSafeAndroid;
