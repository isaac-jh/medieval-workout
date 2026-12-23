import type { Avatar } from '../types.ts';
import { Grid } from './grid.ts';

export const AVATAR_W = 40;
export const AVATAR_H = 46;

type Shade = [base: string, dark: string];
export const SKIN: Record<Avatar['skin'], Shade> = {
  pale: ['#fbe3d0', '#e5bfa4'], light: ['#f2c9a1', '#d49f74'], tan: ['#d9a06b', '#b57c49'],
  brown: ['#a66a3f', '#80492a'], dark: ['#6f432a', '#4f2d1c'],
};
export const HAIR: Record<Avatar['hairColor'], Shade> = {
  black: ['#3a3340', '#241f2b'], brown: ['#7b4a28', '#56311a'], blond: ['#f0c95a', '#c4952f'], red: ['#c4472b', '#8e2d1c'],
  silver: ['#d5dbe3', '#9ba6b5'], blue: ['#4a78c8', '#2f5194'], green: ['#4f9a55', '#326b3b'],
};
interface JobLook { main: Shade; trim: string; robe: boolean }
const JOB: Record<Avatar['job'], JobLook> = {
  knight: { main: ['#a83232', '#741f25'], trim: '#e8c14a', robe: false },
  mage: { main: ['#5b3fa0', '#3c2872'], trim: '#7fe0f0', robe: true },
  archer: { main: ['#3f7d3a', '#285627'], trim: '#e0b050', robe: false },
  priest: { main: ['#e9e2cf', '#bcb196'], trim: '#e8b93a', robe: true },
  rogue: { main: ['#454058', '#2c283c'], trim: '#d0485a', robe: false },
  smith: { main: ['#9a5a2c', '#6b3b1b'], trim: '#f08a30', robe: false },
};
const COTTON: Shade = ['#d9c7a0', '#b39e74'];
const LEATHER: Shade = ['#80522c', '#5b381c'];
const IRON: Shade = ['#b9c3cf', '#7d8998'];
const GOLD: Shade = ['#f4cf56', '#bd8a26'];
const WOOD: Shade = ['#94632f', '#66411c'];
const INK = '#1c1210';

