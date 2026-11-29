// "End this run?" confirmation: a bottom sheet with the run so far, instead of a system alert.
// Big, clearly separated buttons so it's hard to end a run by accident while driving.
import { useState } from 'react';
import { Animated, Easing, Modal, Pressable, Text, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatDuration, formatKm } from '@/features/run/runLogic';
import { radii, spacing } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { fonts, type } from '@/theme/typography';

import { Icon } from './Icon';

const EASE = Easing.bezier(0.2, 0, 0, 1);

type Props = {
  visible: boolean;
  runName: string;
  /** Metres driven so far. */
  driven: number;
  /** Time since the run started. */
  elapsedMs: number;
  /** Metres left to the destination, if known. */
  left: number | null;
  /** How many of your crew are on this run (0 = solo). */
  crewOnRun: number;
  onCancel(): void;
  onConfirm(): void;
};

export function EndRunSheet({
  visible,
  runName,
  driven,
  elapsedMs,
  left,
  crewOnRun,
  onCancel,
  onConfirm,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [progress] = useState(() => new Animated.Value(0));

  const show = () =>
    Animated.timing(progress, { toValue: 1, duration: 280, easing: EASE, useNativeDriver: true }).start();

  // Slide away first, then tell the screen (which hides the modal or moves on).
  const hide = (then: () => void) =>
    Animated.timing(progress, { toValue: 0, duration: 200, easing: EASE, useNativeDriver: true }).start(() =>
      then(),
    );

  const confirm = () => {
    Vibration.vibrate(40);
    hide(onConfirm);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onShow={show}
      onRequestClose={() => hide(onCancel)}>
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Keep driving"
          style={{ flex: 1 }}
          onPress={() => hide(onCancel)}
        />
      </Animated.View>

      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.sheet,
          {
            paddingBottom: insets.bottom + spacing.md,
            transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [420, 0] }) }],
          },
        ]}>
        <View style={styles.handle} />

        <View style={styles.head}>
          <View style={styles.badge}>
            <Icon name="sports_score" size={28} color={colors.statusDanger} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.title}>End this run?</Text>
            <Text style={styles.sub} numberOfLines={1}>
              {runName}
            </Text>
          </View>
        </View>

        <View style={styles.stats}>
          <Stat label="Driven" value={formatKm(driven)} />
          <View style={styles.divider} />
          <Stat label="Time" value={formatDuration(elapsedMs)} />
          <View style={styles.divider} />
          <Stat label="Still to go" value={left != null ? formatKm(left) : '—'} />
        </View>

        <View style={styles.note}>
          <Icon name="info" size={20} color={colors.textMuted} />
          <Text style={styles.noteText}>
            {crewOnRun > 0
              ? `Your stats are kept. The ${crewOnRun} ${crewOnRun === 1 ? 'driver' : 'drivers'} with you can keep going, and your location goes back to circle mode.`
              : 'Your stats are kept, and location sharing goes back to circle mode.'}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityHint="Ends the run and shows your recap"
          onPress={confirm}
          android_ripple={{ color: 'rgba(0,0,0,0.2)' }}
          style={styles.endBtn}>
          <Icon name="stop_circle" size={22} color={colors.onPrimary} />
          <Text style={styles.endText}>End run</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => hide(onCancel)} style={styles.keepBtn}>
          <Text style={styles.keepText}>Keep driving</Text>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderTopWidth: 1,
    borderColor: colors.outlineSubtle,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.outline },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  badge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...type.display, color: colors.text },
  sub: { ...type.body, color: colors.textMuted },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.outlineSubtle,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { ...type.headline, color: colors.text, fontVariant: ['tabular-nums'] },
  statLabel: { ...type.label, color: colors.textMuted },
  divider: { width: 1, alignSelf: 'stretch', backgroundColor: colors.outlineSubtle },
  note: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  noteText: { ...type.body, color: colors.textMuted, flex: 1 },
  endBtn: {
    minHeight: 56,
    borderRadius: radii.lg,
    backgroundColor: colors.statusDanger,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    overflow: 'hidden',
  },
  endText: { ...type.headline, color: colors.onPrimary, fontFamily: fonts.display },
  keepBtn: {
    minHeight: 52,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keepText: { ...type.headline, color: colors.text },
}));
