import { requireOptionalNativeModule } from 'expo-modules-core';

type ForegroundAudioNative = {
  start(title: string, body: string): Promise<void>;
  stop(): Promise<void>;
  isIgnoringBatteryOptimizations(): boolean;
  openBatteryOptimizationSettings(): void;
};

// Android-only module. On other platforms it is null and these calls become no-ops.
const native = requireOptionalNativeModule<ForegroundAudioNative>('ForegroundAudio');

export const ForegroundAudio = {
  start: (title: string, body: string) => native?.start(title, body) ?? Promise.resolve(),
  stop: () => native?.stop() ?? Promise.resolve(),
  isIgnoringBatteryOptimizations: () => native?.isIgnoringBatteryOptimizations() ?? true,
  openBatteryOptimizationSettings: () => native?.openBatteryOptimizationSettings(),
};
