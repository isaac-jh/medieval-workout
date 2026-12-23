import { Grid } from './grid.ts';

export const SCENE_W = 120;
export const SCENE_H = 116;
const WALL_H = 86;
const PLANK = ['#5d3b1e', '#64411f', '#573619', '#6a4523'];

/** Log-cabin training hall. The still part is drawn once; torches and stars flicker on top. */
let base: Grid | undefined;
function still(): Grid {
  if (base) return base;
  const g = new Grid(SCENE_W, SCENE_H);
  for (let y = 0; y < WALL_H; y++) {
    const row = Math.floor(y / 9);
    for (let x = 0; x < SCENE_W; x++) {
      const edge = y % 9 === 8;
      const joint = (x + row * 37) % 52 === 0;
      const grain = (x * 7 + row * 31 + (y % 9) * 13) % 29 === 0;
      g.set(x, y, edge ? '#371f0e' : joint ? '#3f2511' : y % 9 === 0 ? '#79512a' : grain ? '#4c2e15' : PLANK[row % 4]!);
    }
  }
  for (const x of [0, 112]) { g.rect(x, 0, 8, WALL_H, '#452a13'); g.rect(x + 1, 0, 2, WALL_H, '#6b4621'); g.rect(x + 7, 0, 1, WALL_H, '#2a180a'); }
  g.rect(0, 0, SCENE_W, 6, '#452a13'); g.rect(0, 1, SCENE_W, 1, '#6b4621'); g.rect(0, 6, SCENE_W, 1, '#2a180a');
  // window
  g.rect(48, 12, 24, 24, '#2a180a'); g.rect(49, 13, 22, 22, '#8f5f30'); g.rect(51, 15, 18, 18, '#17223f');
  g.rect(51, 27, 18, 6, '#1d3a35'); g.rect(53, 25, 4, 3, '#1d3a35'); g.rect(61, 24, 5, 4, '#1d3a35');
  g.disc(64, 19, 2, '#f4ecc6'); g.set(65, 18, '#17223f');
  g.rect(59, 15, 2, 18, '#8f5f30'); g.rect(51, 23, 18, 2, '#8f5f30');
  // shield and swords
  g.line(16, 56, 30, 40, '#aeb8c4', 1); g.line(30, 56, 16, 40, '#aeb8c4', 1);
  g.disc(23, 48, 6, '#2a180a'); g.disc(23, 48, 5, '#a83232'); g.rect(22, 43, 2, 11, '#e8c14a'); g.rect(18, 47, 11, 2, '#e8c14a');
  // banner
  g.rect(90, 38, 14, 2, '#e8c14a'); g.rect(91, 40, 12, 18, '#2f5194'); g.rect(91, 58, 4, 3, '#2f5194'); g.rect(99, 58, 4, 3, '#2f5194');
  g.rect(94, 46, 6, 1, '#e8c14a'); g.rect(93, 44, 2, 5, '#e8c14a'); g.rect(99, 44, 2, 5, '#e8c14a');
  // floor
  for (let y = WALL_H; y < SCENE_H; y++) for (let x = 0; x < SCENE_W; x++) {
    const row = Math.floor((y - WALL_H) / 6);
    g.set(x, y, (y - WALL_H) % 6 === 5 || (x + row * 23) % 40 === 0 ? '#4a2f17' : (x * 5 + y * 11) % 37 === 0 ? '#7b5329' : row % 2 ? '#8a5f31' : '#91663a');
  }
  g.rect(0, WALL_H, SCENE_W, 1, '#2a180a');
  // rug
  for (let y = 0; y < 14; y++) { const inset = Math.abs(y - 7); g.rect(28 + inset, 96 + y, 64 - inset * 2, 1, y < 2 || y > 11 ? '#e0b34c' : y % 4 < 2 ? '#7e2430' : '#932d39'); }
  // barrel and weights
  g.rect(9, 72, 14, 22, '#2a180a'); g.rect(10, 73, 12, 20, '#94632f'); for (const x of [13, 17]) g.rect(x, 73, 1, 20, '#66411c');
  g.rect(10, 76, 12, 2, '#7d8998'); g.rect(10, 88, 12, 2, '#7d8998');
  g.rect(94, 88, 18, 2, '#aeb8c4');
  for (const x of [95, 107]) { g.rect(x, 82, 4, 14, '#14161a'); g.rect(x + 1, 83, 2, 12, '#434853'); }
  base = g;
  return g;
}

export function drawScene(tick: number): Grid {
  const g = new Grid(SCENE_W, SCENE_H);
  g.paste(still(), 0, 0);
  for (const [i, x] of [38, 80].entries()) {
    const f = Math.floor(tick / 2 + i * 3) % 4;
    for (let y = 12; y < 44; y++) for (let dx = -12; dx <= 12; dx++) { // warm glow
      if (dx * dx + (y - 26) ** 2 < 110 + f * 8 && (dx + y) % 2 === 0 && (x + dx < 48 || x + dx > 71)) g.set(x + dx, y, '#8f5b28');
    }
    g.rect(x - 1, 28, 3, 10, '#3a2210'); g.rect(x - 2, 27, 5, 2, '#7d8998');
    g.rect(x - 1, 22, 3, 5, '#f08a30'); g.rect(x, 20 - (f % 2), 1, 7, '#f7c948'); g.set(x + (f < 2 ? 1 : -1), 20 + (f % 2), '#f08a30'); g.set(x, 25, '#fff3b0');
  }
  for (const [i, [x, y]] of ([[53, 17], [57, 20], [67, 24], [55, 22]] as const).entries()) if ((tick + i * 7) % 24 > 3) g.set(x, y, '#dfe8ff');
  return g;
}
