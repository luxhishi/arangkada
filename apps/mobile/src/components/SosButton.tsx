import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { touchTarget } from '@/theme/tokens';
import { makeStyles } from '@/theme/theme';
import { fonts } from '@/theme/typography';

/** Red SOS button: opens the emergency screen (hold to send happens there). */
export function SosButton() {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Emergency SOS"
      accessibilityHint="Opens the emergency screen"
      onPress={() => router.push('/sos')}
      style={styles.button}>
      <Text style={styles.label}>SOS</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  button: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: touchTarget / 2,
    backgroundColor: colors.statusDanger,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  label: { fontFamily: fonts.display, fontSize: 16, letterSpacing: 0.6, color: '#FFFFFF' },
}));
