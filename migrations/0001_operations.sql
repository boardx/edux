CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  received TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  institution TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  plan TEXT NOT NULL CHECK(plan IN ('educator','department','campus')),
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','pilot','won','closed')),
  consent_version INTEGER NOT NULL DEFAULT 1,
  UNIQUE(email,plan)
);
CREATE INDEX IF NOT EXISTS by_received ON inquiries(received);
CREATE TABLE IF NOT EXISTS counts (
  day TEXT NOT NULL DEFAULT CURRENT_DATE,
  event TEXT NOT NULL,
  course INTEGER NOT NULL DEFAULT 0,
  n INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(day,event,course)
);
CREATE TABLE IF NOT EXISTS daily (
  day TEXT PRIMARY KEY,
  plans INTEGER NOT NULL,
  adapted INTEGER NOT NULL,
  new_inquiries INTEGER NOT NULL,
  positive INTEGER NOT NULL,
  revise INTEGER NOT NULL,
  review_course INTEGER,
  priority TEXT NOT NULL,
  checked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
