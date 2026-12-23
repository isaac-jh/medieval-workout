// Writes the PWA icons into public/. Run with `npm run icons` after changing the emblem.
import { writeFileSync } from 'node:fs';
import { Grid } from '../src/pixel/grid.ts';
import { drawEmblem } from '../src/pixel/icons.ts';
import { encodePng } from './png.ts';

const BG = '#3a2413';
const icon = (size: number) => {
  const g = new Grid(size, size);
  const e = drawEmblem();
  g.paste(e, Math.floor((size - e.w) / 2), Math.floor((size - e.h) / 2));
  return g;
};
const out = (name: string, data: Buffer) => writeFileSync(new URL(`../public/${name}`, import.meta.url), data);
out('icon-192.png', encodePng(icon(64), 3, BG));
out('icon-512.png', encodePng(icon(64), 8, BG));
out('icon-maskable-512.png', encodePng(icon(64), 8, BG));
out('apple-touch-icon.png', encodePng(icon(60), 3, BG));