/** Draws the avatar facing the viewer. `tier` 0-6 only changes clothing; `tick` drives idle motion. */
export function drawAvatar(a: Avatar, tier: number, tick: number): Grid {
  const g = new Grid(AVATAR_W, AVATAR_H);
  const job = JOB[a.job];
  const [skin, skinD] = SKIN[a.skin];
  const [hair, hairD] = HAIR[a.hairColor];
  const [main, mainD] = tier === 0 ? COTTON : job.main;
  const metal = tier >= 5 ? GOLD : IRON;
  const female = a.gender === 'female';
  const bob = Math.floor(tick / 5) % 2;
  const blink = tick % 34 < 2;
  const y = 2 + bob; // everything above the legs breathes

  // cape
  if (tier >= 4) {
    const [c, d] = tier >= 5 ? [job.trim, mainD] : [mainD, INK];
    g.rect(11, y + 20, 18, 17, c);
    g.rect(10, y + 25, 20, 13 - bob, c);
    for (const x of [12, 16, 23, 27]) g.rect(x, y + 27, 1, 11 - bob, d);
  }
  // hair behind the head
  if (a.hair === 'long') g.rect(11, y + 9, 18, 17, hairD);
  if (a.hair === 'ponytail') { g.rect(27, y + 7, 4, 4, hair); g.rect(28, y + 10, 4, 10, hairD); g.rect(29, y + 20, 2, 2, hairD); }
  if (a.hair === 'braid') for (const x of [11, 27]) for (let i = 0; i < 4; i++) {
    g.rect(x, y + 14 + i * 3, 2, 2, hair); g.rect(x, y + 16 + i * 3, 2, 1, hairD);
  }

  // legs
  const pants: Shade = tier === 0 ? ['#8a7452', '#6a583b'] : tier >= 5 && !job.robe ? metal : ['#4d4038', '#352b26'];
  const boots = tier >= 5 ? metal : LEATHER;
  for (const x of [15, 21]) {
    g.rect(x, 34, 4, 7, pants[0]);
    g.rect(x + 3, 34, 1, 7, pants[1]);
    g.rect(x, tier >= 2 ? 38 : 41, 4, tier >= 2 ? 5 : 2, boots[0]);
    g.rect(x, 42, 4, 1, boots[1]);
    if (tier >= 2) g.rect(x, 38, 4, 1, boots[1]);
  }

  // torso
  const [tx, tw] = female ? [15, 10] : [14, 12];
  g.rect(tx, y + 20, tw, 13, main);
  g.rect(tx + tw - 2, y + 20, 2, 13, mainD);
  if (job.robe && tier > 0) {
    g.rect(13, y + 30, 14, 9 - bob, main);
    g.rect(12, y + 36, 16, 4 - bob, main);
    for (const x of [16, 20, 25]) g.rect(x, y + 32, 1, 8 - bob, mainD);
    if (tier >= 3) g.rect(12, 41, 16, 1, job.trim);
  } else {
    g.rect(13, y + 31, 14, female ? 6 : 4, main);
    for (const x of [16, 23]) g.rect(x, y + 32, 1, female ? 5 : 3, mainD);
    if (tier >= 3) g.rect(13, y + (female ? 36 : 34), 14, 1, job.trim);
  }
  if (tier === 0) { g.rect(18, y + 20, 4, 1, skin); g.rect(19, y + 21, 2, 2, skin); g.set(19, y + 23, mainD); g.set(20, y + 23, mainD); }
  if (tier === 1 || tier === 2) { g.rect(tx, y + 20, 3, 10, LEATHER[0]); g.rect(tx + tw - 3, y + 20, 3, 10, LEATHER[1]); }
  if (tier >= 3) { // breastplate, stole or strap
    if (job.robe) { g.rect(16, y + 20, 2, 17, job.trim); g.rect(22, y + 20, 2, 17, job.trim); }
    else if (a.job === 'knight') { g.rect(tx, y + 20, tw, 8, metal[0]); g.rect(19, y + 21, 1, 7, metal[1]); g.rect(tx, y + 28, tw, 1, metal[1]); }
    else if (a.job === 'smith') { g.rect(tx + 2, y + 21, tw - 4, 14, LEATHER[0]); g.rect(tx + 2, y + 21, tw - 4, 1, metal[0]); }
    else g.line(tx + 1, y + 20, tx + tw - 2, y + 29, LEATHER[0], 2);
  }
  g.rect(tx, y + 30, tw, 2, tier === 0 ? '#8d6b3f' : LEATHER[1]);
  g.rect(19, y + 30, 2, 2, tier === 0 ? '#c9a66b' : job.trim);
  if (tier >= 5) { g.rect(19, y + 23, 2, 4, job.trim); g.rect(18, y + 24, 4, 2, job.trim); g.rect(19, y + 24, 2, 2, '#fff6d0'); }

  // arms
  const armX = female ? [12, 25] : [11, 26];
  armX.forEach((x, i) => {
    g.rect(x, y + 20, 3, tier === 0 ? 5 : 8, main);
    g.rect(x + (i ? 2 : 0), y + 20, 1, tier === 0 ? 5 : 8, mainD);
    if (tier === 0) g.rect(x, y + 25, 3, 4, skin);
    g.rect(x, y + 28, 3, 3, tier >= 2 ? (tier >= 4 ? metal[0] : LEATHER[0]) : skin);
    if (tier >= 2) g.rect(x, y + 27, 3, 1, tier >= 4 ? metal[1] : LEATHER[1]);
  });
  if (tier >= 3) for (const x of [armX[0]! - 1, armX[1]!]) { // pauldrons
    const m = job.robe || a.job === 'rogue' || a.job === 'archer' ? (tier >= 5 ? GOLD : LEATHER) : metal;
    g.rect(x, y + 19, 4, 3, m[0]); g.rect(x, y + 22, 4, 1, m[1]);
    if (tier >= 5) g.rect(x + (x < 20 ? 0 : 2), y + 17, 2, 2, m[0]);
  }

  // head
  g.rect(18, y + 18, 4, 2, skinD);
  g.rect(13, y + 7, 14, 11, skin);
  g.rect(14, y + 6, 12, 13, skin);
  g.rect(12, y + 11, 1, 3, skin); g.rect(27, y + 11, 1, 3, skin);
  g.rect(14, y + 18, 12, 1, skinD);
  for (const x of [16, 22]) {
    if (blink) g.rect(x, y + 13, 2, 1, INK);
    else { g.rect(x, y + 11, 2, 3, INK); g.set(x, y + 11, '#ffffff'); }
    if (female) g.set(x === 16 ? 15 : 24, y + 11, INK);
  }
  if (!female) { g.rect(16, y + 9, 2, 1, hairD); g.rect(22, y + 9, 2, 1, hairD); }
  g.set(14, y + 15, '#ee9c86'); g.set(25, y + 15, '#ee9c86');
  g.rect(19, y + 16, 2, 1, female ? '#c4505a' : '#8c4a38');

  // hair
  if (a.hair !== 'bald') {
    g.rect(14, y + 3, 12, 2, hair);
    g.rect(13, y + 4, 14, 4, hair);
    g.rect(12, y + 5, 2, a.hair === 'short' ? 5 : 8, hair);
    g.rect(26, y + 5, 2, a.hair === 'short' ? 5 : 8, hairD);
    g.rect(14, y + 8, 4, 1, hair); g.rect(20, y + 8, 3, 1, hair);
    if (a.hair === 'curly') for (const [x, dy] of [[12, 3], [15, 1], [19, 1], [23, 1], [26, 3], [10, 7], [28, 7], [10, 11], [28, 11]] as const) {
      g.rect(x, y + dy, 3, 3, hair); g.set(x + 2, y + dy + 2, hairD); g.set(x + 1, y + dy + 1, hairD);
    }
    if (a.hair === 'long') { g.rect(11, y + 8, 2, 16, hair); g.rect(27, y + 8, 2, 16, hair); }
  }
  if (tier >= 3) headgear(g, a.job, tier, y, metal, job);
  if (tier >= 2) weapon(g, a.job, tier, y, metal, job.trim);
  g.outline(INK);
  if (tier >= 6) aura(g, tick, job.trim);
  return g;
}

