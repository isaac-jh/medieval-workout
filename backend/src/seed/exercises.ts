export type Subcategory = 'chest' | 'back' | 'shoulder' | 'arm' | 'core' | 'compound' | 'isolation';
export type Equipment =
  | 'barbell' | 'dumbbell' | 'kettlebell' | 'cable' | 'machine' | 'smith' | 'bodyweight' | 'assisted' | 'cardio';
export type CardioKind =
  | 'treadmill' | 'incline' | 'run' | 'walk' | 'hike' | 'cycle' | 'bike_outdoor' | 'rower' | 'stairs'
  | 'elliptical' | 'swim' | 'rope';

export interface Exercise {
  id: string;
  name: string;
  category: 'upper' | 'lower' | 'cardio';
  subcategory: Subcategory | null;
  equipment: Equipment;
  /** Key of the pixel animation the frontend plays. */
  animation: string;
  unit: 'reps' | 'sec';
  cardioKind: CardioKind | null;
}

type Row = [id: string, name: string, equipment: Equipment, animation: string, unit?: 'sec'];

const STRENGTH: Record<Subcategory, Row[]> = {
  chest: [
    ['bench-press', '벤치프레스', 'barbell', 'bench'],
    ['incline-bench-press', '인클라인 벤치프레스', 'barbell', 'incline'],
    ['decline-bench-press', '디클라인 벤치프레스', 'barbell', 'bench'],
    ['db-bench-press', '덤벨 벤치프레스', 'dumbbell', 'bench'],
    ['db-incline-press', '인클라인 덤벨프레스', 'dumbbell', 'incline'],
    ['db-fly', '덤벨 플라이', 'dumbbell', 'lyingFly'],
    ['db-incline-fly', '인클라인 덤벨 플라이', 'dumbbell', 'lyingFly'],
    ['db-pullover', '덤벨 풀오버', 'dumbbell', 'pullover'],
    ['smith-bench-press', '스미스 벤치프레스', 'smith', 'bench'],
    ['smith-incline-press', '스미스 인클라인 프레스', 'smith', 'incline'],
    ['chest-press-machine', '체스트프레스 머신', 'machine', 'seatedPress'],
    ['incline-chest-press-machine', '인클라인 체스트프레스 머신', 'machine', 'seatedPress'],
    ['decline-chest-press-machine', '디클라인 체스트프레스 머신', 'machine', 'seatedPress'],
    ['pec-deck-fly', '팩덱 플라이', 'machine', 'pecDeck'],
    ['cable-crossover', '케이블 크로스오버', 'cable', 'crossover'],
    ['low-cable-fly', '로우 케이블 플라이', 'cable', 'crossover'],
    ['push-up', '푸시업', 'bodyweight', 'pushup'],
    ['dips-chest', '딥스', 'bodyweight', 'dips'],
    ['assisted-dips', '어시스트 딥스', 'assisted', 'dips'],
  ],
  back: [
    ['pull-up', '풀업', 'bodyweight', 'pullup'],
    ['chin-up', '친업', 'bodyweight', 'pullup'],
    ['assisted-pull-up', '어시스트 풀업', 'assisted', 'pullup'],
    ['lat-pulldown', '랫풀다운', 'cable', 'pulldown'],
    ['wide-pulldown', '와이드 풀다운 머신', 'machine', 'widePulldown'],
    ['wide-pulldown-rear', '와이드 풀다운 리어 머신', 'machine', 'widePulldownRear'],
    ['close-grip-pulldown', '클로즈그립 랫풀다운', 'cable', 'pulldown'],
    ['high-row-machine', '하이로우 머신', 'machine', 'pulldown'],
    ['straight-arm-pulldown', '스트레이트 암 풀다운', 'cable', 'armPulldown'],
    ['barbell-row', '바벨로우', 'barbell', 'bentRow'],
    ['pendlay-row', '펜들레이 로우', 'barbell', 'bentRow'],
    ['t-bar-row', '티바로우', 'barbell', 'bentRow'],
    ['smith-row', '스미스 로우', 'smith', 'bentRow'],
    ['one-arm-db-row', '원암 덤벨로우', 'dumbbell', 'bentRow'],
    ['chest-supported-row', '체스트 서포티드 로우', 'machine', 'supportedRow'],
    ['chest-supported-db-row', '체스트 서포티드 덤벨로우', 'dumbbell', 'supportedRow'],
    ['seated-cable-row', '시티드 케이블로우', 'cable', 'seatedRow'],
    ['seated-row-machine', '시티드로우 머신', 'machine', 'seatedRow'],
    ['low-row-machine', '로우로우 머신', 'machine', 'seatedRow'],
    ['back-extension', '백 익스텐션', 'bodyweight', 'backExtension'],
    ['good-morning', '굿모닝', 'barbell', 'goodMorning'],
    ['rack-pull', '랙풀', 'barbell', 'deadlift'],
    ['inverted-row', '인버티드 로우', 'bodyweight', 'invertedRow'],
  ],
  shoulder: [
    ['overhead-press', '오버헤드프레스', 'barbell', 'overheadPress'],
    ['push-press', '푸시프레스', 'barbell', 'overheadPress'],
    ['seated-barbell-press', '시티드 바벨 숄더프레스', 'barbell', 'seatedOverhead'],
    ['db-shoulder-press', '덤벨 숄더프레스', 'dumbbell', 'seatedOverhead'],
    ['arnold-press', '아놀드 프레스', 'dumbbell', 'seatedOverhead'],
    ['shoulder-press-machine', '숄더프레스 머신', 'machine', 'seatedOverhead'],
    ['smith-shoulder-press', '스미스 숄더프레스', 'smith', 'seatedOverhead'],
    ['db-lateral-raise', '사이드 레터럴 레이즈', 'dumbbell', 'lateralRaise'],
    ['cable-lateral-raise', '케이블 레터럴 레이즈', 'cable', 'lateralRaise'],
    ['lateral-raise-machine', '레터럴 레이즈 머신', 'machine', 'lateralRaise'],
    ['db-front-raise', '덤벨 프론트 레이즈', 'dumbbell', 'frontRaise'],
    ['plate-front-raise', '바벨 프론트 레이즈', 'barbell', 'frontRaise'],
    ['bent-over-lateral-raise', '벤트오버 레터럴 레이즈', 'dumbbell', 'rearFly'],
    ['reverse-pec-deck', '리버스 팩덱 플라이', 'machine', 'pecDeck'],
    ['face-pull', '페이스풀', 'cable', 'facePull'],
    ['upright-row', '업라이트로우', 'barbell', 'uprightRow'],
    ['barbell-shrug', '바벨 슈러그', 'barbell', 'shrug'],
    ['db-shrug', '덤벨 슈러그', 'dumbbell', 'shrug'],
  ],
  arm: [
    ['barbell-curl', '바벨컬', 'barbell', 'curl'],
    ['ez-bar-curl', '이지바컬', 'barbell', 'curl'],
    ['db-curl', '덤벨컬', 'dumbbell', 'curl'],
    ['hammer-curl', '해머컬', 'dumbbell', 'curl'],
    ['incline-db-curl', '인클라인 덤벨컬', 'dumbbell', 'seatedCurl'],
    ['concentration-curl', '컨센트레이션 컬', 'dumbbell', 'seatedCurl'],
    ['preacher-curl', '프리처컬', 'barbell', 'preacher'],
    ['preacher-curl-machine', '프리처컬 머신', 'machine', 'preacher'],
    ['cable-curl', '케이블컬', 'cable', 'curl'],
    ['triceps-pushdown', '트라이셉스 푸시다운', 'cable', 'pushdown'],
    ['rope-pushdown', '로프 푸시다운', 'cable', 'pushdown'],
    ['overhead-cable-extension', '오버헤드 케이블 익스텐션', 'cable', 'overheadExtension'],
    ['db-overhead-extension', '덤벨 오버헤드 익스텐션', 'dumbbell', 'overheadExtension'],
    ['skull-crusher', '라잉 트라이셉스 익스텐션', 'barbell', 'skullCrusher'],
    ['close-grip-bench', '클로즈그립 벤치프레스', 'barbell', 'bench'],
    ['kickback', '덤벨 킥백', 'dumbbell', 'kickback'],
    ['bench-dips', '벤치 딥스', 'bodyweight', 'dips'],
    ['triceps-machine', '트라이셉스 익스텐션 머신', 'machine', 'seatedPress'],
    ['wrist-curl', '리스트컬', 'dumbbell', 'seatedCurl'],
  ],
  core: [
    ['crunch', '크런치', 'bodyweight', 'crunch'],
    ['sit-up', '싯업', 'bodyweight', 'situp'],
    ['ab-crunch-machine', '복근 크런치 머신', 'machine', 'abMachine'],
    ['cable-crunch', '케이블 크런치', 'cable', 'cableCrunch'],
    ['leg-raise', '레그레이즈', 'bodyweight', 'legRaise'],
    ['hanging-leg-raise', '행잉 레그레이즈', 'bodyweight', 'hangingRaise'],
    ['captains-chair', '캡틴체어 니레이즈', 'bodyweight', 'hangingRaise'],
    ['plank', '플랭크', 'bodyweight', 'plank', 'sec'],
    ['side-plank', '사이드 플랭크', 'bodyweight', 'plank', 'sec'],
    ['ab-wheel', '앱 휠 롤아웃', 'bodyweight', 'abWheel'],
    ['russian-twist', '러시안 트위스트', 'bodyweight', 'twist'],
    ['torso-rotation-machine', '토르소 로테이션 머신', 'machine', 'twist'],
    ['mountain-climber', '마운틴 클라이머', 'bodyweight', 'climber'],
    ['dead-bug', '데드버그', 'bodyweight', 'legRaise'],
    ['farmers-walk', '파머스 워크', 'dumbbell', 'walk', 'sec'],
  ],
  compound: [
    ['barbell-squat', '바벨스쿼트', 'barbell', 'squat'],
    ['front-squat', '프론트 스쿼트', 'barbell', 'frontSquat'],
    ['smith-squat', '스미스 스쿼트', 'smith', 'squat'],
    ['goblet-squat', '고블릿 스쿼트', 'kettlebell', 'frontSquat'],
    ['bodyweight-squat', '맨몸 스쿼트', 'bodyweight', 'frontSquat'],
    ['hack-squat', '핵스쿼트', 'machine', 'hackSquat'],
    ['v-squat', 'V 스쿼트', 'machine', 'hackSquat'],
    ['deadlift', '데드리프트', 'barbell', 'deadlift'],
    ['sumo-deadlift', '스모 데드리프트', 'barbell', 'deadlift'],
    ['romanian-deadlift', '루마니안 데드리프트', 'barbell', 'rdl'],
    ['stiff-leg-deadlift', '스티프 레그 데드리프트', 'barbell', 'rdl'],
    ['db-romanian-deadlift', '덤벨 루마니안 데드리프트', 'dumbbell', 'rdl'],
    ['leg-press', '레그프레스', 'machine', 'legPress'],
    ['horizontal-leg-press', '수평 레그프레스', 'machine', 'legPress'],
    ['lunge', '런지', 'bodyweight', 'lunge'],
    ['db-lunge', '덤벨 런지', 'dumbbell', 'lunge'],
    ['barbell-lunge', '바벨 런지', 'barbell', 'lungeBack'],
    ['bulgarian-split-squat', '불가리안 스플릿 스쿼트', 'dumbbell', 'lunge'],
    ['step-up', '스텝업', 'dumbbell', 'stairs'],
    ['kettlebell-swing', '케틀벨 스윙', 'kettlebell', 'swing'],
    ['power-clean', '파워클린', 'barbell', 'clean'],
  ],
  isolation: [
    ['leg-extension', '레그익스텐션', 'machine', 'legExtension'],
    ['lying-leg-curl', '라잉 레그컬', 'machine', 'legCurl'],
    ['seated-leg-curl', '시티드 레그컬', 'machine', 'seatedLegCurl'],
    ['inner-thigh', '이너타이', 'machine', 'thigh'],
    ['outer-thigh', '아웃타이', 'machine', 'thigh'],
    ['hip-thrust', '힙쓰러스트', 'barbell', 'hipThrust'],
    ['hip-thrust-machine', '힙쓰러스트 머신', 'machine', 'hipThrust'],
    ['glute-bridge', '글루트 브릿지', 'bodyweight', 'hipThrust'],
    ['cable-kickback', '케이블 킥백', 'cable', 'legKickback'],
    ['glute-kickback-machine', '글루트 킥백 머신', 'machine', 'legKickback'],
    ['standing-calf-raise', '스탠딩 카프레이즈', 'machine', 'calfRaise'],
    ['smith-calf-raise', '스미스 카프레이즈', 'smith', 'calfRaise'],
    ['seated-calf-raise', '시티드 카프레이즈', 'machine', 'seatedCalf'],
    ['leg-press-calf-raise', '레그프레스 카프레이즈', 'machine', 'legPress'],
  ],
};

