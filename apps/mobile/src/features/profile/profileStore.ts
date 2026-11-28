// Your driver profile and car, kept on this phone (no backend this cycle).
// Shape matches the planned `profiles` table so it can sync to Supabase later.
import { File, Paths } from 'expo-file-system';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import type { PaintColor } from '@/theme/paint';

export type BodyStyle = 'hatchback' | 'coupe' | 'sedan' | 'wagon' | 'suv' | 'pickup';

export const BODY_STYLES: { id: BodyStyle; label: string }[] = [
  { id: 'hatchback', label: 'Hatchback' },
  { id: 'coupe', label: 'Coupe' },
  { id: 'sedan', label: 'Sedan' },
  { id: 'wagon', label: 'Wagon' },
  { id: 'suv', label: 'SUV' },
  { id: 'pickup', label: 'Pickup' },
];

export type Profile = {
  displayName: string;
  /** Local file URI of the profile photo, or null for initials. */
  photoUri: string | null;
  carModel: string;
  carYear: string;
  bodyStyle: BodyStyle;
  paint: PaintColor;
};

export const EMPTY_PROFILE: Profile = {
  displayName: '',
  photoUri: null,
  carModel: '',
  carYear: '',
  bodyStyle: 'hatchback',
  paint: 'blue',
};

/** "Isaiah Palma" -> "IP", "Isaiah" -> "IS", "" -> "ME". */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'ME';
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return (words[0]![0]! + words[1]![0]!).toUpperCase();
}

export function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? '';
}

/** Car tag shown on markers and lists: "IP · RX-8". */
export function carTag(p: Profile): string {
  const car = p.carModel.trim();
  return car ? `${initialsOf(p.displayName)} · ${car}` : initialsOf(p.displayName);
}

// Zustand persistence backed by a JSON file in the app's documents folder.
const fileStorage: StateStorage = {
  async getItem(name) {
    const f = new File(Paths.document, `${name}.json`);
    return f.exists ? f.text() : null;
  },
  async setItem(name, value) {
    const f = new File(Paths.document, `${name}.json`);
    if (!f.exists) f.create();
    await f.write(value);
  },
  async removeItem(name) {
    const f = new File(Paths.document, `${name}.json`);
    if (f.exists) f.delete();
  },
};

type ProfileState = {
  profile: Profile;
  /** False until the saved profile has been read from disk. */
  hydrated: boolean;
  save(next: Profile): Promise<void>;
};

export const useProfile = create<ProfileState>()(
  persist(
    (set) => ({
      profile: EMPTY_PROFILE,
      hydrated: false,
      async save(next) {
        set({ profile: { ...next, photoUri: await keepPhoto(next.photoUri) } });
      },
    }),
    {
      name: 'profile',
      storage: createJSONStorage(() => fileStorage),
      partialize: (s) => ({ profile: s.profile }),
      onRehydrateStorage: () => () => useProfile.setState({ hydrated: true }),
    },
  ),
);

/** Copies a picked photo out of the picker's temporary cache into app storage. */
async function keepPhoto(uri: string | null): Promise<string | null> {
  if (!uri || uri.startsWith(Paths.document.uri)) return uri;
  const src = new File(uri);
  const dest = new File(Paths.document, `avatar-${Date.now()}.jpg`);
  await src.copy(dest);
  return dest.uri;
}
