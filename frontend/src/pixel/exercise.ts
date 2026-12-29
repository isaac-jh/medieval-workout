import type { Equipment } from '../types.ts';
import { Grid } from './grid.ts';

/**
 * Exercise animations: a stick skeleton posed by two keyframes. Only hips, neck, hands and feet are placed by hand;
 * elbows and knees come from two-bone IK, so limbs keep their length while moving.
 */
export const EX_W = 64;
export const EX_H = 60;
const DY = 6;
const FLOOR = 50;
const ARM = 7.2;
const LEG = 10.3;

type P = [number, number];
/** hip, neck, hand, foot, and optionally the far hand and far foot. */
type Pose = [hip: P, neck: P, hand: P, foot: P, hand2?: P | undefined, foot2?: P | undefined];
type Prop = (g: Grid, pose: Pose) => void;
interface Anim {
  a: Pose;
  b: Pose;
  knee?: 1 | -1;
  elbow?: 1 | -1;
  front?: boolean;
  load?: 'hand' | 'neck' | 'foot' | 'hip' | 'none';
  anchor?: P;
  props?: Prop[];
  /** Replaces the keyframes for cyclic movement; t runs 0..1. */
  cycle?: (t: number) => Pose;
  speed?: number;
  over?: (g: Grid, t: number, pose: Pose) => void;
}

const C = {
  skin: '#f2c9a1', skinD: '#c98f63', hair: '#7b4a28', shirt: '#b5413a', shirtD: '#7d2a2a', pants: '#51607a', pantsD: '#384459',
  boot: '#5b381c', iron: '#c3ccd6', ironD: '#77828f', plate: '#3b3f48', plateD: '#23262c', wood: '#8f5f30', woodD: '#5f3d1b',
  pad: '#8c3030', rope: '#d9c08a', water: '#4d9fd6', ink: '#160e0a',
};

// ---- props
const box = (x: number, y: number, w: number, h: number, c: string): Prop => (g) => g.rect(x, y + DY, w, h, c);
const bar = (x0: number, y0: number, x1: number, y1: number, c: string, t = 2): Prop => (g) => g.line(x0, y0 + DY, x1, y1 + DY, c, t);
const bench: Prop[] = [box(12, 39, 30, 2, C.pad), box(12, 41, 30, 1, C.woodD), box(15, 42, 2, 9, C.wood), box(37, 42, 2, 9, C.wood)];
const incline: Prop[] = [bar(18, 24, 33, 40, C.pad, 3), box(31, 41, 12, 2, C.pad), box(36, 43, 2, 8, C.wood), bar(24, 33, 21, 50, C.wood)];
const seat: Prop[] = [box(20, 40, 13, 2, C.pad), box(25, 42, 3, 9, C.wood), box(19, 20, 2, 20, C.pad)];
const stool: Prop[] = [box(21, 40, 13, 2, C.pad), box(26, 42, 3, 9, C.wood)];
const tower = (x: number): Prop[] => [box(x, -4, 3, 55, C.woodD), box(x - 8, -4, 11, 2, C.wood)];
const highBar: Prop[] = [box(28, 4, 8, 2, C.iron), box(50, -4, 3, 55, C.wood), box(28, 0, 25, 2, C.woodD), box(31, 1, 2, 4, C.woodD)];
const treadmill: Prop[] = [box(8, 51, 44, 2, C.plate), box(6, 53, 48, 1, C.wood), bar(50, 51, 54, 24, C.wood), box(48, 22, 9, 3, C.woodD)];
/** Plate-loaded lever: turns about `pivot` with the hands; the plates on its short end rise as the handle comes down. */
const lever = (pivot: P, tail: number, bend: number): Prop => (g, [, , hand]) => {
  const [px, py] = [pivot[0], pivot[1] + DY];
  const tip: P = [hand[0], hand[1] + DY - 5];
  const angle = Math.atan2(py - tip[1], px - tip[0]) + bend;
  const end: P = [px + Math.cos(angle) * tail, py + Math.sin(angle) * tail];
  g.line(px, py, tip[0], tip[1], C.shirt, 3);
  g.line(tip[0], tip[1], hand[0], hand[1] + DY, C.ironD, 2);
  g.line(px, py, end[0], end[1], C.shirt, 3);
  g.disc(end[0], end[1], 5, C.plate); g.disc(end[0], end[1], 3, C.plateD); g.disc(end[0], end[1], 1, C.iron);
  g.disc(px, py, 2, C.iron);
};

