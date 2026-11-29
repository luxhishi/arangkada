// Emergency contacts, kept only on this phone.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { fileStorage } from '@/features/storage/fileStorage';

export type EmergencyContact = { id: string; name: string; phone: string };

export const MAX_CONTACTS = 3;

type SosState = {
  contacts: EmergencyContact[];
  addContact(name: string, phone: string): void;
  removeContact(id: string): void;
};

export const useSos = create<SosState>()(
  persist(
    (set, get) => ({
      contacts: [],
      addContact(name, phone) {
        if (get().contacts.length >= MAX_CONTACTS) return;
        set({
          contacts: [
            ...get().contacts,
            { id: `c-${Date.now()}`, name: name.trim(), phone: cleanPhone(phone) },
          ],
        });
      },
      removeContact(id) {
        set({ contacts: get().contacts.filter((c) => c.id !== id) });
      },
    }),
    { name: 'sos', storage: createJSONStorage(() => fileStorage) },
  ),
);

/** Keeps digits and a leading +, e.g. "0917 123 4567" -> "09171234567". */
export function cleanPhone(raw: string): string {
  const t = raw.trim();
  return (t.startsWith('+') ? '+' : '') + t.replace(/\D/g, '');
}

/** Philippine mobile (09xx / +639xx, 11–13 digits) or any 7–15 digit number. */
export function isValidPhone(raw: string): boolean {
  const digits = cleanPhone(raw).replace('+', '');
  return digits.length >= 7 && digits.length <= 15;
}
