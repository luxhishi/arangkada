// App-level Android manifest entries that no installed library adds for us.
// Library-provided entries:
//   expo-location            -> fine/coarse/background location, FOREGROUND_SERVICE(_LOCATION)
//   modules/foreground-audio -> FOREGROUND_SERVICE_MICROPHONE, RECORD_AUDIO, MicForegroundService
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const EXTRA_PERMISSIONS = [
  // Android 13+: needed for the ongoing cruise/radio notifications to be visible.
  'android.permission.POST_NOTIFICATIONS',
];

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withRideAlongAndroid = (config) =>
  withAndroidManifest(config, (mod) => {
    AndroidConfig.Permissions.ensurePermissions(mod.modResults, EXTRA_PERMISSIONS);
    return mod;
  });

module.exports = withRideAlongAndroid;
