CREATE TABLE contents (
  id TEXT PRIMARY KEY,
  rateable INTEGER NOT NULL CHECK (rateable IN (0, 1)),
  active INTEGER NOT NULL CHECK (active IN (0, 1)),
  version TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE ratings (
  content_id TEXT NOT NULL,
  reader_hash TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (content_id, reader_hash)
);

CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE subscribers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'active')),
  confirmation_hash TEXT,
  confirmation_expires_at TEXT,
  consent_version TEXT NOT NULL,
  created_at TEXT NOT NULL,
  confirmed_at TEXT
);

CREATE UNIQUE INDEX idx_subscribers_confirmation ON subscribers (confirmation_hash);

CREATE TABLE suppressions (
  email_hmac TEXT PRIMARY KEY,
  reason TEXT NOT NULL CHECK (reason IN ('unsubscribe', 'hard_bounce', 'complaint')),
  created_at TEXT NOT NULL
);

CREATE TABLE sends (
  edition TEXT PRIMARY KEY,
  content_hash TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('in_progress', 'completed')),
  total INTEGER NOT NULL,
  sent INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  completed_at TEXT
);

CREATE TABLE deliveries (
  edition TEXT NOT NULL,
  subscriber_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sending', 'sent', 'review', 'failed')),
  provider_id TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (edition, subscriber_id)
);

CREATE TABLE webhook_events (
  provider TEXT NOT NULL,
  event_id TEXT NOT NULL,
  received_at TEXT NOT NULL,
  PRIMARY KEY (provider, event_id)
);

CREATE INDEX idx_rate_limits_expires ON rate_limits (expires_at);
CREATE INDEX idx_subscribers_status ON subscribers (status);
CREATE INDEX idx_deliveries_edition_status ON deliveries (edition, status);
CREATE INDEX idx_sends_completed ON sends (completed_at);
CREATE INDEX idx_webhook_events_received ON webhook_events (received_at);
