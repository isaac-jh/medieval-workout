# 중세 단련소 (Medieval Workout)

중세 판타지 픽셀 풍 운동 기록 PWA입니다. 운동을 꾸준히 하면 아바타의 장비가 좋아집니다.

| 계층 | 기술 | 위치 |
|---|---|---|
| 프론트 | React, Vite, nginx, PWA | `frontend/` |
| 백엔드 | Node 24 (TypeScript 직접 실행), Fastify | `backend/` |
| DB | PostgreSQL 17 | `db/migrations/` |

## 실행

```sh
cp .env.example .env   # GEMINI_API_KEY와 POSTGRES_PASSWORD를 채우세요
docker compose up -d --build
```

http://localhost:8080 에서 열립니다. 마이그레이션과 운동 데이터(139종)는 서버가 시작할 때 자동으로 들어갑니다.

휴대폰에 앱으로 설치하려면 HTTPS가 필요합니다. 앞단에 HTTPS 프록시를 두고 `X-Forwarded-Proto`를 넘겨주세요.

### 개발

```sh
cd backend && npm install && npm run dev      # .env의 DATABASE_URL 필요
cd frontend && npm install && npm run dev     # /api는 localhost:3000으로 전달
cd backend && npm run typecheck && npm test
```

## 계산 방법

- **유지 칼로리**: 기초대사량 × 직업 계수(1.25 / 1.35 / 1.5) + 걸음 + 근력운동. 유산소는 기록할 때 따로 계산합니다.
- **목표 칼로리**: 벌크업 +10%, 컷팅 -20% (기초대사량 아래로는 내려가지 않음).
- **유산소**: 걷기, 달리기, 계단, 와트 입력 사이클은 ACSM 공식, 로잉은 Concept2 공식, 나머지는 MET. 식사량 조절에는 안정 시 열량을 뺀 순 소모를 씁니다.
- **근손실 위험**: 최근 7일 순 소모를 목표 잉여/적자와 비교하고, 유산소 종류별 간섭 가중치(경험칙)를 반영합니다. 제지방 손실 상한은 Forbes 곡선으로 구합니다.
- **복장**: 최근 7일 중 3일 이상 운동하면 2주에 한 단계 오르고, 7일을 넘겨 쉬면 4주에 한 단계 내려갑니다.

모두 추정치이며 의학적 조언이 아닙니다.

## AI 사용

| 용도 | 모델 | 제한 |
|---|---|---|
| 주간 루틴, 식단 | `gemini-4-hydrogen` → `gemini-3.8-flash` → `gemini-3.6-flash` (`GEMINI_PLAN_MODEL`, 쉼표로 구분) | 종류별로 유저당 주 1회 (월요일 초기화, 실패는 제외) |
| 닉네임 추천 | `gemini-3.5-flash-lite` (`GEMINI_NICKNAME_MODEL`) | IP당 분당 10회 |

루틴과 식단은 앞 모델이 3분 안에 답하지 않거나 사용 한도(429)나 서버 오류(5xx)로 막히면 바로 다음 모델로 넘어갑니다. 모두 막히면 약 1시간 동안 다시 시도합니다.

신체 수치, 활동량, 운동 기록만 보내고 닉네임, 아이디, UID는 보내지 않습니다. API 키는 백엔드에서만 씁니다.

운동 동작, 아바타, 배경은 모두 코드로 그린 픽셀 아트입니다. 글꼴은 [Galmuri](https://github.com/quiple/galmuri)입니다.
