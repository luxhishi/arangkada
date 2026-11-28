// Renders tools/demo/index.html frame by frame with the installed Microsoft Edge,
// then encodes an MP4 (and a GIF) with ffmpeg.
//   node demo/render.mjs [--fps 30] [--out ../design/demo] [--frames-only] [--at 12.5]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : def;
};
const fps = Number(opt('--fps', 30));
const outDir = path.resolve(here, opt('--out', '../../design/demo'));
const at = opt('--at', null); // render a single still for checking
const ffmpeg = process.env.FFMPEG ?? 'ffmpeg';

const framesDir = path.join(here, 'frames');
fs.rmSync(framesDir, { recursive: true, force: true });
fs.mkdirSync(framesDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  channel: 'msedge',
  args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('console', (m) => console.log('[page]', m.text()));
await page.goto(pathToFileURL(path.join(here, 'index.html')).href);
await page.evaluate(() => window.ready);
const duration = await page.evaluate(() => window.DURATION);

if (at !== null) {
  // Comma-separated times; frames before each are stepped through so stateful animations settle.
  const times = at.split(',').map(Number);
  let cur = 0;
  for (const t of times) {
    for (; cur < t; cur += 1 / fps) await page.evaluate((x) => window.renderAt(x), cur);
    await page.evaluate((x) => window.renderAt(x), t);
    const still = path.join(here, `still-${t}.png`);
    await page.screenshot({ path: still });
    console.log('still:', still);
  }
  await browser.close();
  process.exit(0);
}

const total = Math.round(duration * fps);
console.log(`rendering ${total} frames @ ${fps} fps (${duration}s)`);
for (let i = 0; i < total; i++) {
  await page.evaluate((t) => window.renderAt(t), i / fps);
  await page.screenshot({ path: path.join(framesDir, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
  if (i % 60 === 0) console.log(`  ${i}/${total}`);
}
await browser.close();

const mp4 = path.join(outDir, 'ridealong-demo.mp4');
execFileSync(ffmpeg, ['-y', '-v', 'error', '-framerate', String(fps), '-i', path.join(framesDir, '%05d.jpg'),
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4], { stdio: 'inherit' });

const gif = path.join(outDir, 'ridealong-demo.gif');
execFileSync(ffmpeg, ['-y', '-v', 'error', '-i', mp4, '-vf',
  'fps=10,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle',
  gif], { stdio: 'inherit' });

for (const f of [mp4, gif]) console.log(`${f}  ${(fs.statSync(f).size / 1e6).toFixed(1)} MB`);
