import { deflateSync, crc32 } from 'node:zlib';
import type { Grid } from '../src/pixel/grid.ts';

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

/** Encodes a grid as an RGB PNG, scaled up with hard pixel edges. */
export function encodePng(grid: Grid, scale: number, background: string): Buffer {
  const [w, h] = [grid.w * scale, grid.h * scale];
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const hex = grid.get(Math.floor(x / scale), Math.floor(y / scale)) ?? background;
    raw.writeUIntBE(parseInt(hex.slice(1, 7), 16), y * (w * 3 + 1) + 1 + x * 3, 3);
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}
