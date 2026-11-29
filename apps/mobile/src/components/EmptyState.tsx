import type { AndroidSymbol } from 'expo-symbols';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radii, spacing } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { type } from '@/theme/typography';

import { Icon } from './Icon';

type Props = {
  eyebrow: string;
  title: string;
  icon: AndroidSymbol;
  heading: string;
  body: string;
  /** Optional action, e.g. a disabled button explaining what unlocks it. */
  children?: React.ReactNode;
};

/** A full tab page with a title and a centred "nothing here yet" panel. */
export function EmptyState({ eyebrow, title, icon, heading, body, children }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.md }]}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.center}>
        <View style={styles.badge}>
          <Icon name={icon} size={36} color={colors.primary} />
        </View>
        <Text style={styles.heading}>{heading}</Text>
        <Text style={styles.body}>{body}</Text>
        {children}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.md },
  eyebrow: { ...type.label, color: colors.primaryText },
  title: { ...type.display, color: colors.text, marginTop: spacing.xs },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  badge: {
    width: 80,
    height: 80,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { ...type.headline, color: colors.text, textAlign: 'center' },
  body: { ...type.body, color: colors.textMuted, textAlign: 'center', maxWidth: 320 },
}));
