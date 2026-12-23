/**
 * Outfit tier from training consistency only (body stats are deliberately ignored).
 *
 * Each day looks at the previous 7 days: 3+ training days gives a full point, 1-2 give half a point, and none takes
 * half a point away. So a tier earned in 2 weeks of steady training takes 4 weeks of doing nothing to lose.
 */
export const MAX_TIER = 6;
const POINTS_PER_TIER = 14;
const DAY = 86_400_000;

export function outfitProgress(workoutDays: string[], today: string): { tier: number; progress: number } {
  const days = [...new Set(workoutDays)].map((d) => Date.parse(d) / DAY).sort((a, b) => a - b);
  const end = Date.parse(today) / DAY;
  if (!days.length) return { tier: 0, progress: 0 };

  const active = new Set(days);
  let points = 0;
  let recent = 0;
  for (let day = days[0]!; day <= end; day++) {
    if (active.has(day)) recent++;
    if (active.has(day - 7)) recent--;
    points += recent >= 3 ? 1 : recent > 0 ? 0.5 : -0.5;
    points = Math.min(MAX_TIER * POINTS_PER_TIER, Math.max(0, points));
  }
  const tier = Math.floor(points / POINTS_PER_TIER);
  return { tier, progress: tier === MAX_TIER ? 1 : (points % POINTS_PER_TIER) / POINTS_PER_TIER };
}
