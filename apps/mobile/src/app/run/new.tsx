// Start a cruise (design/stitch/4_start_a_cruise). Solo until circles exist: you're the whole grid.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { DestinationPin } from '@/components/DestinationPin';
import { Icon } from '@/components/Icon';
import { MemberMarker } from '@/components/MemberMarker';
import { MapPin, RideMap, type RideMapHandle } from '@/components/map/RideMap';
import { useMyPosition } from '@/features/location/useMyPosition';
import { firstNameOf, initialsOf, useProfile } from '@/features/profile/profileStore';
import { formatEta, formatKm } from '@/features/run/runLogic';
import { useRun, type Destination } from '@/features/run/runStore';
import { labelFor, searchPlaces, type PlaceResult } from '@/features/run/searchPlaces';
import { directionsService, type Route } from '@/services/directions';
import { radii, spacing, touchTarget } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { fonts, type } from '@/theme/typography';

const MANILA = { lat: 14.5995, lng: 120.9842 };
// Room for the header and search above, and the sheet below, when framing the route.
const FRAME = { top: 240, right: 60, bottom: 330, left: 60 };

export default function NewRun() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const map = useRef<RideMapHandle>(null);
  const { position } = useMyPosition();
  const profile = useProfile((s) => s.profile);
  const last = useRun((s) => s.last);
  const start = useRun((s) => s.start);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [dest, setDest] = useState<Destination | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routing, setRouting] = useState(false);

  // Search as you type (debounced). `resultsFor` is the query the current results belong to,
  // so stale results and "No places found" never show for text you've since changed.
  const [resultsFor, setResultsFor] = useState('');
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) return;
    const ac = new AbortController();
    const t = setTimeout(() => {
      setSearching(true);
      searchPlaces(q, position, ac.signal)
        .then((r) => {
          setResults(r);
          setResultsFor(q);
        })
        .catch(() => {
          if (ac.signal.aborted) return;
          setResults([]);
          setResultsFor(q);
        })
        .finally(() => {
          if (!ac.signal.aborted) setSearching(false);
        });
    }, 350);
    return () => {
      ac.abort();
      clearTimeout(t);
    };
    // Position only biases the order; don't re-search every time it moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Only the latest route request may update the screen.
  const routeRequest = useRef<AbortController | null>(null);

  // Preview the route from where you are to the chosen destination.
  const previewRoute = (d: Destination) => {
    routeRequest.current?.abort();
    setRoute(null);
    setRouteError(null);
    if (!position) {
      map.current?.flyTo(d, 14);
      return;
    }
    const from = { lat: position.lat, lng: position.lng };
    const ac = new AbortController();
    routeRequest.current = ac;
    setRouting(true);
    directionsService
      .route(from, d, ac.signal)
      .then((r) => {
        setRoute(r);
        map.current?.fitTo([from, d, ...r.points], FRAME);
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted) return;
        setRouteError(e instanceof Error ? e.message : 'No route');
        map.current?.fitTo([from, d], FRAME);
      })
      .finally(() => {
        if (!ac.signal.aborted) setRouting(false);
      });
  };

  useEffect(() => () => routeRequest.current?.abort(), []);

  const choose = (d: Destination) => {
    Keyboard.dismiss();
    setResults([]);
    setQuery('');
    setDest(d);
    previewRoute(d);
  };

  const clearDestination = () => {
    routeRequest.current?.abort();
    setDest(null);
    setRoute(null);
    setRouting(false);
  };

  const dropPin = async (p: { lat: number; lng: number }) => {
    const label = await labelFor(p);
    choose({ ...p, ...label });
  };

  const rollOut = () => {
    if (!dest) return;
    start(dest, route, position ? { lat: position.lat, lng: position.lng } : null);
    router.replace('/run/active');
  };

  const typed = query.trim();
  const showResults = typed.length >= 3;
  const current = resultsFor === typed; // results belong to what's in the box now
  const first = firstNameOf(profile.displayName);

  return (
    <View style={styles.screen}>
      <RideMap
        ref={map}
        initialCenter={position ?? MANILA}
        initialZoom={position ? 14 : 11}
        route={route?.points}
        onLongPress={dropPin}
        attributionBottomInset={340}>
        {position ? (
          <MapPin id="me" at={position}>
            <MemberMarker
              initials={initialsOf(profile.displayName)}
              paint={profile.paint}
              photoUrl={profile.photoUri}
              label={first || 'You'}
            />
          </MapPin>
        ) : undefined}
        {dest ? (
          <MapPin id="dest" at={dest}>
            <DestinationPin label={dest.name.toUpperCase()} />
          </MapPin>
        ) : undefined}
      </RideMap>

      {/* Header + search */}
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.headerRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => router.back()}
            style={styles.iconBtn}>
            <Icon name="arrow_back" size={22} />
          </Pressable>
          <Text style={styles.title}>Start a cruise</Text>
        </View>
        <View style={styles.search}>
          <Icon name="search" size={20} color={colors.primary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Where to? Search a place"
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            style={styles.searchInput}
          />
          {searching ? <ActivityIndicator color={colors.primary} /> : null}
          {query ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setQuery('')}
              hitSlop={12}>
              <Icon name="close" size={20} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
        {showResults ? (
          <View style={styles.results}>
            {!current ? <Text style={styles.muted}>Searching…</Text> : null}
            {current && results.length === 0 ? (
              <Text style={styles.muted}>No places found. Try another name, or long-press the map.</Text>
            ) : null}
            {(current ? results : []).map((r, i) => (
              <Pressable
                key={`${r.lat},${r.lng},${i}`}
                accessibilityRole="button"
                onPress={() => choose(r)}
                android_ripple={{ color: colors.surfaceMuted }}
                style={styles.resultRow}>
                <Icon name="location_on" size={22} color={colors.textMuted} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.resultName} numberOfLines={1}>
                    {r.name}
                  </Text>
                  {r.detail ? (
                    <Text style={styles.muted} numberOfLines={1}>
                      {r.detail}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      {/* Sheet */}
      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.handle} />
        {dest ? (
          <View style={styles.destCard}>
            <Icon name="sports_score" size={26} color={colors.primary} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.destName} numberOfLines={1}>
                {dest.name}
              </Text>
              <Text style={styles.muted} numberOfLines={1}>
                {routing
                  ? 'Finding the route…'
                  : route
                    ? `${formatKm(route.distanceMeters)} · about ${formatEta(route.durationSeconds)}`
                    : routeError
                      ? 'No road route: you can still roll out'
                      : dest.detail}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change destination"
              onPress={clearDestination}
              hitSlop={12}>
              <Icon name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </View>
        ) : (
          <View style={{ gap: spacing.sm }}>
            <Text style={styles.label}>Quick picks</Text>
            {last ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => choose(last.destination)}
                style={styles.quick}>
                <Icon name="history" size={22} color={colors.textMuted} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.resultName} numberOfLines={1}>
                    Last run: {last.destination.name}
                  </Text>
                  <Text style={styles.muted} numberOfLines={1}>
                    {last.destination.detail}
                  </Text>
                </View>
              </Pressable>
            ) : null}
            <View style={styles.quick}>
              <Icon name="touch_app" size={22} color={colors.textMuted} />
              <Text style={[styles.muted, { flex: 1 }]}>Or long-press the map to drop a pin.</Text>
            </View>
          </View>
        )}

        <Text style={styles.label}>{"Who's rolling"}</Text>
        <View style={styles.crewRow}>
          <Avatar
            initials={initialsOf(profile.displayName)}
            paint={profile.paint}
            photoUrl={profile.photoUri}
            size={40}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.resultName}>Just you</Text>
            <Text style={styles.muted}>{"Solo run. Invite your crew once you're in a circle."}</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !dest || routing }}
          disabled={!dest || routing}
          onPress={rollOut}
          style={[styles.cta, (!dest || routing) && styles.ctaOff]}>
          <Icon
            name="sports_score"
            size={22}
            color={dest && !routing ? colors.onPrimary : colors.textMuted}
          />
          <Text style={[styles.ctaText, (!dest || routing) && { color: colors.textMuted }]}>Roll out</Text>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: spacing.md, gap: spacing.sm },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconBtn: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...type.headline, color: colors.text, textShadowColor: colors.background, textShadowRadius: 8 },
  search: {
    minHeight: touchTarget + 4,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
    paddingVertical: spacing.sm,
  },
  results: {
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outline,
    padding: spacing.sm,
    gap: 2,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touchTarget + 4,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.sm,
  },
  resultName: { ...type.body, fontFamily: fonts.bodyStrong, color: colors.text },
  muted: { ...type.body, color: colors.textMuted },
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
    gap: spacing.sm,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.outline },
  label: { ...type.label, color: colors.textMuted, marginTop: spacing.xs },
  quick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touchTarget,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
  },
  destCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 4,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  destName: { ...type.headline, color: colors.text },
  crewRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cta: {
    minHeight: 56,
    borderRadius: radii.lg,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  ctaOff: { backgroundColor: colors.surfaceMuted },
  ctaText: { ...type.headline, color: colors.onPrimary },
}));
