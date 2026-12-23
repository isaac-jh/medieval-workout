/** A tiny pixel surface. No DOM, so the same art can be drawn on a canvas or written to a PNG. */
export class Grid {
  readonly w: number;
  readonly h: number;
  readonly px: (string | null)[];
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.px = new Array(w * h).fill(null);
  }
  get(x: number, y: number): string | null {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.px[y * this.w + x]!;
  }
  set(x: number, y: number, c: string | null): void {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c;
  }
  rect(x: number, y: number, w: number, h: number, c: string | null): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  disc(cx: number, cy: number, r: number, c: string): void {
    for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) {
      if (x * x + y * y <= r * r + 0.5) this.set(cx + x, cy + y, c);
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: string, thick = 1): void {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
    const o = (thick - 1) / 2;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n - o);
      const y = Math.round(y0 + ((y1 - y0) * i) / n - o);
      this.rect(x, y, thick, thick, c);
    }
  }
  /** Draws rows of characters, looking each one up in `key`; unknown characters are transparent. */
  art(x: number, y: number, rows: string[], key: Record<string, string>): void {
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (key[ch]) this.set(x + i, y + j, key[ch]); }));
  }
  outline(c: string): void {
    const src = this.px.slice();
    const at = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && src[y * this.w + x];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) this.set(x, y, c);
    }
  }
  paste(g: Grid, dx: number, dy: number): void {
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      const c = g.px[y * g.w + x];
      if (c) this.set(x + dx, y + dy, c);
    }
  }
  paint(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, this.w, this.h);
    this.px.forEach((c, i) => {
      if (!c) return;
      ctx.fillStyle = c;
      ctx.fillRect(i % this.w, Math.floor(i / this.w), 1, 1);
    });
  }
}
