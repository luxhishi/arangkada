// M0 only: an append-only JSON-lines log of every fix, kept on the phone (no backend this cycle).
// Pull it with `npm run m0:pull` (adb) or the Share button, then run tools/analyze-fixes.mjs.
import { File, Paths } from 'expo-file-system';

export type LoggedFix = {
  kind: 'fix';
  device: string;
  /** GPS fix time (ms). */
  t: number;
  /** When the JS task received it (ms). Gaps here show the OS throttling or killing us. */
  rx: number;
  lat: number;
  lng: number;
  acc: number | null;
  spd: number | null;
  hdg: number | null;
  /** Battery 0–1, or null if unknown. */
  batt: number | null;
  appState: string;
  /** How many fixes arrived in the same task call (batched delivery). */
  batch: number;
};

export type LoggedEvent = {
  kind: 'event';
  device: string;
  rx: number;
  name: string;
  detail?: string;
};

export type LogLine = LoggedFix | LoggedEvent;

const file = () => new File(Paths.document, 'm0-log.jsonl');

// Serialise appends so lines from overlapping task calls never interleave.
let queue: Promise<void> = Promise.resolve();

export function appendLines(lines: LogLine[]): Promise<void> {
  if (lines.length === 0) return queue;
  const text = lines.map((l) => JSON.stringify(l)).join('\n') + '\n';
  queue = queue
    .then(async () => {
      const f = file();
      if (!f.exists) f.create();
      await f.write(text, { append: true });
    })
    .catch((e: unknown) => console.warn('[fixLog] append failed', e));
  return queue;
}

export function logEvent(device: string, name: string, detail?: string): Promise<void> {
  return appendLines([{ kind: 'event', device, rx: Date.now(), name, detail }]);
}

export async function readLog(): Promise<LogLine[]> {
  const f = file();
  if (!f.exists) return [];
  const text = await f.text();
  return text
    .split('\n')
    .filter((l) => l.trim().length > 0)
    .map((l) => JSON.parse(l) as LogLine);
}

export function logUri(): string {
  return file().uri;
}

export function clearLog(): void {
  const f = file();
  if (f.exists) f.delete();
}
