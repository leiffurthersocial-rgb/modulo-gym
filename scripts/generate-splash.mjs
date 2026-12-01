// Generates iOS launch screens (apple-touch-startup-image) that match the
// in-app launch animation: a dark screen with the ember tile, centred, at the
// same size (in CSS px) the animation starts from. The "M" is drawn in by the
// animation, so the splash shows the tile only.
//
// Usage: node scripts/generate-splash.mjs   (reads the <link> tags in index.html)
import { readFileSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';

const BG = '#0A0A0B';
const TILE_CSS = 104; // keep in sync with --launch-tile in index.html
const html = readFileSync('index.html', 'utf8');
const re = /<link rel="apple-touch-startup-image" media="[^"]*device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)\) and \(orientation: (portrait|landscape)\)" href="\/(splash\/[^"]+)">/g;

const tileSvg = (px) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FF7A3D"/><stop offset="0.5" stop-color="#E5461A"/><stop offset="1" stop-color="#B32E09"/>
    </linearGradient>
    <radialGradient id="s" cx="0.22" cy="0.12" r="0.85">
      <stop offset="0" stop-color="#fff" stop-opacity="0.28"/><stop offset="0.55" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" rx="230" fill="url(#g)"/>
  <rect width="1024" height="1024" rx="230" fill="url(#s)"/>
</svg>`;

mkdirSync('public/splash', { recursive: true });
let n = 0;
for (const m of html.matchAll(re)) {
  const [, dw, dh, dpr, orient, href] = m;
  const r = Number(dpr);
  const [w, h] = orient === 'portrait' ? [Number(dw) * r, Number(dh) * r] : [Number(dh) * r, Number(dw) * r];
  const tile = TILE_CSS * r;
  await sharp({ create: { width: w, height: h, channels: 3, background: BG } })
    .composite([{ input: Buffer.from(tileSvg(tile)), left: Math.round((w - tile) / 2), top: Math.round((h - tile) / 2) }])
    .png({ compressionLevel: 9 })
    .toFile(`public/${href}`);
  n++;
}
console.log(`Generated ${n} splash screens`);
