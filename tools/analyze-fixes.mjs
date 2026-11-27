// Analyse an M0 location log pulled from a phone.
//   npm run analyze -- ../docs/m0-data/pixel-run1.jsonl [--from ISO] [--to ISO]
// Reports fix rate, delivery gaps, batching, accuracy and battery drain per hour.
import fs from 'node:fs';

const args = process.argv.slice(2);
const path = args.find((a) => !a.startsWith('--'));
if (!path) {
  console.error('Usage: npm run analyze -- <log.jsonl> [--from ISO] [--to ISO]');
  process.exit(1);
}
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? Date.parse(args[i + 1]) : undefined;
};
const from = opt('--from');
const to = opt('--to');

const lines = fs
  .readFileSync(path, 'utf8')
  .split('\n')
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l));

const events = lines.filter((l) => l.kind === 'event');
const fixes = lines
  .filter((l) => l.kind === 'fix')
  .filter((f) => (from === undefined || f.rx >= from) && (to === undefined || f.rx <= to))
  .sort((a, b) => a.t - b.t);

if (fixes.length < 2) {
  console.log('Not enough fixes to analyse.');
  process.exit(0);
}

const fmt = (ms) => new Date(ms).toISOString().replace('T', ' ').slice(0, 19);
const pct = (n, d) => (d ? ((100 * n) / d).toFixed(1) + '%' : '-');
const quantile = (arr, q) => {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};

const start = fixes[0].t;
const end = fixes.at(-1).t;
const minutes = (end - start) / 60000;

// Gaps between consecutive fix times (GPS side) and receive times (JS side).
const fixGaps = [];
for (let i = 1; i < fixes.length; i++) fixGaps.push((fixes[i].t - fixes[i - 1].t) / 1000);
const rxTimes = [...new Set(fixes.map((f) => f.rx))].sort((a, b) => a - b);
const rxGaps = [];
for (let i = 1; i < rxTimes.length; i++) rxGaps.push((rxTimes[i] - rxTimes[i - 1]) / 1000);

const longGaps = [];
for (let i = 1; i < fixes.length; i++) {
  const g = (fixes[i].t - fixes[i - 1].t) / 1000;
  if (g > 15) longGaps.push({ at: fmt(fixes[i - 1].t), seconds: Math.round(g), appState: fixes[i].appState });
}

const batched = fixes.filter((f) => f.batch > 1).length;
const background = fixes.filter((f) => f.appState !== 'active').length;
const acc = fixes.map((f) => f.acc).filter((a) => typeof a === 'number');

const batt = fixes.filter((f) => typeof f.batt === 'number');
let drainPerHour = null;
if (batt.length >= 2) {
  const hours = (batt.at(-1).t - batt[0].t) / 3_600_000;
  if (hours > 0) drainPerHour = ((batt[0].batt - batt.at(-1).batt) * 100) / hours;
}

console.log(`\nDevice:            ${fixes[0].device}`);
console.log(`Window:            ${fmt(start)} -> ${fmt(end)} UTC (${minutes.toFixed(1)} min)`);
console.log(`Fixes:             ${fixes.length} (${(fixes.length / minutes).toFixed(1)}/min, target ~12-15/min when moving)`);
console.log(`In background:     ${pct(background, fixes.length)} of fixes`);
console.log(`Fix gap (s):       median ${quantile(fixGaps, 0.5).toFixed(1)}, p95 ${quantile(fixGaps, 0.95).toFixed(1)}, max ${Math.max(...fixGaps).toFixed(1)}`);
console.log(`Delivery gap (s):  median ${quantile(rxGaps, 0.5).toFixed(1)}, p95 ${quantile(rxGaps, 0.95).toFixed(1)}, max ${Math.max(...rxGaps).toFixed(1)}`);
console.log(`Batched fixes:     ${pct(batched, fixes.length)}`);
if (acc.length) console.log(`Accuracy (m):      median ${quantile(acc, 0.5).toFixed(0)}, p95 ${quantile(acc, 0.95).toFixed(0)}`);
console.log(
  `Battery:           ${batt.length >= 2 ? `${(batt[0].batt * 100).toFixed(0)}% -> ${(batt.at(-1).batt * 100).toFixed(0)}%` : 'n/a'}` +
    (drainPerHour === null ? '' : `, ${drainPerHour.toFixed(1)}%/h`),
);
console.log(`Gaps > 15 s:       ${longGaps.length}`);
for (const g of longGaps.slice(0, 20)) console.log(`  ${g.at}  ${g.seconds}s  (${g.appState})`);
if (longGaps.length > 20) console.log(`  ...and ${longGaps.length - 20} more`);
if (events.length) {
  console.log('\nEvents:');
  for (const e of events) console.log(`  ${fmt(e.rx)}  ${e.name}${e.detail ? `  ${e.detail}` : ''}`);
}
console.log('\nNote: in "Cruise 4 s / 20 m" mode a parked phone sends few fixes; use "Stress 4 s / 0 m" for locked-desk tests.\n');