const CARDIO: [id: string, name: string, animation: string, kind: CardioKind][] = [
  ['treadmill', '런닝머신', 'run', 'treadmill'],
  ['my-mountain', '마이마운틴', 'inclineWalk', 'incline'],
  ['indoor-cycle', '실내 사이클', 'cycle', 'cycle'],
  ['stair-climber', '천국의 계단', 'stairs', 'stairs'],
  ['rowing-machine', '로잉머신', 'row', 'rower'],
  ['elliptical', '일립티컬', 'elliptical', 'elliptical'],
  ['outdoor-running', '야외 러닝', 'run', 'run'],
  ['walking', '걷기', 'walk', 'walk'],
  ['outdoor-cycling', '야외 사이클링', 'cycle', 'bike_outdoor'],
  ['hiking', '등산', 'inclineWalk', 'hike'],
  ['swimming', '수영', 'swim', 'swim'],
  ['jump-rope', '줄넘기', 'rope', 'rope'],
];

const LOWER = new Set<Subcategory>(['compound', 'isolation']);

export const EXERCISES: Exercise[] = [
  ...(Object.entries(STRENGTH) as [Subcategory, Row[]][]).flatMap(([subcategory, rows]) =>
    rows.map(([id, name, equipment, animation, unit]): Exercise => ({
      id, name, equipment, animation, subcategory,
      category: LOWER.has(subcategory) ? 'lower' : 'upper',
      unit: unit ?? 'reps',
      cardioKind: null,
    })),
  ),
  ...CARDIO.map(([id, name, animation, cardioKind]): Exercise => ({
    id, name, animation, cardioKind,
    category: 'cardio', subcategory: null, equipment: 'cardio', unit: 'reps',
  })),
];
