CREATE TABLE IF NOT EXISTS organisations (
  id text PRIMARY KEY, name text NOT NULL, status text NOT NULL DEFAULT 'pending'
);
CREATE TABLE IF NOT EXISTS memberships (
  actor_id text NOT NULL, organisation_id text NOT NULL REFERENCES organisations(id),
  role text NOT NULL, PRIMARY KEY (actor_id, organisation_id)
);
CREATE TABLE IF NOT EXISTS platform_reviewers (
  actor_id text PRIMARY KEY, active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS sites (
  id text PRIMARY KEY, organisation_id text NOT NULL REFERENCES organisations(id),
  name text NOT NULL, city text NOT NULL, state text NOT NULL
);
CREATE TABLE IF NOT EXISTS lots (
  id text PRIMARY KEY, organisation_id text NOT NULL REFERENCES organisations(id),
  site_id text NOT NULL REFERENCES sites(id), material text NOT NULL,
  description text NOT NULL, quantity_kg numeric(14,2) NOT NULL CHECK (quantity_kg > 0),
  available_kg numeric(14,2) NOT NULL CHECK (available_kg >= 0),
  price_per_kg numeric(14,2), condition text NOT NULL,
  status text NOT NULL DEFAULT 'draft', created_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS inquiries (
  id text PRIMARY KEY, lot_id text NOT NULL REFERENCES lots(id),
  buyer_id text NOT NULL REFERENCES organisations(id),
  quantity_kg numeric(14,2) NOT NULL CHECK (quantity_kg > 0),
  message text NOT NULL, status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(lot_id, buyer_id)
);
CREATE TABLE IF NOT EXISTS orders (
  id text PRIMARY KEY, inquiry_id text UNIQUE NOT NULL REFERENCES inquiries(id),
  lot_id text NOT NULL REFERENCES lots(id), seller_id text NOT NULL REFERENCES organisations(id),
  buyer_id text NOT NULL REFERENCES organisations(id),
  quantity_kg numeric(14,2) NOT NULL, status text NOT NULL DEFAULT 'pending_checks',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_events (
  id text PRIMARY KEY, actor_id text NOT NULL, organisation_id text,
  entity_type text NOT NULL, entity_id text NOT NULL, action text NOT NULL,
  details text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS epr_assessments (
  id text PRIMARY KEY, organisation_id text NOT NULL REFERENCES organisations(id),
  waste_stream text NOT NULL, legal_role text NOT NULL, financial_year text NOT NULL,
  status text NOT NULL DEFAULT 'needs_expert_review',
  official_registration text, review_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
