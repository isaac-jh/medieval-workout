import { Grid } from './grid.ts';

const KEY: Record<string, string> = {
  k: '#1c1210', w: '#94632f', W: '#c08a4a', i: '#c3ccd6', I: '#77828f', g: '#f4cf56', G: '#bd8a26', r: '#c4472b',
  b: '#4a90e0', p: '#efe0b8', P: '#c9b27e', s: '#f2c9a1', n: '#4f9a55',
};

const ART = {
  record: [
    '..........kk', '.........kik', '........kiik', '.kk....kiik.', 'kIIk..kiik..', 'kIIkkkiik...',
    'kiiiiiiik...', 'kIIkkikIIk..', 'kIIk.kkIIk..', '.kk.gkgkk...', '...kwk......', '....k.......',
  ],
  chart: [
    'kkkkkkkkkkkk', 'kppppppppppk', 'kpppppppprpk', 'kppppppprrpk', 'kpprppprpppk', 'kprprprppppk',
    'krpppr.ppppk', 'kpppppppppPk', 'kpkpkpkpkpPk', 'kPPPPPPPPPPk', 'kkkkkkkkkkkk', '............',
  ],
  upload: [
    '.kkkkkkkkk..', 'kpppppppppk.', 'kPkkkpkkkPk.', '.kppprpppk..', '.kpprrrppk..', '.kprrrrrpk..',
    '.kppprpppk..', '.kppprpppk..', 'kPppprppPkk.', 'kpppppppppk.', '.kkkkkkkkk..', '............',
  ],
  body: [
    '....kkk.....', '...ksssk....', '...ksssk....', '..kkrrrkk.kk', '.krrrrrrkkgk', '.ksrrrskkggk',
    '.kskrrkskgkk', '..kkbbk.kgk.', '...kbbkkggk.', '...kbbkgggk.', '...kwwkkkkk.', '....kk......',
  ],
  person: [
    '...kkkkk....', '..kwwwwwk...', '.kwwwwwwwk..', '.kwsssssk...', '.kskssksk...', '.ksssssssk..',
    '..ksssssk...', '.kkrrrrrkk..', 'krrrrrrrrrk.', 'krrrgggrrrk.', 'kkkkkkkkkkk.', '............',
  ],
  quest: [
    'kkkkkkkkkkkk', 'kWWWWWWWWWWk', 'kwkkkkkkkkwk', 'kwkppppppkwk', 'kwkprrrppkwk', 'kwkppppppkwk',
    'kwkprrrrpkwk', 'kwkppppppkwk', 'kwkkkkkkkkwk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk', '.kwk....kwk.',
  ],
} as const;
export type IconName = keyof typeof ART;

export function drawIcon(name: IconName): Grid {
  const g = new Grid(12, 12);
  g.art(0, 0, [...ART[name]], KEY);
  return g;
}

/** Emblem used for the login logo and the app icon: a barbell crossed with a sword over a wooden shield. */
export function drawEmblem(): Grid {
  const g = new Grid(48, 44);
  for (let y = 4; y < 40; y++) {
    const half = y < 24 ? 14 : Math.max(0, 14 - Math.floor(((y - 24) ** 1.35) / 2.9));
    for (let x = -half; x < half; x++) g.set(24 + x, y, Math.abs(x + 0.5) > half - 2 || y < 6 ? '#e8b93a' : (x + 60) % 6 === 0 ? '#66411c' : y % 9 === 3 ? '#a8743c' : '#94632f');
  }
  g.line(9, 37, 36, 8, '#c3ccd6', 3); g.line(10, 37, 37, 8, '#eef3f8', 1);
  g.line(8, 28, 18, 38, '#e8b93a', 2); g.line(12, 34, 6, 41, '#80522c', 3); g.disc(6, 41, 1.5, '#e8b93a');
  g.line(8, 10, 40, 34, '#77828f', 2);
  for (const [x, y, s] of [[8, 10, 1], [40, 34, -1]] as const) {
    g.line(x - 4, y + 5, x + 4, y - 6, '#3b3f48', 4); g.line(x + 5 * s - 3, y + 4 * s + 4, x + 5 * s + 3, y + 4 * s - 4, '#5a606c', 3);
  }
  g.outline('#1c1210');
  return g;
}
