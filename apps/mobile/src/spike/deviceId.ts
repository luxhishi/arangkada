import * as Device from 'expo-device';

/** Short readable label for logs and the radio, e.g. "Xiaomi 2201117TG". No personal data. */
export const deviceLabel = `${Device.manufacturer ?? 'Android'} ${Device.modelName ?? ''}`.trim();
