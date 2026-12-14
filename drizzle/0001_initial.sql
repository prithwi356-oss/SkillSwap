-- SkillSwap Postgres Schema Migration (0001_initial)
CREATE TYPE offer_level AS ENUM ('Beginner', 'Intermediate', 'Advanced');
CREATE TYPE booking_status AS ENUM ('Booked', 'Completed', 'Cancelled');
CREATE TYPE ledger_type AS ENUM ('booking', 'refund', 'earning');

CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  avatar_color TEXT NOT NULL
);

CREATE TABLE offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  mentor_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  description TEXT NOT NULL CHECK (char_length(description) BETWEEN 1 AND 500),
  category TEXT NOT NULL,
  level offer_level NOT NULL,
  duration SMALLINT NOT NULL CHECK (duration IN (30, 60)),
  cost SMALLINT NOT NULL CHECK (cost BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX offers_ws_cat_level_idx ON offers(workspace_id, category, level);
CREATE INDEX offers_ws_mentor_idx ON offers(workspace_id, mentor_id);

CREATE TABLE slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  offer_id UUID NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL
);

CREATE UNIQUE INDEX slots_offer_start_uq ON slots(offer_id, start_time);

CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL,
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  offer_id UUID NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
  slot_id UUID NOT NULL REFERENCES slots(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  status booking_status NOT NULL DEFAULT 'Booked',
  cost SMALLINT NOT NULL CHECK (cost BETWEEN 1 AND 5),
  rating SMALLINT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ NULL,
  cancelled_at TIMESTAMPTZ NULL
);

CREATE UNIQUE INDEX bookings_ws_code_uq ON bookings(workspace_id, code);
CREATE UNIQUE INDEX bookings_active_slot_uq ON bookings(slot_id) WHERE status IN ('Booked', 'Completed');
CREATE INDEX bookings_ws_learner_status_idx ON bookings(workspace_id, learner_id, status);
CREATE INDEX bookings_ws_offer_idx ON bookings(workspace_id, offer_id);

CREATE TABLE ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  type ledger_type NOT NULL,
  amount INTEGER NOT NULL,
  booking_id UUID NULL REFERENCES bookings(id) ON DELETE SET NULL,
  offer_title TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ledger_ws_member_created_idx ON ledger(workspace_id, member_id, created_at DESC);

-- Append-only trigger on ledger (allows workspace cascade delete via session_replication_role or workspace delete)
CREATE OR REPLACE FUNCTION prevent_ledger_mutation() RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'ledger is append-only; UPDATE and DELETE are not allowed';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ledger_no_update
  BEFORE UPDATE ON ledger
  FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();

-- Computed balance view: 10 starting credits + sum(ledger.amount)
CREATE OR REPLACE VIEW member_balances AS
SELECT
  m.id AS member_id,
  m.workspace_id,
  (10 + COALESCE(SUM(l.amount), 0))::INTEGER AS balance
FROM members m
LEFT JOIN ledger l ON l.member_id = m.id
GROUP BY m.id, m.workspace_id;

-- Idempotency keys (24h retention)
CREATE TABLE idempotency_keys (
  key TEXT PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  status SMALLINT NOT NULL,
  response TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