const stand = (hand: P, dx = 0, dy = 0): Pose => [[30 + dx, 30 + dy], [30 + dx, 15 + dy], hand, [30, FLOOR]];
const lie = (hand: P): Pose => [[38, 36], [23, 36], hand, [50, FLOOR]];
const sit = (hand: P, foot: P = [40, FLOOR]): Pose => [[27, 38], [26, 23], hand, foot];
const bent = (hand: P): Pose => [[22, 33], [35, 26], hand, [28, FLOOR]];
/** Front view: hand and foot are given as distance from the centre line and height. */
const front = (hip: number, hand: P, foot: P): Pose => [[32, hip], [32, hip - 15], hand, foot];

const gait = (stride: number, lift: number, arm: number, lean: number, base = FLOOR, rise = 0) => (t: number): Pose => {
  const at = (p: number): P => {
    const th = p * Math.PI * 2;
    const x = Math.cos(th) * stride;
    return [29 + x, base - rise * (x / stride) - Math.max(0, -Math.sin(th)) * lift];
  };
  const up = Math.abs(Math.sin(t * Math.PI * 2)) * lift * 0.2;
  const hip: P = [28, base - 19 - up];
  const neck: P = [28 + lean, hip[1] - 14.7];
  const hand = (s: number): P => [neck[0] + 4 + s * arm, neck[1] + 10 - Math.abs(s) * arm * 0.25];
  const swing = Math.cos(t * Math.PI * 2);
  return [hip, neck, hand(-swing), at(t), hand(swing), at(t + 0.5)];
};

