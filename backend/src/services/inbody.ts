export interface InbodyRecord {
  measuredAt: string;
  weight: number;
  skeletalMuscle: number | null;
  bodyFatMass: number | null;
  bodyFatPct: number | null;
  bmi: number | null;
  bmr: number | null;
  score: number | null;
  visceralLevel: number | null;
  waistHipRatio: number | null;
  bodyWater: number | null;
  raw: Record<string, string>;
}

export class InbodyFormatError extends Error {}

const COLUMNS = {
  weight: '체중(kg)',
  skeletalMuscle: '골격근량(kg)',
  bodyFatMass: '체지방량(kg)',
  bodyFatPct: '체지방률(%)',
  bmi: 'BMI(kg/m²)',
  bmr: '기초대사량(kcal)',
  score: '인바디점수',
  visceralLevel: '내장지방레벨(Level)',
  waistHipRatio: '복부지방률',
  bodyWater: '체수분(L)',
} as const;

const num = (value: string | undefined): number | null => {
  const n = Number(value);
  return value === undefined || value === '' || value === '-' || !Number.isFinite(n) ? null : n;
};

function parseDate(value: string): string {
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(value);
  const iso = m && `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`;
  // Round-trip so that dates such as 20260231 are refused instead of rolling over.
  if (!iso || Number.isNaN(Date.parse(`${iso}Z`)) || new Date(`${iso}Z`).toISOString().slice(0, 19) !== iso) {
    throw new InbodyFormatError(`날짜 형식을 읽을 수 없어요: ${value.slice(0, 20)}`);
  }
  return iso;
}

/** Parses the CSV exported by the InBody app. Its values never contain quotes or commas. */
export function parseInbodyCsv(text: string): InbodyRecord[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  const header = lines[0]?.split(',').map((h) => h.trim()) ?? [];
  if (!header.includes('날짜') || !header.includes(COLUMNS.weight)) {
    throw new InbodyFormatError('인바디 앱에서 내보낸 CSV 파일이 아니에요.');
  }
  const records = lines.slice(1).map((line): InbodyRecord => {
    const cells = line.split(',').map((c) => c.trim());
    const raw = Object.fromEntries(header.map((h, i) => [h, cells[i] ?? '']));
    const weight = num(raw[COLUMNS.weight]);
    if (weight === null || weight < 20 || weight > 400) throw new InbodyFormatError('체중 값이 올바르지 않은 행이 있어요.');
    return {
      measuredAt: parseDate(raw['날짜']!),
      weight,
      skeletalMuscle: num(raw[COLUMNS.skeletalMuscle]),
      bodyFatMass: num(raw[COLUMNS.bodyFatMass]),
      bodyFatPct: num(raw[COLUMNS.bodyFatPct]),
      bmi: num(raw[COLUMNS.bmi]),
      bmr: num(raw[COLUMNS.bmr]),
      score: num(raw[COLUMNS.score]),
      visceralLevel: num(raw[COLUMNS.visceralLevel]),
      waistHipRatio: num(raw[COLUMNS.waistHipRatio]),
      bodyWater: num(raw[COLUMNS.bodyWater]),
      raw,
    };
  });
  if (!records.length) throw new InbodyFormatError('파일에 측정 기록이 없어요.');
  if (records.length > 2000) throw new InbodyFormatError('기록이 너무 많아요 (최대 2,000건).');
  return records;
}
