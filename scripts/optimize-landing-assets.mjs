// Scroll landing: export each scene's registered layers (1440×1024, never cropped) to WebP,
// at full size, plus the form background.
import sharp from 'sharp';
import { readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';

const src = path.resolve('Scroll landing/Assets');
const out = path.resolve('public/landing');
let total = 0;

async function save(file, dest, width) {
  const info = await sharp(file).resize({ width }).webp({ quality: 80, alphaQuality: 90, effort: 5 }).toFile(dest);
  total += info.size;
  return Math.round(info.size / 1024);
}

// One folder per scene; a "mesh-free" rebuild replaces the older layers of the same scene.
const dirs = new Map();
for (const d of (await readdir(src)).filter((d) => /^scene-0\d-/.test(d) && !d.endsWith('.png')).sort()) {
  const n = d.match(/scene-0(\d)/)[1];
  if (!dirs.has(n) || d.includes('mesh-free')) dirs.set(n, d);
}
for (const [n, dir] of [...dirs].sort()) {
  const layersDir = path.join(src, dir, 'layers');
  await mkdir(path.join(out, `s${n}`), { recursive: true });
  for (const f of (await readdir(layersDir)).filter((f) => f.endsWith('.png')).sort()) {
    const id = f.slice(0, 2);
    const a = await save(path.join(layersDir, f), path.join(out, `s${n}`, `${id}.webp`), 1440);
    console.log(`s${n}/${id}  ${f}  ${a}KB`);
  }
}
const bg = path.join(src, 'scene-06-the-form-background.png');
console.log('form-bg', (await save(bg, path.join(out, 'form-bg.webp'), 1487)) + 'KB');
console.log('total', Math.round(total / 1024 / 1024 * 10) / 10 + 'MB');
