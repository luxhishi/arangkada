// The only file that talks to the map SDK (MapLibre today). Swapping to Mapbox later
// means changing this file, not the screens.
import { Camera, Map, Marker, type CameraRef, type LngLat } from '@maplibre/maplibre-react-native';
import { forwardRef, useImperativeHandle, useRef, type ReactElement, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';

/** Free dark vector tiles, no account or key (OpenStreetMap data via OpenFreeMap). */
export const DARK_STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';

export type LatLng = { lat: number; lng: number };

export type RideMapHandle = {
  /** Smoothly moves the camera to a point. */
  flyTo(point: LatLng, zoom?: number): void;
};

type Props = {
  initialCenter: LatLng;
  initialZoom?: number;
  /** Keeps the attribution clear of overlays such as the bottom sheet. */
  attributionBottomInset?: number;
  children?: ReactNode;
};

const toLngLat = (p: LatLng): LngLat => [p.lng, p.lat];

export const RideMap = forwardRef<RideMapHandle, Props>(function RideMap(
  { initialCenter, initialZoom = 12, attributionBottomInset = 8, children },
  ref,
) {
  const camera = useRef<CameraRef>(null);
  const loaded = useRef(false);
  // A move asked for before the map finished loading would be lost; replay it on load.
  const pending = useRef<{ point: LatLng; zoom: number } | null>(null);

  const move = (point: LatLng, zoom: number) => {
    camera.current?.easeTo({ center: toLngLat(point), zoom, duration: 600 });
  };

  useImperativeHandle(ref, () => ({
    flyTo(point, zoom = 15) {
      if (loaded.current) move(point, zoom);
      else pending.current = { point, zoom };
    },
  }));

  const onLoaded = () => {
    loaded.current = true;
    if (pending.current) {
      move(pending.current.point, pending.current.zoom);
      pending.current = null;
    }
  };

  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle={DARK_STYLE_URL}
      logo={false}
      compass={false}
      attribution
      attributionPosition={{ bottom: attributionBottomInset, left: 8 }}
      touchPitch={false}
      onDidFinishLoadingMap={onLoaded}>
      <Camera ref={camera} initialViewState={{ center: toLngLat(initialCenter), zoom: initialZoom }} />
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
