// A pretend crew for building and testing crew features before circles and the backend
// exist. On in development builds only; release builds start with no circle.
import type { Circle } from './types';

/** Mock crew on (dev builds) or off. Flip to false to test the "no circle yet" states. */
export const MOCK_CREW_ENABLED = __DEV__;

/** Invites to the mock crew accept themselves, one after another, starting after this. */
export const MOCK_ACCEPT_FIRST_MS = 1200;
/** ...and this far apart. */
export const MOCK_ACCEPT_STEP_MS = 900;

const MIN = 60_000;

/** Four drivers around Bacolod. Kat is in Ghost Mode, to cover hidden members. */
export function makeMockCircle(now = Date.now()): Circle {
  return {
    id: 'mock-circle',
    name: 'Bacolod Night Crew',
    inviteCode: 'BCD-NIGHT',
    members: [
      {
        id: 'mock-migs',
        displayName: 'Migs Santos',
        photoUri: null,
        carModel: 'Honda Civic EK',
        carYear: '1999',
        bodyStyle: 'hatchback',
        paint: 'yellow',
        role: 'owner',
        sharing: true,
        position: { lat: 10.6778, lng: 122.9548, updatedAt: now - 1 * MIN },
        place: 'On Lacson Street',
      },
      {
        id: 'mock-bea',
        displayName: 'Bea Lim',
        photoUri: null,
        carModel: 'Toyota GR86',
        carYear: '2023',
        bodyStyle: 'coupe',
        paint: 'purple',
        role: 'member',
        sharing: true,
        position: { lat: 10.6716, lng: 122.9421, updatedAt: now - 3 * MIN },
        place: 'At SM City Bacolod',
      },
      {
        id: 'mock-paolo',
        displayName: 'Paolo Reyes',
        photoUri: null,
        carModel: 'Mitsubishi Lancer',
        carYear: '2008',
        bodyStyle: 'sedan',
        paint: 'green',
        role: 'member',
        sharing: true,
        position: { lat: 10.6669, lng: 122.9497, updatedAt: now - 7 * MIN },
        place: 'At Bacolod Public Plaza',
      },
      {
        id: 'mock-kat',
        displayName: 'Kat Villanueva',
        photoUri: null,
        carModel: 'Ford Ranger',
        carYear: '2020',
        bodyStyle: 'pickup',
        paint: 'white',
        role: 'member',
        sharing: false,
        position: null,
        place: null,
      },
    ],
  };
}
