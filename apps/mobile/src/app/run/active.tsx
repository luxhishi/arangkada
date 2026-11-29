// Active cruise (design/stitch/5_active_cruise), solo for now: you're P1 on the Timing Tower.
import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { DestinationPin } from '@/components/DestinationPin';
import { EndRunSheet } from '@/components/EndRunSheet';
import { useCrew } from '@/features/circles/crewStore';
import { Icon } from '@/components/Icon';
import { SosButton } from '@/components/SosButton';
import { MemberMarker } from '@/components/MemberMarker';
import { MapPin, RideMap, type RideMapHandle } from '@/components/map/RideMap';
import { useMyPosition } from '@/features/location/useMyPosition';
import { firstNameOf, initialsOf, useProfile } from '@/features/profile/profileStore';
import { openInMaps } from '@/features/run/openInMaps';
import { etaSeconds, formatEta, formatKm, needsReroute } from '@/features/run/runLogic';
import { useRun } from '@/features/run/runStore';
import { distanceMeters } from '@/features/location/placeLabel';
import { directionsService } from '@/services/directions';
import { radii, spacing, touchTarget } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { fonts, type } from '@/theme/typography';

export default function ActiveRun() {
  const styles = useStyles();
  const run = useRun((s) => s.active);
  const hydrated = useRun((s) => s.hydrated);
  if (!hydrated) return <View style={styles.screen} />;
  if (!run) return <Redirect href="/cruise" />;
  return <ActiveRunView />;
}

