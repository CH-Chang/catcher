CREATE TABLE plans (
  user_id TEXT NOT NULL,
  id TEXT NOT NULL,
  body TEXT NOT NULL,
  remind_at TEXT,
  PRIMARY KEY (user_id, id)
);

CREATE INDEX plans_by_reminder ON plans (remind_at) WHERE remind_at IS NOT NULL;

CREATE TABLE records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  bank_id TEXT NOT NULL,
  campaign_name TEXT NOT NULL,
  outcome TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX records_by_user ON records (user_id, created_at DESC);

CREATE TABLE devices (
  endpoint TEXT PRIMARY KEY,
  user_id TEXT NOT NULL
);

CREATE INDEX devices_by_user ON devices (user_id);
