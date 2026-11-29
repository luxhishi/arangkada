// The only file that talks to the map SDK (MapLibre today). Swapping to Mapbox later
// means changing this file, not the screens.
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
  type CameraRef,
  type LngLat,
  type LngLatBounds,
} from '@maplibre/maplibre-react-native';
import { forwardRef, useImperativeHandle, useMemo, useRef, type ReactElement, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { colors } from '@/theme/tokens';

/** Free dark vector tiles, no account or key (OpenStreetMap data via OpenFreeMap). */
export const DARK_STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';

export type LatLng = { lat: number; lng: number };
export type Padding = { top: number; right: number; bottom: number; left: number };

export type RideMapHandle = {
  /** Smoothly moves the camera to a point. */
  flyTo(point: LatLng, zoom?: number): void;
  /** Frames all the points, leaving room for overlays. */
  fitTo(points: LatLng[], padding?: Padding): void;
};

type Props = {
  initialCenter: LatLng;
  initialZoom?: number;
  /** Keeps the attribution clear of overlays such as the bottom sheet. */
  attributionBottomInset?: number;
  /** Orange route line (the cruise route). */
  route?: LatLng[] | null;
  /** Long-press on the map, e.g. to drop a destination pin. */
  onLongPress?: (point: LatLng) => void;
  children?: ReactNode;
};

const toLngLat = (p: LatLng): LngLat => [p.lng, p.lat];

type Move =
  { kind: 'fly'; point: LatLng; zoom: number } | { kind: 'fit'; points: LatLng[]; padding: Padding };

export const RideMap = forwardRef<RideMapHandle, Props>(function RideMap(
  { initialCenter, initialZoom = 12, attributionBottomInset = 8, route, onLongPress, children },
  ref,
) {
  const camera = useRef<CameraRef>(null);
  const loaded = useRef(false);
  // A move asked for before the map finished loading would be lost; replay it on load.
  const pending = useRef<Move | null>(null);

  const run = (m: Move) => {
    if (m.kind === 'fly') {
      camera.current?.easeTo({ center: toLngLat(m.point), zoom: m.zoom, duration: 600 });
      return;
    }
    if (m.points.length === 0) return;
    if (m.points.length === 1) {
      camera.current?.easeTo({ center: toLngLat(m.points[0]!), zoom: 15, duration: 600 });
      return;
    }
    const lngs = m.points.map((p) => p.lng);
    const lats = m.points.map((p) => p.lat);
    const bounds: LngLatBounds = [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
    camera.current?.fitBounds(bounds, { padding: m.padding, duration: 700 });
  };

  const request = (m: Move) => {
    if (loaded.current) run(m);
    else pending.current = m;
  };

  useImperativeHandle(ref, () => ({
    flyTo(point, zoom = 15) {
      request({ kind: 'fly', point, zoom });
    },
    fitTo(points, padding = { top: 120, right: 60, bottom: 320, left: 60 }) {
      request({ kind: 'fit', points, padding });
    },
  }));

  const onLoaded = () => {
    loaded.current = true;
    if (pending.current) {
      run(pending.current);
      pending.current = null;
    }
  };

  const routeGeoJson = useMemo(
    () =>
      route && route.length > 1
        ? ({
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: route.map(toLngLat) },
          } as const)
        : null,
    [route],
  );

  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle={DARK_STYLE_URL}
      logo={false}
      compass={false}
      attribution
      attributionPosition={{ bottom: attributionBottomInset, left: 8 }}
      touchPitch={false}
      onLongPress={
        onLongPress
          ? (e) => onLongPress({ lng: e.nativeEvent.lngLat[0], lat: e.nativeEvent.lngLat[1] })
          : undefined
      }
      onDidFinishLoadingMap={onLoaded}>
      <Camera ref={camera} initialViewState={{ center: toLngLat(initialCenter), zoom: initialZoom }} />
      {routeGeoJson ? (
        <GeoJSONSource id="route" data={routeGeoJson}>
          <Layer
            id="route-glow"
            type="line"
            style={{
              lineColor: colors.primary,
              lineWidth: 14,
              lineOpacity: 0.25,
              lineCap: 'round',
              lineJoin: 'round',
            }}
          />
          <Layer
            id="route-line"
            type="line"
            style={{ lineColor: colors.primary, lineWidth: 5, lineCap: 'round', lineJoin: 'round' }}
          />
        </GeoJSONSource>
      ) : null}
      {children}
    </Map>
  );
});

/** A React view pinned to a map coordinate (avatars, the destination pin). */
export function MapPin({ id, at, children }: { id: string; at: LatLng; children: ReactElement }) {
  return (
    <Marker id={id} lngLat={toLngLat(at)} anchor="bottom">
      {children}
    </Marker>
  );
}
