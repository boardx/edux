-- Applicant contact information is never joined to learner records.
CREATE TABLE IF NOT EXISTS pilot_applications(
 id TEXT PRIMARY KEY, institution TEXT NOT NULL, email TEXT UNIQUE NOT NULL COLLATE NOCASE,
 created INTEGER NOT NULL, consent_version INTEGER NOT NULL DEFAULT 1
);
-- Only a private operator can create this row after checking faculty status.
CREATE TABLE IF NOT EXISTS pilot_faculty(
 reviewer TEXT PRIMARY KEY, access_digest TEXT NOT NULL UNIQUE,
 verified INTEGER NOT NULL, expires INTEGER NOT NULL, method TEXT NOT NULL,
 revoked INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS pilot_reviews(
 reviewer TEXT NOT NULL, course INTEGER NOT NULL, revision TEXT NOT NULL,
 scores TEXT NOT NULL, total INTEGER NOT NULL CHECK(total BETWEEN 5 AND 50),
 decision TEXT NOT NULL CHECK(decision IN ('approve','revise')),
 note TEXT NOT NULL, recorded INTEGER NOT NULL, consent_version INTEGER NOT NULL DEFAULT 1,
 PRIMARY KEY(reviewer,course,revision)
);
CREATE INDEX IF NOT EXISTS pilot_by_revision ON pilot_reviews(course,revision,recorded);
CREATE TABLE IF NOT EXISTS pilot_invites(
 id TEXT PRIMARY KEY, course INTEGER NOT NULL, revision TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('student','faculty')), created INTEGER NOT NULL, expires INTEGER NOT NULL,
 used INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS pilot_learners(
 id TEXT PRIMARY KEY, course INTEGER NOT NULL, revision TEXT NOT NULL, role TEXT NOT NULL,
 started INTEGER NOT NULL, seen INTEGER NOT NULL, finished INTEGER,
 seconds INTEGER NOT NULL DEFAULT 0, step INTEGER NOT NULL DEFAULT 1 CHECK(step BETWEEN 1 AND 11),
 mask INTEGER NOT NULL DEFAULT 0 CHECK(mask BETWEEN 0 AND 1023),
 pre INTEGER NOT NULL CHECK(pre BETWEEN 0 AND 2), post INTEGER CHECK(post BETWEEN 0 AND 2),
 rating INTEGER CHECK(rating BETWEEN 1 AND 10), issue TEXT, consent_version INTEGER NOT NULL DEFAULT 1,
 CHECK(finished IS NULL OR mask=1023), CHECK(post IS NULL OR finished IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS pilot_class ON pilot_learners(course,revision,role);
CREATE INDEX IF NOT EXISTS pilot_start ON pilot_learners(started);
CREATE TABLE IF NOT EXISTS pilot_priorities(
 course INTEGER PRIMARY KEY, revision TEXT NOT NULL, checked INTEGER NOT NULL, status TEXT NOT NULL,
 summary TEXT NOT NULL, action TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pilot_generation (
 id INTEGER PRIMARY KEY CHECK(id=1), withdrawals INTEGER NOT NULL
);
INSERT OR IGNORE INTO pilot_generation(id,withdrawals) VALUES(1,0);
CREATE TRIGGER IF NOT EXISTS pilot_clear_report AFTER DELETE ON pilot_learners BEGIN
 UPDATE pilot_generation SET withdrawals=withdrawals+1 WHERE id=1;
 DELETE FROM pilot_priorities WHERE course=OLD.course;
END;
