export type Equipment =
  | 'barbell' | 'dumbbell' | 'kettlebell' | 'cable' | 'machine' | 'smith' | 'bodyweight' | 'assisted' | 'cardio';
export type Subcategory = 'chest' | 'back' | 'shoulder' | 'arm' | 'core' | 'compound' | 'isolation';
export type Category = 'upper' | 'lower' | 'cardio';
export type Mode = 'bulk' | 'cut';

export interface Exercise {
  id: string; name: string; category: Category; subcategory: Subcategory | null; equipment: Equipment;
  animation: string; unit: 'reps' | 'sec'; cardioKind: string | null;
}
export interface Avatar {
  gender: 'male' | 'female';
  hair: 'short' | 'long' | 'ponytail' | 'curly' | 'braid' | 'bald';
  hairColor: 'black' | 'brown' | 'blond' | 'red' | 'silver' | 'blue' | 'green';
  skin: 'pale' | 'light' | 'tan' | 'brown' | 'dark';
  job: 'knight' | 'mage' | 'archer' | 'priest' | 'rogue' | 'smith';
}
export interface Activity { stepsPerDay: number; job: 'sedentary' | 'mixed' | 'physical'; workoutsPerWeek: number; workoutMinutes: number }
export interface Inbody {
  measuredAt: string; weight: number; skeletalMuscle: number | null; bodyFatMass: number | null; bodyFatPct: number | null;
  bmi: number | null; bmr: number | null; score: number | null; visceralLevel: number | null; waistHipRatio: number | null;
}
export interface Me {
  uid: number; loginId: string; nickname: string; avatar: Avatar; activity: Activity; mode: Mode;
  outfit: { tier: number; progress: number }; lastWorkout: string | null; inbody: Inbody | null; previousInbody: Inbody | null;
}
export interface SetEntry { weight: number; reps: number }
export interface CardioInput {
  minutes: number; bodyWeight: number; distanceKm?: number; inclinePct?: number; watts?: number; floors?: number;
  intensity?: 'low' | 'mid' | 'high'; handrail?: boolean;
}
export interface CardioResult {
  gross: number; net: number; kcalPerKm: number | null; speedKmh: number | null; met: number; method: string;
  accuracy: 'good' | 'fair' | 'rough';
}
export interface Log { id: number; exerciseId: string; date: string; sets: SetEntry[] | null; cardio: (CardioInput & CardioResult) | null }
export interface Impact {
  mode: Mode; weeklyNetKcal: number; weeklyMinutes: number; sessions: number; plannedBalance: number; balanceAfterCardio: number;
  leanLossG: number; extraKcalPerDay: number; extraCarbsPerDay: number; risk: 'low' | 'mid' | 'high'; reasons: string[];
}
export interface Macros { kcal: number; protein: number; fat: number; carbs: number }
export interface Plan<T> { status: 'none' | 'pending' | 'done' | 'failed'; result: T | null; updatedAt: string | null; nextAvailable: string }
export interface MealPlan {
  macros: Macros;
  meals: { name: string; items: string[]; kcal: number; protein: number; carbs: number; fat: number }[];
  tips: string[];
}
export interface Nutrition {
  mode: Mode; measuredAt: string | null; targets: { bmr: number; maintenance: number; bulk: Macros; cut: Macros } | null;
  plan: Plan<Record<Mode, MealPlan>>;
}
export interface Routine {
  summary: string; cardioAdvice: string; mode: Mode; start: string; end: string;
  days: { date: string; title: string; exercises: { exerciseId: string; sets: number; reps: string; weight: number; note: string }[] }[];
}
export interface StatSeries { exerciseId: string; points: { date: string; value: number; detail: string }[] }
