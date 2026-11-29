import type { DirectionsService } from './DirectionsService';
import { OsrmDirectionsService } from './OsrmDirectionsService';

export const directionsService: DirectionsService = new OsrmDirectionsService();
export type { DirectionsService, LatLng, Route } from './DirectionsService';