const ANIMS: Record<string, Anim> = {
  bench: { a: lie([25, 32]), b: lie([25, 22]), props: bench },
  incline: { a: [[35, 38], [25, 27], [31, 24], [48, FLOOR]], b: [[35, 38], [25, 27], [29, 14], [48, FLOOR]], props: incline },
  lyingFly: { a: lie([36, 31]), b: lie([25, 22]), props: bench },
  pullover: { a: lie([10, 31]), b: lie([26, 22]), props: bench },
  seatedPress: { a: sit([31, 28]), b: sit([40, 27]), props: seat },
  pecDeck: { front: true, a: front(38, [14, 25], [6, FLOOR]), b: front(38, [2, 26], [6, FLOOR]), props: [box(27, 18, 10, 22, C.pad), box(24, 39, 16, 3, C.pad), box(30, 42, 4, 9, C.wood)] },
  crossover: { front: true, a: front(30, [14, 12], [5, FLOOR]), b: front(30, [2, 27], [5, FLOOR]), anchor: [29, 0], props: [box(1, -4, 3, 55, C.woodD), box(60, -4, 3, 55, C.woodD)] },
  pushup: { a: [[28, 41], [42, 36], [43, 49], [9, 49]], b: [[28, 46], [42, 45], [43, 49], [9, 49]], load: 'none' },
  dips: { a: [[30, 28], [31, 13], [33, 27], [22, 43]], b: [[28, 36], [33, 22], [33, 27], [18, 48]], load: 'none', props: [box(30, 27, 18, 2, C.iron), box(45, 29, 2, 22, C.wood)] },
  pullup: { a: [[30, 34], [30, 19], [31, 6], [26, 52]], b: [[28, 26], [29, 11], [31, 6], [23, 44]], load: 'none', props: highBar },
  pulldown: { a: sit([32, 10]), b: sit([33, 22]), anchor: [34, -3], props: [...stool, ...tower(42)] },
  // Front: the frame and pivot are behind the lifter. Rear: the lifter faces them.
  widePulldown: { a: [[33, 38], [32, 23], [37, 10], [46, FLOOR]], b: [[33, 38], [32, 23], [38, 21], [46, FLOOR]],
    props: [bar(17, 12, 11, 50, C.wood), bar(17, 12, 24, 50, C.wood), box(9, 50, 45, 1, C.woodD), box(27, 40, 13, 2, C.pad), box(32, 42, 3, 9, C.wood), box(52, 32, 2, 19, C.wood), box(44, 32, 9, 2, C.wood), lever([17, 12], 9, -0.6)],
    over: (g) => { g.disc(43, 34 + DY, 3, C.ink); g.disc(43, 34 + DY, 2, C.pad); } },
  widePulldownRear: { a: [[19, 38], [17, 23.3], [23, 10.7], [32, FLOOR]], b: [[19, 38], [16, 23.6], [24, 22], [32, FLOOR]],
    props: [box(42, 14, 3, 37, C.wood), bar(44, 26, 53, 50, C.wood), box(12, 50, 45, 1, C.woodD), box(13, 40, 13, 2, C.pad), box(18, 42, 3, 9, C.wood), box(30, 32, 13, 2, C.wood), lever([43, 14], 13, 0.6)],
    over: (g) => { g.disc(29, 34 + DY, 3, C.ink); g.disc(29, 34 + DY, 2, C.pad); } },
  armPulldown: { a: [[26, 31], [30, 16], [42, 10], [26, FLOOR]], b: [[26, 31], [30, 16], [33, 30], [26, FLOOR]], anchor: [48, -2], props: tower(54) },
  bentRow: { a: bent([36, 40]), b: bent([30, 32]) },
  supportedRow: { a: [[24, 36], [36, 27], [39, 40], [20, FLOOR]], b: [[24, 36], [36, 27], [32, 34], [20, FLOOR]], props: [bar(26, 41, 40, 30, C.pad, 3), bar(33, 37, 36, 50, C.wood)] },
  seatedRow: { a: [[24, 42], [27, 27], [40, 32], [43, 44]], b: [[24, 42], [22, 27], [28, 35], [43, 44]], anchor: [57, 34], props: [box(18, 45, 18, 2, C.pad), box(24, 47, 3, 4, C.wood), box(45, 38, 2, 13, C.wood), box(57, 20, 3, 31, C.woodD)] },
  backExtension: { a: [[30, 31], [40, 42], [44, 38], [16, 44]], b: [[30, 31], [44, 25], [47, 30], [16, 44]], load: 'none', props: [box(27, 34, 7, 3, C.pad), bar(30, 37, 30, 50, C.wood, 3), box(14, 45, 6, 2, C.pad), bar(17, 46, 30, 50, C.wood)] },
  goodMorning: { a: stand([34, 17]), b: [[24, 32], [37, 25], [41, 29], [30, FLOOR]], load: 'neck' },
  deadlift: { a: [[23, 37], [34, 27], [35, 41], [30, FLOOR]], b: stand([32, 29]) },
  rdl: { a: stand([32, 29]), b: [[22, 32], [36, 26], [34, 39], [29, FLOOR]] },
  invertedRow: { a: [[25, 44], [40, 42], [39, 28], [6, 49]], b: [[25, 40], [39, 34], [39, 28], [6, 49]], load: 'none', props: [box(36, 27, 7, 2, C.iron), box(55, 14, 3, 37, C.wood), box(40, 27, 16, 1, C.ironD)] },
  overheadPress: { a: stand([35, 15]), b: stand([32, 1]) },
  seatedOverhead: { a: sit([31, 21]), b: sit([28, 9]), props: seat },
  lateralRaise: { front: true, a: front(30, [8, 28], [4, FLOOR]), b: front(30, [19, 14], [4, FLOOR]) },
  frontRaise: { a: stand([32, 29]), b: stand([44, 14]) },
  rearFly: { front: true, a: [[32, 32], [32, 22], [4, 37], [5, FLOOR]], b: [[32, 32], [32, 22], [19, 20], [5, FLOOR]] },
  facePull: { a: stand([44, 14]), b: stand([34, 11]), anchor: [57, 13], props: tower(57) },
  uprightRow: { a: stand([33, 29]), b: stand([34, 17]) },
  shrug: { a: stand([31, 30]), b: [[30, 30], [30, 12.5], [31, 27], [30, FLOOR]] },
  curl: { a: stand([33, 29]), b: stand([36, 17]) },
  seatedCurl: { a: sit([31, 36]), b: sit([33, 25]), props: seat },
  preacher: { a: [[24, 38], [28, 24], [41, 31], [37, FLOOR]], b: [[24, 38], [28, 24], [35, 20], [37, FLOOR]], props: [...stool, bar(32, 30, 40, 38, C.pad, 3), bar(37, 38, 37, 50, C.wood)] },
  pushdown: { a: [[28, 31], [30, 16], [39, 20], [28, FLOOR]], b: [[28, 31], [30, 16], [35, 29], [28, FLOOR]], anchor: [41, -2], props: tower(48) },
  overheadExtension: { a: stand([24, 11]), b: stand([32, 1]), anchor: [8, -2] },
  skullCrusher: { a: lie([16, 29]), b: lie([24, 22]), props: bench },
  kickback: { a: bent([33, 37]), b: bent([22, 27]) },
  crunch: { a: [[34, 47], [19, 47], [15, 42], [46, FLOOR]], b: [[34, 47], [21, 40], [19, 34], [46, FLOOR]], load: 'none' },
  situp: { a: [[32, 47], [17, 47], [13, 42], [45, FLOOR]], b: [[32, 47], [27, 33], [35, 31], [45, FLOOR]], load: 'none' },
  abMachine: { a: sit([32, 17]), b: [[27, 38], [36, 26], [42, 22], [40, FLOOR]], props: seat },
  cableCrunch: { a: [[23, 38], [29, 24], [33, 18], [14, FLOOR]], b: [[23, 38], [36, 33], [40, 29], [14, FLOOR]], anchor: [46, -2], props: tower(50) },
  legRaise: { a: [[32, 47], [17, 47], [28, 49], [52, 47]], b: [[32, 47], [17, 47], [28, 49], [35, 27]], load: 'none' },
  hangingRaise: { a: [[30, 34], [30, 19], [31, 6], [29, 53]], b: [[29, 34], [30, 19], [31, 6], [48, 32]], load: 'none', props: highBar },
  plank: { a: [[27, 43], [42, 40], [50, 49], [8, 49]], b: [[27, 42], [42, 39], [50, 49], [8, 49]], load: 'none', speed: 0.5 },
  abWheel: { a: [[23, 38], [35, 31], [38, 44], [12, FLOOR]], b: [[28, 42], [42, 39], [55, 45], [12, FLOOR]], load: 'none', over: (g, _t, p) => { g.disc(p[2][0], p[2][1] + DY + 2, 3, C.plate); g.disc(p[2][0], p[2][1] + DY + 2, 1, C.iron); } },
  twist: { front: true, a: front(42, [11, 36], [7, FLOOR]), b: front(42, [-11, 36], [7, FLOOR]) },
  climber: { a: [[28, 39], [42, 35], [43, 49], [9, 49], undefined, [34, 47]], b: [[28, 39], [42, 35], [43, 49], [34, 47], undefined, [9, 49]], load: 'none', speed: 1.8 },
  walk: { a: stand([31, 29]), b: stand([31, 29]), cycle: gait(8, 4, 5, 1), speed: 0.8 },
  run: { a: stand([31, 29]), b: stand([31, 29]), cycle: gait(12, 11, 7, 4), speed: 1.5, props: treadmill },
  inclineWalk: { a: stand([31, 29]), b: stand([31, 29]), cycle: gait(8, 4, 5, 5, 42, 5), speed: 0.8, props: [bar(8, 57, 50, 33, C.plate, 3), bar(8, 60, 50, 36, C.wood), bar(50, 34, 52, 14, C.wood), box(47, 12, 9, 3, C.woodD), box(46, 37, 3, 14, C.woodD)] },
  squat: { a: stand([35, 17]), b: [[21, 42], [31, 31], [36, 33], [30, FLOOR]], load: 'neck' },
  frontSquat: { a: stand([36, 17]), b: [[22, 42], [29, 29], [36, 31], [30, FLOOR]] },
  hackSquat: { a: [[31, 32], [23, 19], [28, 22], [42, 48]], b: [[25, 40], [17, 27], [22, 30], [42, 48]], load: 'neck', props: [bar(12, 12, 32, 50, C.wood, 3), box(38, 50, 14, 2, C.plate)] },
  legPress: { a: [[22, 44], [12, 33], [21, 45], [33, 36]], b: [[22, 44], [12, 33], [21, 45], [37, 31]], load: 'foot', props: [bar(8, 30, 20, 47, C.pad, 3), box(14, 48, 16, 2, C.wood), bar(30, 50, 56, 18, C.woodD, 2)] },
  lunge: { a: [[30, 32], [30, 17], [31, 31], [40, FLOOR], undefined, [21, FLOOR]], b: [[30, 41], [30, 26], [31, 40], [40, FLOOR], undefined, [17, FLOOR]] },
  lungeBack: { a: [[30, 32], [30, 17], [34, 19], [40, FLOOR], undefined, [21, FLOOR]], b: [[30, 41], [30, 26], [34, 28], [40, FLOOR], undefined, [17, FLOOR]], load: 'neck' },
  stairs: { a: stand([31, 29]), b: stand([31, 29]), cycle: gait(7, 8, 4, 3, 42, 5), speed: 0.8, props: [box(14, 49, 12, 8, C.wood), box(26, 44, 12, 13, C.wood), box(38, 38, 12, 19, C.wood), box(14, 49, 12, 1, C.rope), box(26, 44, 12, 1, C.rope), box(38, 38, 12, 1, C.rope)] },
  swing: { a: [[22, 34], [34, 26], [27, 38], [29, FLOOR]], b: stand([44, 16]) },
  clean: { a: [[23, 37], [34, 27], [35, 41], [30, FLOOR]], b: stand([35, 15]) },
  legExtension: { a: sit([27, 38], [38, FLOOR]), b: sit([27, 38], [47, 36]), load: 'foot', props: seat },
  legCurl: { knee: 1, a: [[29, 36], [14, 36], [18, 45], [49, 37]], b: [[29, 36], [14, 36], [18, 45], [38, 23]], load: 'foot', props: bench },
  seatedLegCurl: { a: sit([27, 38], [47, 37]), b: sit([27, 38], [35, 50]), load: 'foot', props: seat },
  thigh: { front: true, a: front(38, [7, 38], [3, FLOOR]), b: front(38, [7, 38], [15, 48]), load: 'none', props: [box(26, 17, 12, 22, C.pad), box(23, 39, 18, 3, C.pad), box(30, 42, 4, 9, C.wood)] },
  hipThrust: { a: [[28, 45], [17, 35], [26, 42], [44, FLOOR]], b: [[31, 36], [16, 35], [28, 34], [44, FLOOR]], load: 'hip', props: [box(7, 38, 12, 3, C.pad), box(9, 41, 2, 10, C.wood), box(15, 41, 2, 10, C.wood)] },
  legKickback: { a: [[28, 31], [38, 20], [47, 27], [28, FLOOR], undefined, [29, FLOOR]], b: [[28, 31], [38, 20], [47, 27], [11, 39], undefined, [29, FLOOR]], load: 'foot', props: [box(47, 26, 3, 25, C.wood), box(44, 27, 8, 2, C.pad)] },
  calfRaise: { a: [[30, 30], [30, 15], [34, 17], [30, 49]], b: [[30, 26], [30, 11], [34, 13], [30, 45.5]], load: 'neck', props: [box(28, 50, 10, 2, C.wood)] },
  seatedCalf: { a: sit([33, 36], [38, 49]), b: sit([33, 34], [38, 46]), load: 'none', props: [...stool, box(36, 50, 9, 2, C.wood)], over: (g, t) => g.rect(32, 34 + DY - Math.round(t * 2), 7, 3, C.plate) },
  cycle: { a: stand([0, 0]), b: stand([0, 0]), speed: 1.2,
    cycle: (t) => { const f = (p: number): P => [34 + Math.cos(p * 6.283) * 5, 43 + Math.sin(p * 6.283) * 5]; return [[25, 28], [37, 19], [47, 26], f(t), [47, 26], f(t + 0.5)]; },
    props: [(g) => { for (const x of [18, 50]) { g.disc(x, 45 + DY, 7, C.plate); g.disc(x, 45 + DY, 5, C.ironD); g.disc(x, 45 + DY, 4, '#2a1c12'); g.disc(x, 45 + DY, 1, C.iron); } }, bar(18, 45, 27, 32, C.pad), bar(27, 32, 34, 43, C.pad), bar(27, 33, 46, 32, C.pad), bar(34, 43, 46, 32, C.pad), bar(50, 45, 46, 27, C.pad), box(21, 30, 9, 2, C.woodD), box(44, 26, 6, 2, C.woodD)] },
  row: { a: [[37, 42], [41, 28], [54, 34], [47, 44]], b: [[27, 42], [22, 28], [28, 35], [47, 44]], anchor: [58, 36], props: [box(10, 46, 44, 2, C.wood), box(12, 48, 2, 3, C.woodD), box(52, 48, 2, 3, C.woodD), box(49, 38, 2, 9, C.woodD), (g) => { g.disc(58, 38 + DY, 5, C.plate); g.disc(58, 38 + DY, 2, C.iron); }], load: 'none' },
  elliptical: { a: stand([0, 0]), b: stand([0, 0]), speed: 1,
    cycle: (t) => { const f = (p: number): P => [30 + Math.cos(p * 6.283) * 9, 47 + Math.sin(p * 6.283) * 3]; const s = Math.cos(t * 6.283) * 5; return [[28, 29], [30, 14.5], [40 - s, 21], f(t), [40 + s, 21], f(t + 0.5)]; },
    props: [box(10, 51, 44, 2, C.wood), bar(48, 51, 45, 14, C.woodD, 2), box(42, 12, 7, 3, C.wood), (g) => { g.disc(12, 45 + DY, 6, C.plate); g.disc(12, 45 + DY, 2, C.iron); }], load: 'none' },
  swim: { a: stand([0, 0]), b: stand([0, 0]), speed: 0.8,
    cycle: (t) => { const h = (p: number): P => [41 + Math.cos(-p * 6.283) * 13, 29 - Math.sin(-p * 6.283) * 12]; const k = Math.sin(t * 6.283 * 3) * 3; return [[26, 31], [41, 29], h(-t), [7, 32 + k], h(-t + 0.5), [7, 32 - k]]; },
    over: (g, t) => { for (let x = 0; x < EX_W; x++) { const y = 32 + DY + Math.round(Math.sin(x / 5 + t * 6.283) * 1.2); g.rect(x, y, 1, 1, '#d7f1ff'); for (let j = y + 1; j < EX_H; j++) if (!g.get(x, j) || j > y + 5) g.set(x, j, (x + j) % 7 ? '#2c6fa3' : C.water); } } },
  rope: { a: stand([0, 0]), b: stand([0, 0]), speed: 1.8,
    cycle: (t) => { const up = Math.max(0, Math.sin(t * 6.283)) * 6; return [[30, 31 - up], [30, 16 - up], [37, 27 - up], [30, FLOOR - up]]; },
    over: (g, t) => { const s = -Math.cos(t * 6.283 + 1.57); for (let i = 0; i <= 40; i++) { const u = (i / 40) * Math.PI; g.set(30 + Math.cos(u) * 20, 27 + DY + Math.sin(u) * 25 * (s || 0.05), C.rope); } } },
};

