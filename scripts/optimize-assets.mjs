import sharp from 'sharp';
import { readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';

const src = path.resolve('Assets');
const out = path.resolve('public/assets');
await mkdir(out, { recursive: true });
for (const f of await readdir(src)) {
  if (!f.endsWith('.png')) continue;
  const name = f.replace(/\.png$/, '');
  const img = sharp(path.join(src, f));
  const meta = await img.metadata();
  const isHeader = /header|overlay|carriage|travellers/.test(name);
  const width = Math.min(meta.width, isHeader ? 2048 : 1024);
  const info = await img.resize({ width }).webp({ quality: 80, alphaQuality: 90 }).toFile(path.join(out, name + '.webp'));
  console.log(name, `${meta.width}x${meta.height}`, meta.hasAlpha ? 'alpha' : '', '->', Math.round(info.size / 1024) + 'KB');
}

// Portrait hero art for phones (Assets/Mobile/mobile-*.png -> public/assets/mobile-*.webp)
const mobileSrc = path.join(src, 'Mobile');
for (const f of await readdir(mobileSrc)) {
  if (!f.endsWith('.png')) continue;
  const name = f.replace(/\.png$/, '');
  const img = sharp(path.join(mobileSrc, f));
  const meta = await img.metadata();
  const width = Math.min(meta.width, /overlay/.test(name) ? 1400 : 941);
  const info = await img.resize({ width }).webp({ quality: 78, alphaQuality: 90 }).toFile(path.join(out, name + '.webp'));
  console.log(name, `${meta.width}x${meta.height}`, meta.hasAlpha ? 'alpha' : '', '->', Math.round(info.size / 1024) + 'KB');
}
