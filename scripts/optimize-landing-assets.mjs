// Scroll landing: export each scene's registered layers (1440×1024, never cropped) to WebP,
// at full size, plus the form background.
import sharp from 'sharp';
import { readdir, mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const src = path.resolve('Scroll landing/Assets');
const out = path.resolve('landing/public');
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
// Optional background music: copy the Pixabay track if it's in the assets folder.
const track = (await readdir(src)).find((f) => /wandering-knight.*\.mp3$/i.test(f));
if (track) {
  await mkdir(path.join(out, 'music'), { recursive: true });
  const dest = path.join(out, 'music', 'the-wandering-knight.mp3');
  try {
    // 128 kbps is plenty for quiet background music and halves the download on phones.
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(src, track), '-vn', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '128k', dest]);
    console.log('music', track, '-> 128 kbps');
  } catch {
    await copyFile(path.join(src, track), dest); // no ffmpeg: use the file as it is
    console.log('music', track, '(copied as is; install ffmpeg to re-encode)');
  }
} else console.log('music: no *wandering-knight*.mp3 in', src);
console.log('total', Math.round(total / 1024 / 1024 * 10) / 10 + 'MB');
