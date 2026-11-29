// Dev tools card: send a run invite to the mock crew and watch each one accept by themselves.
import { Pressable, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { useCrew, useCrewMembers } from '@/features/circles/crewStore';
import { MOCK_CREW_ENABLED } from '@/features/circles/mockCrew';
import type { RunInviteStatus } from '@/features/circles/types';
import { initialsOf } from '@/features/profile/profileStore';
import { radii, spacing, touchTarget } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { type } from '@/theme/typography';

const TEST_RUN = 'dev-test-run';
const NO_INVITES: Record<string, RunInviteStatus> = {};

export function MockCrewPanel() {
  const styles = useStyles();
  const { colors } = useTheme();
  const circle = useCrew((s) => s.circle);
  const crew = useCrewMembers();
  const invites = useCrew((s) => s.invites[TEST_RUN]) ?? NO_INVITES;
  const inviteToRun = useCrew((s) => s.inviteToRun);
  const clearRun = useCrew((s) => s.clearRun);

  const tone: Record<RunInviteStatus, string> = {
    invited: colors.statusWarning,
    joined: colors.statusLive,
    declined: colors.statusDanger,
    arrived: colors.primaryText,
    left: colors.textMuted,
  };

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Mock crew · run invites</Text>
      <Text style={styles.body}>
        {circle
          ? `${circle.name} · ${crew.length} members. Invites accept by themselves after a second or two.`
          : MOCK_CREW_ENABLED
            ? 'No circle.'
            : 'Mock crew is off (release build).'}
      </Text>
      {crew.map((m) => {
        const status = invites[m.id];
        return (
          <View key={m.id} style={styles.member}>
            <Avatar initials={initialsOf(m.displayName)} paint={m.paint} size={32} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{m.displayName}</Text>
              <Text style={styles.car}>
                {m.carYear} {m.carModel}
                {m.sharing ? '' : ' · Ghost Mode'}
              </Text>
            </View>
            <Text style={[styles.status, { color: status ? tone[status] : colors.textMuted }]}>
              {status ?? 'Not invited'}
            </Text>
          </View>
        );
      })}
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          disabled={!circle}
          onPress={() =>
            inviteToRun(
              TEST_RUN,
              crew.map((m) => m.id),
            )
          }
          style={[styles.btn, styles.btnPrimary, !circle && { opacity: 0.4 }]}>
          <Text style={[styles.btnText, { color: colors.onPrimary }]}>Invite all</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => clearRun(TEST_RUN)} style={styles.btn}>
          <Text style={styles.btnText}>Reset</Text>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineSubtle,
    gap: spacing.sm,
  },
  label: { ...type.label, color: colors.textMuted },
  body: { ...type.body, color: colors.text },
  member: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { ...type.body, color: colors.text },
  car: { ...type.label, color: colors.textMuted },
  status: { ...type.label },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  btn: {
    flex: 1,
    minHeight: touchTarget,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  btnText: { ...type.label, fontSize: 15, color: colors.text },
}));
