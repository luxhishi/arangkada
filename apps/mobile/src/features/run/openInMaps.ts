// Hands the destination to Google Maps or Waze for turn-by-turn (brief §2.4).
import { Alert, Linking } from 'react-native';

import type { LatLng } from '@/services/directions';

async function open(primary: string, fallback: string) {
  try {
    await Linking.openURL(primary);
  } catch {
    await Linking.openURL(fallback);
  }
}

export function openInMaps(dest: LatLng & { name: string }) {
  const { lat, lng } = dest;
  Alert.alert('Open in Maps', `Turn-by-turn to ${dest.name}`, [
    {
      text: 'Google Maps',
      onPress: () =>
        open(
          `google.navigation:q=${lat},${lng}&mode=d`,
          `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`,
        ),
    },
    {
      text: 'Waze',
      onPress: () =>
        open(`waze://?ll=${lat},${lng}&navigate=yes`, `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`),
    },
    { text: 'Cancel', style: 'cancel' },
  ]);
}