function headgear(g: Grid, job: Avatar['job'], tier: number, y: number, metal: Shade, look: JobLook): void {
  const [m, d] = look.main;
  switch (job) {
    case 'knight':
      g.rect(13, y + 2, 14, 5, metal[0]); g.rect(12, y + 5, 2, 9, metal[0]); g.rect(26, y + 5, 2, 9, metal[1]);
      g.rect(12, y + 7, 16, 1, metal[1]); g.rect(19, y + 2, 2, 9, metal[1]);
      if (tier >= 4) { g.rect(18, y - 1, 4, 3, look.trim); g.rect(21, y, 5, 3, look.trim); g.rect(25, y + 2, 3, 3, look.trim); }
      break;
    case 'mage':
      g.rect(9, y + 6, 22, 2, d); g.rect(13, y + 3, 14, 3, m); g.rect(15, y, 10, 3, m); g.rect(18, y - 2, 7, 2, m);
      g.rect(13, y + 5, 14, 1, look.trim);
      if (tier >= 5) { g.rect(19, y + 1, 2, 3, GOLD[0]); g.rect(18, y + 2, 4, 1, GOLD[0]); }
      break;
    case 'archer':
      g.rect(12, y + 4, 16, 3, m); g.rect(14, y + 2, 11, 2, m); g.rect(10, y + 6, 6, 2, d); g.rect(12, y + 7, 16, 1, d);
      g.line(25, y + 4, 31, y - 1, tier >= 5 ? GOLD[0] : '#d8564a', 2);
      break;
    case 'priest':
      g.rect(13, y + 6, 14, 2, look.trim);
      if (tier >= 4) { g.rect(14, y + 1, 12, 5, m); g.rect(16, y - 1, 8, 2, m); g.rect(19, y, 2, 6, look.trim); g.rect(17, y + 2, 6, 2, look.trim); }
      break;
    case 'rogue':
      g.rect(13, y + 2, 14, 5, m); g.rect(11, y + 5, 3, 14, m); g.rect(26, y + 5, 3, 14, d); g.rect(14, y + 7, 12, 1, d);
      if (tier >= 4) { g.rect(14, y + 14, 12, 5, look.trim); g.rect(14, y + 18, 12, 1, d); }
      break;
    case 'smith':
      g.rect(12, y + 5, 16, 3, look.trim); g.rect(27, y + 7, 4, 2, look.trim);
      if (tier >= 4) for (const x of [15, 21]) { g.rect(x, y + 4, 4, 4, metal[1]); g.rect(x + 1, y + 5, 2, 2, '#9be8ff'); }
      break;
  }
}

