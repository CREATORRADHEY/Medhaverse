CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  email text,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS organisations (
  id text PRIMARY KEY,
  name text NOT NULL,
  registration_ref text,
  city text,
  state text DEFAULT 'Rajasthan',
  status text NOT NULL DEFAULT 'unverified' CHECK (status IN ('unverified', 'pending', 'needs_changes', 'verified', 'suspended')),
  review_reason text,
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS memberships (
  actor_id text NOT NULL,
  organisation_id text NOT NULL REFERENCES organisations(id),
  role text NOT NULL CHECK (role IN ('owner', 'operator', 'buyer', 'compliance', 'transport')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'suspended')),
  invited_by text,
  invited_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (actor_id, organisation_id)
);

CREATE TABLE IF NOT EXISTS platform_reviewers (
  actor_id text PRIMARY KEY,
  display_name text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sites (
  id text PRIMARY KEY,
  organisation_id text NOT NULL REFERENCES organisations(id),
  name text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  industrial_area text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS site_assignments (
  actor_id text NOT NULL,
  organisation_id text NOT NULL REFERENCES organisations(id),
  site_id text NOT NULL REFERENCES sites(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (actor_id, organisation_id, site_id)
);

CREATE TABLE IF NOT EXISTS material_categories (
  slug text PRIMARY KEY,
  label text NOT NULL,
  stream_group text NOT NULL,
  requires_expert_review boolean NOT NULL DEFAULT false,
  permitted_in_pilot boolean NOT NULL DEFAULT true,
  default_evidence_note text NOT NULL
);

CREATE TABLE IF NOT EXISTS lots (
  id text PRIMARY KEY,
  organisation_id text NOT NULL REFERENCES organisations(id),
  site_id text NOT NULL REFERENCES sites(id),
  category_slug text NOT NULL REFERENCES material_categories(slug),
  material text NOT NULL,
  origin text NOT NULL DEFAULT 'Manufacturing process',
  description text NOT NULL,
  measurement_basis text NOT NULL DEFAULT 'estimated' CHECK (measurement_basis IN ('measured', 'estimated')),
  submitted_quantity numeric(14,2) NOT NULL CHECK (submitted_quantity > 0),
  submitted_unit text NOT NULL DEFAULT 'kg' CHECK (submitted_unit IN ('kg', 'tonnes')),
  quantity_kg numeric(14,2) NOT NULL CHECK (quantity_kg > 0),
  available_kg numeric(14,2) NOT NULL CHECK (available_kg >= 0),
  min_quantity_kg numeric(14,2) NOT NULL DEFAULT 1 CHECK (min_quantity_kg > 0),
  price_per_kg numeric(14,2),
  currency text NOT NULL DEFAULT 'INR',
  condition text NOT NULL,
  availability_window text NOT NULL DEFAULT 'Immediate pickup',
  available_from timestamptz,
  available_until timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'needs_changes', 'published', 'reserved', 'closed', 'cancelled')),
  requires_classification_review boolean NOT NULL DEFAULT false,
  review_reason text,
  reviewed_by text,
  reviewed_at timestamptz,
  is_illustrative boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS lot_events (
  id text PRIMARY KEY,
  lot_id text NOT NULL REFERENCES lots(id),
  actor_id text NOT NULL,
  event_type text NOT NULL,
  details text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS evidence_files (
  id text PRIMARY KEY,
  organisation_id text NOT NULL REFERENCES organisations(id),
  entity_type text NOT NULL CHECK (entity_type IN ('organisation', 'lot', 'order', 'epr', 'ledger')),
  entity_id text NOT NULL,
  title text NOT NULL,
  doc_type text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  size_bytes integer NOT NULL CHECK (size_bytes >= 0),
  storage_key text NOT NULL,
  sha256 text,
  status text NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'verified', 'rejected', 'expired')),
  expires_at timestamptz,
  uploaded_by text NOT NULL,
  reviewed_by text,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS inquiries (
  id text PRIMARY KEY,
  lot_id text NOT NULL REFERENCES lots(id),
  buyer_id text NOT NULL REFERENCES organisations(id),
  submitted_quantity numeric(14,2) NOT NULL CHECK (submitted_quantity > 0),
  submitted_unit text NOT NULL DEFAULT 'kg' CHECK (submitted_unit IN ('kg', 'tonnes')),
  quantity_kg numeric(14,2) NOT NULL CHECK (quantity_kg > 0),
  message text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled')),
  decision_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id text PRIMARY KEY,
  inquiry_id text UNIQUE NOT NULL REFERENCES inquiries(id),
  lot_id text NOT NULL REFERENCES lots(id),
  seller_id text NOT NULL REFERENCES organisations(id),
  buyer_id text NOT NULL REFERENCES organisations(id),
  site_id text NOT NULL REFERENCES sites(id),
  quantity_kg numeric(14,2) NOT NULL CHECK (quantity_kg > 0),
  picked_up_kg numeric(14,2) NOT NULL DEFAULT 0 CHECK (picked_up_kg >= 0),
  delivered_kg numeric(14,2) NOT NULL DEFAULT 0 CHECK (delivered_kg >= 0),
  accepted_kg numeric(14,2) NOT NULL DEFAULT 0 CHECK (accepted_kg >= 0),
  unit_price_inr numeric(14,2),
  status text NOT NULL DEFAULT 'pending_checks' CHECK (status IN ('pending_checks', 'ready_for_pickup', 'in_transit', 'delivered', 'closed', 'disputed', 'cancelled')),
  checks_status text NOT NULL DEFAULT 'pending' CHECK (checks_status IN ('pending', 'approved_demo', 'approved_verified', 'blocked')),
  checks_note text,
  version integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_events (
  id text PRIMARY KEY,
  order_id text NOT NULL REFERENCES orders(id),
  actor_id text NOT NULL,
  event_type text NOT NULL,
  quantity_kg numeric(14,2),
  note text NOT NULL,
  metadata_json text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS handoffs (
  id text PRIMARY KEY,
  order_id text NOT NULL REFERENCES orders(id),
  recorded_by text NOT NULL,
  stage text NOT NULL CHECK (stage IN ('pickup', 'delivery')),
  submitted_quantity numeric(14,2) NOT NULL CHECK (submitted_quantity > 0),
  submitted_unit text NOT NULL DEFAULT 'kg' CHECK (submitted_unit IN ('kg', 'tonnes')),
  recorded_weight_kg numeric(14,2) NOT NULL CHECK (recorded_weight_kg > 0),
  vehicle_ref text,
  challan_ref text,
  notes text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS disputes (
  id text PRIMARY KEY,
  order_id text NOT NULL REFERENCES orders(id),
  raised_by text NOT NULL,
  reason_code text NOT NULL CHECK (reason_code IN ('weight_mismatch', 'quality_mismatch', 'documentation', 'other')),
  claimed_weight_kg numeric(14,2),
  description text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved_accepted', 'resolved_cancelled')),
  resolution_note text,
  resolved_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE IF NOT EXISTS reviews (
  id text PRIMARY KEY,
  entity_type text NOT NULL CHECK (entity_type IN ('organisation', 'lot', 'order_checks', 'evidence', 'epr_assessment')),
  entity_id text NOT NULL,
  reviewer_id text NOT NULL,
  decision text NOT NULL,
  reason text NOT NULL,
  is_illustrative_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ledger_events (
  id text PRIMARY KEY,
  organisation_id text NOT NULL REFERENCES organisations(id),
  site_id text REFERENCES sites(id),
  stream_key text NOT NULL,
  category_slug text REFERENCES material_categories(slug),
  lot_id text REFERENCES lots(id),
  order_id text REFERENCES orders(id),
  event_type text NOT NULL CHECK (event_type IN (
    'generated_estimated',
    'generated_measured',
    'listed',
    'allocated',
    'picked_up',
    'delivered',
    'accepted',
    'rejected',
    'processed_confirmed'
  )),
  measurement_basis text NOT NULL CHECK (measurement_basis IN ('measured', 'estimated', 'self_reported', 'evidenced')),
  submitted_quantity numeric(14,2) NOT NULL,
  submitted_unit text NOT NULL DEFAULT 'kg' CHECK (submitted_unit IN ('kg', 'tonnes')),
  quantity_kg numeric(14,2) NOT NULL,
  evidence_id text REFERENCES evidence_files(id),
  actor_id text NOT NULL,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS epr_assessments (
  id text PRIMARY KEY,
  organisation_id text NOT NULL REFERENCES organisations(id),
  waste_stream text NOT NULL,
  category_slug text REFERENCES material_categories(slug),
  legal_role text NOT NULL,
  financial_year text NOT NULL,
  registration_reference text,
  supporting_notes text,
  status text NOT NULL DEFAULT 'needs_expert_review' CHECK (status IN ('possibly_applicable', 'needs_expert_review', 'confirmed_applicable', 'not_applicable')),
  rule_source text,
  reviewer_id text,
  reviewed_at timestamptz,
  review_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_events (
  id text PRIMARY KEY,
  request_id text,
  actor_id text NOT NULL,
  organisation_id text,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  action text NOT NULL,
  details text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS outbox_events (
  id text PRIMARY KEY,
  event_type text NOT NULL,
  aggregate_type text NOT NULL,
  aggregate_id text NOT NULL,
  payload_json text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'dispatched')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  idempotency_key text NOT NULL,
  actor_id text NOT NULL,
  route text NOT NULL,
  request_hash text NOT NULL,
  response_status integer NOT NULL,
  response_body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (idempotency_key, actor_id, route)
);
