// Copies the M0 log off a USB-connected phone (debug build only) into docs/m0-data/.
//   npm run pull -- <run-name> [--serial <adb serial>]
// e.g. npm run pull -- samsung-a54-stress-locked
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith('--'));
const serialIdx = args.indexOf('--serial');
const serial = serialIdx >= 0 ? args[serialIdx + 1] : undefined;
if (!name || !/^[\w.-]+$/.test(name)) {
  console.error('Usage: npm run pull -- <run-name> [--serial <adb serial>]  (letters, digits, - _ . only)');
  process.exit(1);
}

const adbArgs = [...(serial ? ['-s', serial] : []), 'exec-out', 'run-as', 'com.arangkada.app', 'cat', 'files/m0-log.jsonl'];
const data = execFileSync('adb', adbArgs, { maxBuffer: 256 * 1024 * 1024 });

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'm0-data');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `${name}.jsonl`);
fs.writeFileSync(out, data);
console.log(`Saved ${data.length} bytes to ${out}`);
