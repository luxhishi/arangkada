// App-level Android settings that no installed library adds for us.
// Library-provided manifest entries:
//   expo-location            -> fine/coarse/background location, FOREGROUND_SERVICE(_LOCATION)
//   modules/foreground-audio -> FOREGROUND_SERVICE_MICROPHONE, RECORD_AUDIO, MicForegroundService
const fs = require('fs');
const os = require('os');
const path = require('path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const EXTRA_PERMISSIONS = [
  // Android 13+: needed for the ongoing cruise/radio notifications to be visible.
  'android.permission.POST_NOTIFICATIONS',
];

// Windows: the SDK's default CMake 3.22.1 ships ninja 1.10, which fails on React Native's
// codegen object paths (> 260 chars) even with Windows long paths enabled. CMake 3.31.x
// ships ninja 1.12, which honours long paths. Override with RIDEALONG_CMAKE_VERSION.
const CMAKE_VERSION = process.env.RIDEALONG_CMAKE_VERSION ?? '3.31.6';

function androidSdkDir() {
  return (
    process.env.ANDROID_HOME ??
    process.env.ANDROID_SDK_ROOT ??
    (process.platform === 'win32' && process.env.LOCALAPPDATA
      ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk')
      : path.join(os.homedir(), 'Android', 'Sdk'))
  );
}

/** Writes android/local.properties (git-ignored, machine-specific) so every module uses the newer CMake. */
const withWindowsCMake = (config) =>
  withDangerousMod(config, [
    'android',
    (mod) => {
      if (process.platform !== 'win32') return mod;
      const sdk = androidSdkDir();
      const cmakeDir = path.join(sdk, 'cmake', CMAKE_VERSION);
      if (!fs.existsSync(path.join(cmakeDir, 'bin', 'cmake.exe'))) {
        console.warn(
          `[withRideAlongAndroid] CMake ${CMAKE_VERSION} not found in ${sdk}. ` +
            `Install it (SDK Manager -> SDK Tools -> CMake) or the C++ build may hit Windows' 260-char path limit.`,
        );
        return mod;
      }
      const toProp = (p) => p.replace(/\\/g, '/');
      const file = path.join(mod.modRequest.platformProjectRoot, 'local.properties');
      const kept = fs.existsSync(file)
        ? fs
            .readFileSync(file, 'utf8')
            .split(/\r?\n/)
            .filter((l) => l.trim() && !l.startsWith('cmake.dir=') && !l.startsWith('sdk.dir='))
        : [];
      kept.push(`sdk.dir=${toProp(sdk)}`, `cmake.dir=${toProp(cmakeDir)}`);
      fs.writeFileSync(file, kept.join('\n') + '\n');
      return mod;
    },
  ]);

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withRideAlongAndroid = (config) => {
  config = withAndroidManifest(config, (mod) => {
    AndroidConfig.Permissions.ensurePermissions(mod.modResults, EXTRA_PERMISSIONS);
    return mod;
  });
  return withWindowsCMake(config);
};

module.exports = withRideAlongAndroid;