const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Middle joint and end point of a two-bone limb reaching from `from` towards `to`. */
function reach(from: P, to: P, len: number, bend: number): [mid: P, end: P] {
  let dx = to[0] - from[0];
  let dy = to[1] - from[1];
  let d = Math.hypot(dx, dy) || 0.01;
  const max = len * 2 - 0.1;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  const h = Math.sqrt(Math.max(0, len * len - (d / 2) ** 2)) * bend;
  return [[from[0] + dx / 2 - (dy / d) * h, from[1] + dy / 2 + (dx / d) * h], [from[0] + dx, from[1] + dy]];
}

/** `time` is in seconds. */
export function drawExercise(key: string, equipment: Equipment, time: number): Grid {
  const g = new Grid(EX_W, EX_H);
  const anim = ANIMS[key] ?? ANIMS.squat!;
  const phase = time * (anim.speed ?? 1) * 0.55;
  // Ease in and out with a short hold at both ends, like a controlled repetition.
  const raw = (1 - Math.cos(phase * Math.PI * 2)) / 2;
  const t = Math.min(1, Math.max(0, raw * 1.15 - 0.075));
  const cyc = phase % 1;
  let pose: Pose;
  if (anim.cycle) pose = anim.cycle(cyc);
  else {
    const m = (i: 0 | 1 | 2 | 3): P => mix(anim.a[i], anim.b[i], t);
    const o = (i: 4 | 5) => (anim.a[i] && anim.b[i] ? mix(anim.a[i], anim.b[i], t) : undefined);
    pose = [m(0), m(1), m(2), m(3), o(4), o(5)];
  }

  for (const prop of anim.props ?? []) prop(g, pose);
  if (key === 'overheadExtension' && equipment === 'cable') g.rect(6, 2, 3, 55, C.woodD);
  g.outline(C.ink);
  g.rect(0, FLOOR + DY + 3, EX_W, 1, '#6d4826');

  const body = new Grid(EX_W, EX_H);
  const seg = (a: P, b: P, c: string, w: number) => body.line(a[0], a[1] + DY, b[0], b[1] + DY, c, w);
  const load = anim.load ?? 'hand';
  const hands: P[] = [];
  const feet: P[] = [];
  const leg = (hip: P, foot: P, bend: number, far: boolean) => {
    const [k, f] = reach(hip, foot, LEG, bend);
    seg(hip, k, far ? C.pantsD : C.pants, 4);
    seg(k, f, far ? C.pantsD : C.pants, 3);
    body.rect(f[0] - 1, f[1] + DY - 1, anim.front ? 3 : 5, 3, C.boot);
    feet.push(f);
  };
  const arm = (sh: P, hand: P, bend: number, far: boolean) => {
    const [e, h] = reach(sh, hand, ARM, bend);
    seg(sh, e, far ? C.shirtD : C.shirt, 3);
    seg(e, h, far ? C.skinD : C.skin, 3);
    hands.push(h);
  };
  const [hip, neck, hand, foot, hand2, foot2] = pose;
  const spine = Math.hypot(neck[0] - hip[0], neck[1] - hip[1]) || 1;
  const head: P = [neck[0] + ((neck[0] - hip[0]) / spine) * 5, neck[1] + ((neck[1] - hip[1]) / spine) * 5];
  const drawHead = () => {
    body.disc(head[0], head[1] + DY, 4, C.skin);
    if (anim.front) {
      body.rect(head[0] - 4, head[1] + DY - 4, 9, 3, C.hair);
      body.set(head[0] - 2, head[1] + DY, C.ink); body.set(head[0] + 2, head[1] + DY, C.ink);
    } else {
      // Hair covers the back of the head, whichever way the body is turned.
      const [ux, uy] = [(neck[0] - hip[0]) / spine, (neck[1] - hip[1]) / spine];
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
        const up = x * ux + y * uy;
        const fwd = -x * uy + y * ux;
        if (x * x + y * y <= 16.5 && (up > 1.5 || fwd < -1.5)) body.set(head[0] + x, head[1] + DY + y, C.hair);
      }
      body.set(head[0] - uy * 2.4 , head[1] + DY + ux * 2.4, C.ink);
    }
  };

  if (anim.front) {
    const flip = (p: P): P => [64 - p[0], p[1]];
    const at = (p: P): P => [32 + p[0], p[1]];
    const twist = key === 'twist';
    const f: P = [hip[0] + 3, hip[1]];
    leg(f, at(foot), -1, false); leg(flip(f), flip(at(foot)), 1, false);
    body.rect(27, neck[1] + DY - 1, 11, hip[1] - neck[1] + 3, C.shirt);
    body.rect(27, hip[1] + DY - 1, 11, 2, C.boot);
    drawHead();
    const s: P = [38, neck[1] + 1];
    arm(s, at(hand), -1, false);
    arm(flip(s), twist ? at([hand[0] - 1, hand[1]]) : flip(at(hand)), 1, false);
  } else {
    const knee = anim.knee ?? -1;
    const elbow = anim.elbow ?? 1;
    if (hand2) arm(neck, hand2, elbow, true);
    if (foot2) leg(hip, foot2, knee, true);
    leg(hip, foot, knee, false);
    seg(hip, neck, C.shirt, 6);
    seg([hip[0] - 1, hip[1]], [hip[0] + 1, hip[1]], C.boot, 5);
    drawHead();
    arm(neck, hand, elbow, false);
  }
  body.outline(C.ink);

  // ---- equipment in the hands, on the back, hips or feet
  const gear = new Grid(EX_W, EX_H);
  const at = load === 'neck' ? [[neck[0] - 3, neck[1]] as P] : load === 'foot' ? feet.slice(-1) : load === 'hip' ? [[hip[0], hip[1] - 4] as P] : load === 'hand' ? hands : [];
  if (anim.anchor) {
    const ends = anim.front ? hands : hands.slice(-1);
    ends.forEach((h, i) => {
      const from = anim.front ? 32 + (i ? -1 : 1) * anim.anchor![0] : anim.anchor![0];
      if (equipment === 'cable' || equipment === 'machine' || key === 'row') g.line(from, anim.anchor![1] + DY, h[0], h[1] + DY, C.iron);
    });
  }
  for (const [x, y0] of at) {
    const y = y0 + DY;
    if (load === 'foot') {
      if (key === 'legPress') { gear.line(x - 2, y - 7, x + 6, y + 3, C.iron, 2); gear.disc(x + 7, y - 6, 4, C.plate); gear.disc(x + 7, y - 6, 1, C.iron); }
      else { gear.disc(x, y - 2, 2, C.pad); if (equipment === 'machine') g.line(x, y - 2, 34, 41 + DY, C.ironD, 2); }
      if (equipment === 'cable') g.line(50, 49 + DY, x, y, C.iron);
      continue;
    }
    switch (equipment) {
      case 'smith':
      case 'barbell':
        if (equipment === 'smith') { g.line(x, 0, x, EX_H - 4, C.ironD, 2); }
        if (anim.front) gear.rect(x - 3, y - 1, 7, 2, C.iron);
        else { gear.disc(x, y, 5, C.plate); gear.disc(x, y, 3, C.plateD); gear.disc(x, y, 1, C.iron); }
        break;
      case 'dumbbell':
        gear.rect(x - 4, y - 2, 3, 5, C.plate); gear.rect(x + 2, y - 2, 3, 5, C.plate); gear.rect(x - 1, y, 3, 1, C.iron);
        break;
      case 'kettlebell':
        gear.rect(x - 1, y - 1, 4, 1, C.iron); gear.disc(x, y + 4, 3, C.plate);
        break;
      case 'cable':
        gear.rect(x - 1, y - 2, 2, 5, C.iron);
        break;
      case 'machine':
        gear.rect(x - 1, y - 3, 3, 6, C.pad);
        break;
    }
  }
  gear.outline(C.ink);
  g.paste(body, 0, 0);
  g.paste(gear, 0, 0);
  anim.over?.(g, anim.cycle ? cyc : t, pose);
  return g;
}

export const ANIMATION_KEYS = Object.keys(ANIMS);
