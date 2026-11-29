// Public OpenStreetMap services (Photon, OSRM) ask clients to identify themselves and
// reject React Native's default "okhttp" user agent (Photon answers 403).
// Generic app id only: no user or device details.
export const APP_USER_AGENT = 'Arangkada/0.0.1 (Android; React Native)';

export function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  return fetch(url, { signal, headers: { 'User-Agent': APP_USER_AGENT, Accept: 'application/json' } }).then(
    async (res) => {
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      return (await res.json()) as T;
    },
  );
}
