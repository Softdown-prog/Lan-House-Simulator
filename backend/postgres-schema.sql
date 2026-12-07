CREATE TABLE IF NOT EXISTS lhs_documents (
  scope text COLLATE "C" NOT NULL,
  id text COLLATE "C" NOT NULL,
  body jsonb NOT NULL CHECK (jsonb_typeof(body) = 'object'),
  PRIMARY KEY (scope, id)
);
CREATE INDEX IF NOT EXISTS lhs_documents_history_idx
  ON lhs_documents (scope, (body->>'at') DESC, id DESC);
CREATE INDEX IF NOT EXISTS lhs_documents_orders_idx
  ON lhs_documents (scope, (body->>'createdAt') DESC, id DESC);
CREATE INDEX IF NOT EXISTS lhs_documents_type_idx
  ON lhs_documents (scope, (body->>'type'));
CREATE INDEX IF NOT EXISTS lhs_documents_expiry_idx
  ON lhs_documents ((body->>'expiresAt')) WHERE scope = '["rateLimits"]';
CREATE TABLE IF NOT EXISTS lhs_data_import (
  singleton boolean PRIMARY KEY CHECK (singleton),
  imported_at timestamptz NOT NULL DEFAULT now(),
  document_count integer NOT NULL CHECK (document_count >= 0)
);

-- Payloads remain private; metadata continues to use the revisioned slot.
CREATE TABLE IF NOT EXISTS lhs_save_objects (
  object_key text COLLATE "C" PRIMARY KEY,
  payload bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
