import type { Activity, Avatar, Category, Equipment, Subcategory } from './types.ts';

export const CATEGORY: Record<Category, string> = { upper: '상체', lower: '하체', cardio: '유산소' };
export const SUBCATEGORY: Record<Subcategory, string> = {
  chest: '가슴', back: '등', shoulder: '어깨', arm: '팔', core: '코어', compound: '전체형', isolation: '부분형',
};
export const SUBS: Record<Category, Subcategory[]> = {
  upper: ['chest', 'back', 'shoulder', 'arm', 'core'], lower: ['compound', 'isolation'], cardio: [],
};
export const EQUIPMENT: Record<Equipment, string> = {
  barbell: '바벨', dumbbell: '덤벨', kettlebell: '케틀벨', cable: '케이블', machine: '머신', smith: '스미스',
  bodyweight: '맨몸', assisted: '어시스트', cardio: '유산소',
};
type Options<K extends keyof Avatar> = [Avatar[K], string][];
export const AVATAR: { [K in keyof Avatar]: { label: string; options: Options<K> } } = {
  gender: { label: '성별', options: [['male', '남성'], ['female', '여성']] },
  hair: { label: '헤어스타일', options: [['short', '짧은 머리'], ['long', '긴 머리'], ['ponytail', '포니테일'], ['curly', '곱슬'], ['braid', '땋은 머리'], ['bald', '민머리']] },
  hairColor: { label: '머리색', options: [['black', '흑발'], ['brown', '갈색'], ['blond', '금발'], ['red', '적발'], ['silver', '은발'], ['blue', '청발'], ['green', '녹발']] },
  skin: { label: '피부색', options: [['pale', '아주 밝은'], ['light', '밝은'], ['tan', '그을린'], ['brown', '갈색'], ['dark', '어두운']] },
  job: { label: '직업', options: [['knight', '기사'], ['mage', '마법사'], ['archer', '궁수'], ['priest', '성직자'], ['rogue', '도적'], ['smith', '대장장이']] },
};
export const DEFAULT_AVATAR: Avatar = { gender: 'male', hair: 'short', hairColor: 'brown', skin: 'light', job: 'knight' };
export const DEFAULT_ACTIVITY: Activity = { stepsPerDay: 6000, job: 'sedentary', workoutsPerWeek: 3, workoutMinutes: 60 };
export const TIERS = ['면 튜닉', '견습생 복장', '모험가 장비', '정예 장비', '영웅의 망토', '황금 장비', '전설의 오라'];
export const MODE = { bulk: '벌크업', cut: '컷팅' } as const;