function ActiveRunView() {
  const styles = useStyles();
  const { colors, paint } = useTheme();
  useKeepAwake(); // the screen stays on while you drive with the phone in a mount
  const insets = useSafeAreaInsets();
  const map = useRef<RideMapHandle>(null);
  const run = useRun((s) => s.active)!;
  const record = useRun((s) => s.record);
  const setRoute = useRun((s) => s.setRoute);
  const end = useRun((s) => s.end);
  const profile = useProfile((s) => s.profile);
  const { position } = useMyPosition('cruise');
  const [following, setFollowing] = useState(true);
  const rerouting = useRef(false);
  const framed = useRef(false);

  // Timing Tower sheet: drag (or tap) its header to tuck it down to just the header, and back.
  // The SOS pill and the follow button ride on its top edge, so they move with it.
  const [sheetH, setSheetH] = useState(300); // full height, measured
  const [peekH, setPeekH] = useState(120); // visible height when tucked, measured
  const [collapsed, setCollapsed] = useState(false);
  const [offset] = useState(() => new Animated.Value(0)); // how far the sheet is pushed down
  const [pan] = useState(() => makeSheetDrag(offset, setCollapsed));
  useEffect(() => pan.setMax(Math.max(sheetH - peekH, 0)), [sheetH, peekH, pan]);
  const chevron = offset.interpolate({
    inputRange: [0, Math.max(sheetH - peekH, 1)],
    outputRange: ['0deg', '180deg'],
    extrapolate: 'clamp',
  });
  // The rows under the header fade out as the sheet tucks away (they'd peek out under the nav bar).
  const bodyOpacity = offset.interpolate({
    inputRange: [0, Math.max((sheetH - peekH) * 0.6, 1)],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const riding = { bottom: sheetH + spacing.md, transform: [{ translateY: offset }] };

  // Frame you, the route and the pin once.
  useEffect(() => {
    if (framed.current) return;
    framed.current = true;
    const pts = [run.destination, ...(run.route?.points ?? [])];
    if (run.lastPos) pts.push(run.lastPos);
    map.current?.fitTo(pts, { top: 140, right: 60, bottom: 300, left: 60 });
  }, [run]);

  // Every fix: count distance, check arrival, keep the route fresh, follow the car.
  useEffect(() => {
    if (!position) return;
    const fix = {
      lat: position.lat,
      lng: position.lng,
      accuracy: position.accuracy,
      speed: position.speed,
      at: position.updatedAt,
    };
    const ended = record(fix);
    if (ended) {
      router.replace('/run/complete');
      return;
    }
    if (following) map.current?.flyTo(position, 15.5);
    const current = useRun.getState().active;
    if (
      current &&
      !rerouting.current &&
      needsReroute(current.routeFrom, current.routeAt, position, Date.now())
    ) {
      rerouting.current = true;
      directionsService
        .route(position, current.destination)
        .then((r) => setRoute(r, { lat: position.lat, lng: position.lng }))
        .catch(() => undefined) // keep the old route; try again next time
        .finally(() => {
          rerouting.current = false;
        });
    }
    // Only react to new fixes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position]);

  const here = position ?? run.lastPos;
  const eta = here
    ? etaSeconds(run.route, run.routeFrom, here, run.destination)
    : (run.route?.durationSeconds ?? null);
  const left = here ? distanceMeters(here, run.destination) : null;
  const first = firstNameOf(profile.displayName);

  // End run asks first, in a sheet showing the run so far. The time is taken when it opens.
  const [ending, setEnding] = useState<{ at: number } | null>(null);
  const joinedCrew = useCrew((s) => s.invites[run.id]);
  const crewOnRun = joinedCrew ? Object.values(joinedCrew).filter((st) => st === 'joined').length : 0;
  const confirmEnd = () => setEnding({ at: Date.now() });
  const endNow = () => {
    setEnding(null);
    end('manual');
    router.replace('/run/complete');
  };

  return (
    <View style={styles.screen}>
      <RideMap
        ref={map}
        initialCenter={here ?? run.destination}
        initialZoom={13}
        route={run.route?.points}
        attributionBottomInset={(collapsed ? peekH : sheetH) + spacing.md + touchTarget + spacing.sm}>
        <MapPin id="dest" at={run.destination}>
          <DestinationPin label={`${run.destination.name.toUpperCase()} · ${formatEta(eta).toUpperCase()}`} />
        </MapPin>
        {here ? (
          <MapPin id="me" at={here}>
            <MemberMarker
              initials={initialsOf(profile.displayName)}
              paint={profile.paint}
              photoUrl={profile.photoUri}
              label={first || 'You'}
              heading={position?.heading ?? null}
            />
          </MapPin>
        ) : undefined}
      </RideMap>

      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]} pointerEvents="box-none">
        <View style={styles.pill}>
          <Icon name="route" size={20} color={colors.primary} />
          <Text style={styles.pillName} numberOfLines={1}>
            {run.name}
          </Text>
        </View>
        <View style={styles.topRight}>
          <View style={styles.pill}>
            <View style={styles.liveDot} />
            <Text style={[styles.pillLabel, { color: colors.statusLive }]}>Live</Text>
          </View>
        </View>
      </View>

      {/* SOS pill (left) and follow button (right) sit on the Timing Tower's top edge. */}
      <Animated.View style={[styles.sosSlot, riding]} pointerEvents="box-none">
        <SosButton />
      </Animated.View>

      <Animated.View style={[styles.followSlot, riding]} pointerEvents="box-none">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={following ? 'Stop following your car' : 'Follow your car'}
          onPress={() => {
            setFollowing((f) => !f);
            if (!following && here) map.current?.flyTo(here, 15.5);
          }}
          style={[styles.roundBtn, following && styles.roundBtnOn]}>
          <Icon name="navigation" size={22} color={following ? colors.onPrimary : colors.text} />
        </Pressable>
      </Animated.View>

      {/* Timing Tower */}
      <Animated.View
        onLayout={(e) => setSheetH(e.nativeEvent.layout.height)}
        style={[
          styles.sheet,
          { paddingBottom: insets.bottom + spacing.md, transform: [{ translateY: offset }] },
        ]}>
        <View
          {...pan.handlers}
          accessible
          accessibilityRole="button"
          accessibilityLabel={collapsed ? 'Show the Timing Tower' : 'Tuck the Timing Tower away'}
          onAccessibilityTap={() => pan.settle(!collapsed)}
          onLayout={(e) =>
            setPeekH(e.nativeEvent.layout.y + e.nativeEvent.layout.height + spacing.md + insets.bottom)
          }
          style={styles.grabber}>
          <View style={styles.handle} />
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Timing Tower</Text>
            <View style={styles.headerRight}>
              <Text style={styles.sheetMeta}>1 car · {left != null ? `${formatKm(left)} to go` : '—'}</Text>
              <Animated.View style={{ transform: [{ rotate: chevron }] }}>
                <Icon name="expand_more" size={22} color={colors.textMuted} />
              </Animated.View>
            </View>
          </View>
        </View>
        <Animated.View
          pointerEvents={collapsed ? 'none' : 'auto'}
          importantForAccessibility={collapsed ? 'no-hide-descendants' : 'auto'}
          style={[styles.body, { opacity: bodyOpacity }]}>
          <View style={styles.towerRow}>
            <Text style={[styles.pos, { color: colors.primaryText }]}>P1</Text>
            <Avatar
              initials={initialsOf(profile.displayName)}
              paint={profile.paint}
              photoUrl={profile.photoUri}
              size={40}
            />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.car} numberOfLines={1}>
                {profile.carModel || 'Your car'}
              </Text>
              <Text style={[styles.driver, { color: paint[profile.paint] }]} numberOfLines={1}>
                {first || 'You'} · solo run
              </Text>
            </View>
            <Text style={styles.eta}>{formatEta(eta)}</Text>
          </View>
          <View style={styles.buttons}>
            <Pressable
              accessibilityRole="button"
              onPress={() => openInMaps(run.destination)}
              style={[styles.btn, styles.btnGhost]}>
              <Icon name="map" size={20} />
              <Text style={styles.btnText}>Open in Maps</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={confirmEnd} style={[styles.btn, styles.btnGhost]}>
              <Icon name="stop_circle" size={20} color={colors.statusDanger} />
              <Text style={styles.btnText}>End run</Text>
            </Pressable>
          </View>
        </Animated.View>
      </Animated.View>

      <EndRunSheet
        visible={ending != null}
        runName={run.name}
        driven={run.distanceDriven}
        elapsedMs={ending ? ending.at - run.startedAt : 0}
        left={left}
        crewOnRun={crewOnRun}
        onCancel={() => setEnding(null)}
        onConfirm={endNow}
      />
    </View>
  );
}

/**
 * Drag/tap behaviour for a bottom sheet that tucks down to its header. `offset` is how far
 * the sheet is pushed down: 0 = open, max = tucked. Anything else can ride on the same value.
 */
function makeSheetDrag(offset: Animated.Value, onChange: (collapsed: boolean) => void) {
  let max = 0;
  let start = 0;
  let collapsed = false;

  const settle = (toCollapsed: boolean, velocity = 0) => {
    collapsed = toCollapsed;
    onChange(toCollapsed);
    Animated.spring(offset, {
      toValue: toCollapsed ? max : 0,
      velocity,
      speed: 16,
      bounciness: 4,
      useNativeDriver: false,
    }).start();
  };

  // A tap toggles; a fling goes the way it was flung; a slow drag snaps to the nearer end.
  const release = (dy: number, vy: number, canTap: boolean) => {
    if (canTap && Math.abs(dy) < 6) return settle(!collapsed);
    if (Math.abs(vy) > 0.5) return settle(vy > 0, vy);
    settle(start + dy > max / 2, vy);
  };

  return {
    settle,
    /** The tucked distance; re-measured when the sheet changes size. */
    setMax(next: number) {
      max = next;
      offset.setValue(collapsed ? max : 0);
    },
    handlers: PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
      onPanResponderGrant: () => {
        offset.stopAnimation((v) => {
          start = v;
        });
      },
      onPanResponderMove: (_, g) => offset.setValue(Math.min(Math.max(start + g.dy, 0), max)),
      onPanResponderRelease: (_, g) => release(g.dy, g.vy, true),
      onPanResponderTerminate: (_, g) => release(g.dy, g.vy, false),
    }).panHandlers,
  };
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
    flexShrink: 1,
  },
  pillName: { ...type.headline, color: colors.text, flexShrink: 1 },
  pillLabel: { ...type.label },
  liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.statusLive },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sosSlot: { position: 'absolute', left: spacing.md },
  followSlot: { position: 'absolute', right: spacing.md },
  roundBtn: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundBtnOn: { backgroundColor: colors.primary, borderColor: colors.primary },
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
  grabber: { gap: spacing.md, paddingBottom: spacing.xs },
  body: { gap: spacing.md },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  sheetTitle: { ...type.headline, color: colors.text },
  sheetMeta: { ...type.label, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  towerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pos: { ...type.headline, width: 30 },
  car: { ...type.headline, color: colors.text },
  driver: { ...type.label },
  eta: { ...type.headline, color: colors.text, fontVariant: ['tabular-nums'] },
  buttons: { flexDirection: 'row', gap: spacing.sm },
  btn: {
    flex: 1,
    minHeight: 52,
    borderRadius: radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  btnGhost: { backgroundColor: colors.surfaceElevated, borderWidth: 1, borderColor: colors.outline },
  btnText: { ...type.label, fontSize: 15, color: colors.text, fontFamily: fonts.display },
}));
