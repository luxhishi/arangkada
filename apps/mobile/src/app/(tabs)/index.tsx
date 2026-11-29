// Circle home (design/stitch/3_circle_home): full-screen dark map, your marker, The Grid.
// Rows show where each person is ("On Lacson Street"), Life360-style, not their car.
// The crew comes from your circle (in dev builds, the mock crew in features/circles).
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GridRow } from '@/components/GridRow';
import { Icon } from '@/components/Icon';
import { SosButton } from '@/components/SosButton';
import { MemberMarker } from '@/components/MemberMarker';
import { MapPin, RideMap, type RideMapHandle } from '@/components/map/RideMap';
import { useCrew, useCrewMembers } from '@/features/circles/crewStore';
import { distanceMeters } from '@/features/location/placeLabel';
import { useMyPosition } from '@/features/location/useMyPosition';
import { firstNameOf, initialsOf, useProfile } from '@/features/profile/profileStore';
import { formatKm } from '@/features/run/runLogic';
import { useRun } from '@/features/run/runStore';
import { radii, spacing, touchTarget } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { type } from '@/theme/typography';

const MANILA = { lat: 14.5995, lng: 120.9842 };

function agoLabel(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 30) return 'Just now';
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`;
  return `${Math.round(s / 3600)}h ago`;
}

export default function CircleHome() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const map = useRef<RideMapHandle>(null);
  const { permission, position, place, requestPermission } = useMyPosition();
  const profile = useProfile((s) => s.profile);
  const activeRun = useRun((s) => s.active);
  const first = firstNameOf(profile.displayName);
  const ME = {
    initials: initialsOf(profile.displayName),
    paint: profile.paint,
    photo: profile.photoUri,
    marker: first || 'You',
    row: first ? `${first} (You)` : 'You',
  };
  const [ghost, setGhost] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [sheetHeight, setSheetHeight] = useState(260);
  const centeredOnce = useRef(false);

  // Fly to you the first time a position arrives.
  useEffect(() => {
    if (position && !centeredOnce.current) {
      centeredOnce.current = true;
      map.current?.flyTo(position, 15);
    }
  }, [position]);

  // Keeps "2m ago" honest.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  const recenter = () => {
    if (position) map.current?.flyTo(position, 15);
    else requestPermission();
  };

  const circle = useCrew((s) => s.circle);
  const crew = useCrewMembers();
  const crewOnMap = crew.filter((m) => m.sharing && m.position);
  const onMap = (position && !ghost ? 1 : 0) + crewOnMap.length;

  return (
    <View style={styles.screen}>
      <RideMap
        ref={map}
        initialCenter={position ?? MANILA}
        initialZoom={position ? 15 : 11}
        // The map credit (OpenStreetMap) sits just above the SOS pill so neither hides the other.
        attributionBottomInset={sheetHeight + spacing.md + touchTarget + spacing.sm}>
        {position ? (
          <MapPin id="me" at={position}>
            <MemberMarker
              initials={ME.initials}
              paint={ME.paint}
              photoUrl={ME.photo}
              label={ME.marker}
              ghost={ghost}
            />
          </MapPin>
        ) : undefined}
        {crewOnMap.map((m) => (
          <MapPin key={m.id} id={m.id} at={m.position!}>
            <MemberMarker
              initials={initialsOf(m.displayName)}
              paint={m.paint}
              photoUrl={m.photoUri}
              label={firstNameOf(m.displayName)}
            />
          </MapPin>
        ))}
      </RideMap>

      {/* Top bar: circle switcher and sharing toggle */}
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]} pointerEvents="box-none">
        <View
          style={[styles.pill, styles.circlePill]}
          accessibilityRole="text"
          accessibilityLabel={circle ? `Circle: ${circle.name}` : 'No circle yet'}>
          <View style={[styles.dot, { backgroundColor: circle ? colors.statusLive : colors.textMuted }]} />
          <Text style={styles.circleName} numberOfLines={1}>
            {circle?.name ?? 'No circle yet'}
          </Text>
          <Icon name="expand_more" size={20} color={colors.textMuted} />
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: !ghost }}
          accessibilityLabel={
            ghost ? 'Ghost Mode on. Tap to share your location' : 'Sharing on. Tap for Ghost Mode'
          }
          onPress={() => setGhost((g) => !g)}
          style={[styles.pill, ghost && styles.pillGhost]}>
          <Icon
            name={ghost ? 'visibility_off' : 'visibility'}
            size={20}
            color={ghost ? colors.textMuted : colors.statusLive}
          />
          <Text style={[styles.pillLabel, ghost && { color: colors.textMuted }]}>
            {ghost ? 'Ghost Mode' : 'Sharing on'}
          </Text>
        </Pressable>
      </View>

      {/* SOS pill: bottom-left, just above The Grid */}
      <View style={[styles.sosSlot, { bottom: sheetHeight + spacing.md }]} pointerEvents="box-none">
        <SosButton />
      </View>

      {/* Map controls: M0 test tools (dev only) and recenter */}
      <View style={[styles.mapControls, { bottom: sheetHeight + spacing.md }]} pointerEvents="box-none">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open M0 test tools"
          onPress={() => router.push('/spike')}
          style={styles.roundButton}>
          <Icon name="science" size={22} color={colors.textMuted} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Center the map on you"
          onPress={recenter}
          style={styles.roundButton}>
          <Icon name="my_location" size={22} />
        </Pressable>
      </View>

      {/* The Grid */}
      <View
        style={[styles.sheet, { paddingBottom: spacing.md }]}
        onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}>
        <View style={styles.handle} />
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>
            The Grid · {onMap} {onMap === 1 ? 'driver' : 'drivers'}
          </Text>
          <Text style={[styles.sheetStatus, ghost && { color: colors.textMuted }]}>
            {ghost ? 'Ghost' : 'All active'}
          </Text>
        </View>

        {permission === 'granted' ? (
          <GridRow
            initials={ME.initials}
            paint={ME.paint}
            name={ME.row}
            photoUrl={ME.photo}
            dimmed={ghost}
            place={
              ghost
                ? 'Hidden from your circle'
                : (place ?? (position ? 'Finding your street…' : 'Finding you…'))
            }
            distance={position ? '0.0 km' : '—'}
            updated={position ? agoLabel(now - position.updatedAt) : ''}
            onPress={position ? () => map.current?.flyTo(position, 16) : undefined}
          />
        ) : (
          <View style={styles.row}>
            <Icon name="location_off" size={28} color={colors.statusWarning} />
            <View style={styles.rowText}>
              <Text style={styles.rowName}>Location is off</Text>
              <Text style={styles.rowPlace}>Turn it on to see where you are</Text>
            </View>
            <Pressable accessibilityRole="button" onPress={requestPermission} style={styles.smallPrimary}>
              <Text style={styles.smallPrimaryText}>Turn on</Text>
            </Pressable>
          </View>
        )}

        {crew.length > 0 ? (
          <ScrollView style={styles.crewList} contentContainerStyle={styles.crewListContent}>
            {crew.map((m) => (
              <GridRow
                key={m.id}
                initials={initialsOf(m.displayName)}
                paint={m.paint}
                name={m.displayName}
                photoUrl={m.photoUri}
                dimmed={!m.sharing}
                place={m.sharing ? (m.place ?? 'Location unknown') : 'Ghost Mode'}
                distance={
                  m.sharing && m.position && position ? formatKm(distanceMeters(position, m.position)) : '—'
                }
                updated={m.sharing && m.position ? agoLabel(now - m.position.updatedAt) : ''}
                onPress={m.sharing && m.position ? () => map.current?.flyTo(m.position!, 16) : undefined}
              />
            ))}
          </ScrollView>
        ) : (
          <Text style={styles.empty}>
            No crew yet. Create a circle and invite your friends to see them here.
          </Text>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(activeRun ? '/run/active' : '/run/new')}
          style={styles.cta}>
          <Icon name={activeRun ? 'navigation' : 'flag'} size={22} color={colors.onPrimary} />
          <Text style={styles.ctaText}>{activeRun ? 'Back to your run' : 'Start a cruise'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  pill: {
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pillGhost: { backgroundColor: colors.surfaceMuted },
  dot: { width: 10, height: 10, borderRadius: 5 },
  circleName: { ...type.headline, color: colors.text },
  pillLabel: { ...type.label, color: colors.text },
  mapControls: { position: 'absolute', right: spacing.md, gap: spacing.sm },
  sosSlot: { position: 'absolute', left: spacing.md },
  roundButton: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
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
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetTitle: { ...type.headline, color: colors.text },
  sheetStatus: { ...type.label, color: colors.statusLive },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rowText: { flex: 1, minWidth: 0 },
  rowName: { ...type.body, fontFamily: 'Barlow_600SemiBold', color: colors.text },
  rowPlace: { ...type.body, color: colors.textMuted },
  rowMeta: { alignItems: 'flex-end' },
  metaStrong: { ...type.label, color: colors.text, fontVariant: ['tabular-nums'] },
  metaMuted: { ...type.label, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  empty: { ...type.body, color: colors.textMuted },
  // About three rows show; the rest scroll, so the map keeps most of the screen.
  crewList: { maxHeight: 210, marginTop: -spacing.sm },
  crewListContent: { gap: spacing.md },
  circlePill: { flexShrink: 1 },
  smallPrimary: {
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    justifyContent: 'center',
  },
  smallPrimaryText: { ...type.label, fontSize: 15, color: colors.onPrimary },
  cta: {
    minHeight: 56,
    borderRadius: radii.lg,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  ctaText: { ...type.headline, color: colors.onPrimary },
}));
