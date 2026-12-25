-- A room owns its totals. No pupil names, individual answers, parent IDs or IPs.
CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY NOT NULL,
  course INTEGER NOT NULL,
  owner_hash TEXT NOT NULL,
  origin TEXT NOT NULL CHECK (origin IN ('direct','repeat','referral')),
  created TEXT NOT NULL,
  expires TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 0,
  first_pass INTEGER NOT NULL DEFAULT 0,
  miss0 INTEGER NOT NULL DEFAULT 0,
  miss1 INTEGER NOT NULL DEFAULT 0,
  miss2 INTEGER NOT NULL DEFAULT 0,
  miss3 INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS rooms_expiry ON rooms(expires);

-- A receipt is salted by its room ID and is never associated with a score.
CREATE TABLE IF NOT EXISTS room_receipts (
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  receipt_hash TEXT NOT NULL,
  PRIMARY KEY (room_id,receipt_hash)
) WITHOUT ROWID;

-- Record events in the same transaction as the change that caused them.
CREATE TRIGGER IF NOT EXISTS rooms_created AFTER INSERT ON rooms
BEGIN
  INSERT INTO counts(day,event,course) VALUES (date(NEW.created),'room_create',NEW.course)
    ON CONFLICT(day,event,course) DO UPDATE SET n=n+1;
  INSERT INTO counts(day,event,course)
    SELECT date(NEW.created),'room_' || NEW.origin,NEW.course WHERE NEW.origin <> 'direct'
    ON CONFLICT(day,event,course) DO UPDATE SET n=n+1;
END;

CREATE TRIGGER IF NOT EXISTS rooms_completed AFTER UPDATE OF total ON rooms
WHEN NEW.total > OLD.total
BEGIN
  INSERT INTO counts(event,course) VALUES ('room_complete',NEW.course)
    ON CONFLICT(day,event,course) DO UPDATE SET n=n+1;
END;

-- The third distinct receipt activates a room exactly once. The cohort events
-- use the UTC creation date so the report can compare fully elapsed windows.
CREATE TRIGGER IF NOT EXISTS rooms_activated AFTER UPDATE OF total ON rooms
WHEN OLD.total < 3 AND NEW.total >= 3
BEGIN
  INSERT INTO counts(day,event,course) VALUES
    (CURRENT_DATE,'room_active',NEW.course),
    (date(NEW.created),'room_cohort_active',NEW.course)
    ON CONFLICT(day,event,course) DO UPDATE SET n=n+1;
  INSERT INTO counts(day,event,course)
    SELECT CURRENT_DATE,'room_' || NEW.origin || '_active',NEW.course WHERE NEW.origin <> 'direct'
    UNION ALL
    SELECT date(NEW.created),'room_cohort_' || NEW.origin || '_active',NEW.course WHERE NEW.origin <> 'direct'
    ON CONFLICT(day,event,course) DO UPDATE SET n=n+1;
END;
