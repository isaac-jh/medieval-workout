CREATE TABLE users (
  uid            INTEGER PRIMARY KEY CHECK (uid BETWEEN 100000000 AND 999999999),
  login_id       TEXT NOT NULL,
  password_hash  TEXT NOT NULL,
  nickname       TEXT NOT NULL,
  avatar         JSONB NOT NULL,
  activity       JSONB NOT NULL,
  mode           TEXT NOT NULL DEFAULT 'bulk' CHECK (mode IN ('bulk', 'cut')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_login_id_key ON users (lower(login_id));

-- Sessions never expire by design; they end only on logout. Only a hash of the token is stored.
CREATE TABLE sessions (
  token_hash  TEXT PRIMARY KEY,
  uid         INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX sessions_uid_idx ON sessions (uid);

CREATE TABLE exercises (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL CHECK (category IN ('upper', 'lower', 'cardio')),
  subcategory TEXT CHECK (subcategory IN ('chest','back','shoulder','arm','core','compound','isolation')),
  equipment   TEXT NOT NULL,
  animation   TEXT NOT NULL,
  unit        TEXT NOT NULL DEFAULT 'reps' CHECK (unit IN ('reps', 'sec')),
  cardio_kind TEXT,
  sort_order  INTEGER NOT NULL,
  CHECK ((category = 'cardio') = (subcategory IS NULL)),
  CHECK ((category = 'cardio') = (cardio_kind IS NOT NULL))
);

CREATE TABLE workout_logs (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  uid           INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  exercise_id   TEXT NOT NULL REFERENCES exercises,
  performed_on  DATE NOT NULL,
  sets          JSONB,          -- strength: [{"weight": 70, "reps": 8}, ...]
  cardio        JSONB,          -- cardio inputs plus the computed calorie result
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((sets IS NULL) <> (cardio IS NULL))
);
CREATE INDEX workout_logs_user_date_idx ON workout_logs (uid, performed_on DESC);
CREATE INDEX workout_logs_user_exercise_idx ON workout_logs (uid, exercise_id, performed_on DESC);

CREATE TABLE inbody_records (
  uid                INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  measured_at        TIMESTAMP NOT NULL,   -- local time exactly as exported by the InBody app
  weight             REAL NOT NULL,
  skeletal_muscle    REAL,
  body_fat_mass      REAL,
  body_fat_pct       REAL,
  bmi                REAL,
  bmr                REAL,
  score              REAL,
  visceral_level     REAL,
  waist_hip_ratio    REAL,
  body_water         REAL,
  raw                JSONB NOT NULL,
  PRIMARY KEY (uid, measured_at)
);

-- One row per user, kind and ISO week: the primary key is what enforces the weekly AI quota.
CREATE TABLE ai_plans (
  uid         INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN ('routine', 'nutrition')),
  week_start  DATE NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('pending', 'done', 'failed')),
  attempts    INTEGER NOT NULL DEFAULT 0,
  result      JSONB,
  error       TEXT,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (uid, kind, week_start)
);
