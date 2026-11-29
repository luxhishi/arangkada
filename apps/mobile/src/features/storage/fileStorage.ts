// Zustand persistence backed by JSON files in the app's documents folder (no backend this cycle).
import { File, Paths } from 'expo-file-system';
import type { StateStorage } from 'zustand/middleware';

const fileFor = (name: string) => new File(Paths.document, `${name}.json`);

export const fileStorage: StateStorage = {
  async getItem(name) {
    const f = fileFor(name);
    return f.exists ? f.text() : null;
  },
  async setItem(name, value) {
    const f = fileFor(name);
    if (!f.exists) f.create();
    await f.write(value);
  },
  async removeItem(name) {
    const f = fileFor(name);
    if (f.exists) f.delete();
  },
};