function weapon(g: Grid, job: Avatar['job'], tier: number, y: number, metal: Shade, trim: string): void {
  const big = tier >= 4;
  const h = y + 29;
  switch (job) {
    case 'knight':
      g.rect(32, h - (big ? 19 : 14), 2, big ? 18 : 13, metal[0]); g.rect(34, h - (big ? 18 : 13), 1, big ? 17 : 12, metal[1]);
      g.rect(30, h - 1, 7, 1, big ? trim : LEATHER[0]); g.rect(32, h, 2, 3, LEATHER[0]); g.rect(29, h, 3, 1, metal[1]);
      if (tier >= 3) { g.rect(5, h - 6, 8, 8, metal[1]); g.rect(6, h + 2, 6, 2, metal[1]); g.rect(6, h - 5, 6, 7, trim); g.rect(8, h - 5, 2, 8, metal[0]); }
      break;
    case 'mage':
      g.rect(32, y + 12, 2, 28, WOOD[0]); g.rect(29, h, 3, 1, WOOD[1]);
      g.disc(32, y + 10, big ? 3 : 2, trim); g.set(31, y + 9, '#ffffff');
      if (big) { g.rect(28, y + 9, 1, 4, metal[0]); g.rect(36, y + 9, 1, 4, metal[0]); }
      break;
    case 'archer':
      g.line(33, y + 15, 36, y + 22, WOOD[0], 2); g.line(36, y + 22, 36, y + 31, big ? metal[0] : WOOD[0], 2); g.line(36, y + 31, 33, y + 39, WOOD[0], 2);
      g.line(32, y + 15, 32, y + 39, '#efe6cc'); g.rect(29, h, 7, 1, LEATHER[0]);
      break;
    case 'priest':
      g.rect(32, y + 16, 2, 23, big ? metal[0] : WOOD[0]); g.rect(29, h, 3, 1, WOOD[1]);
      g.rect(32, y + 9, 2, 8, trim); g.rect(29, y + 11, 8, 2, trim);
      if (tier >= 3) { g.rect(6, h - 3, 7, 8, '#8a2f2f'); g.rect(7, h - 2, 5, 6, '#a94040'); g.rect(9, h - 1, 1, 4, trim); g.rect(8, h, 3, 1, trim); }
      break;
    case 'rogue':
      for (const x of tier >= 3 ? [7, 31] : [31]) {
        g.rect(x, h - (big ? 12 : 8), 2, big ? 11 : 7, metal[0]); g.rect(x - 1, h - 1, 4, 1, trim); g.rect(x, h, 2, 3, LEATHER[0]);
      }
      g.rect(29, h, 2, 1, LEATHER[0]); if (tier >= 3) g.rect(9, h, 2, 1, LEATHER[0]);
      break;
    case 'smith':
      g.rect(32, y + 17, 2, 20, WOOD[0]); g.rect(29, h, 3, 1, LEATHER[0]);
      g.rect(28, y + 12, 10, big ? 7 : 5, metal[0]); g.rect(28, y + (big ? 18 : 16), 10, 1, metal[1]); g.rect(28, y + 12, 2, big ? 7 : 5, metal[1]);
      if (tier >= 5) g.rect(32, y + 14, 2, 3, trim);
      break;
  }
}

function aura(g: Grid, tick: number, trim: string): void {
  for (let i = 0; i < 14; i++) {
    const x = (i * 17 + 3) % AVATAR_W;
    const y = AVATAR_H - 1 - ((tick + i * 11) % AVATAR_H);
    if (!g.get(x, y)) { g.set(x, y, i % 2 ? trim : '#fff3b0'); if (i % 3 === 0 && !g.get(x, y + 1)) g.set(x, y + 1, GOLD[1]); }
  }
}
