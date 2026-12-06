import type { Database } from './index.js';

export const MATERIAL_CATEGORIES = [
  {
    slug: 'corrugated-cardboard',
    label: 'Corrugated cardboard & OCC',
    streamGroup: 'paper_packaging',
    requiresExpertReview: false,
    permittedInPilot: true,
    defaultEvidenceNote: 'Bale photos, approximate dry weight basis, and generator site declaration.',
  },
  {
    slug: 'kraft-paper',
    label: 'Kraft paper & core tubes',
    streamGroup: 'paper_packaging',
    requiresExpertReview: false,
    permittedInPilot: true,
    defaultEvidenceNote: 'Photos showing dry, oil-free storage and estimated or measured weight.',
  },
  {
    slug: 'hdpe-packaging',
    label: 'HDPE drums & rigid scrap',
    streamGroup: 'plastics',
    requiresExpertReview: true,
    permittedInPilot: true,
    defaultEvidenceNote: 'Prior contents declaration (non-hazardous), wash status, and category review required.',
  },
  {
    slug: 'ldpe-film',
    label: 'LDPE stretch & shrink film',
    streamGroup: 'plastics',
    requiresExpertReview: true,
    permittedInPilot: true,
    defaultEvidenceNote: 'Baling/contamination photos and plastic stream classification check.',
  },
  {
    slug: 'pet-flakes',
    label: 'PET sheet & trim scrap',
    streamGroup: 'plastics',
    requiresExpertReview: true,
    permittedInPilot: true,
    defaultEvidenceNote: 'Polymer grade note, moisture check, and category review required.',
  },
  {
    slug: 'steel-offcuts',
    label: 'Mild steel sheet offcuts',
    streamGroup: 'metals',
    requiresExpertReview: false,
    permittedInPilot: true,
    defaultEvidenceNote: 'Weighbridge or scale note and alloy/oil condition summary.',
  },
  {
    slug: 'wood-pallets',
    label: 'Surplus wooden pallets & crates',
    streamGroup: 'wood',
    requiresExpertReview: false,
    permittedInPilot: true,
    defaultEvidenceNote: 'Count/weight estimate and treatment/nail condition note.',
  },
  {
    slug: 'unknown',
    label: 'Other / unclassified stream (human review)',
    streamGroup: 'unclassified',
    requiresExpertReview: true,
    permittedInPilot: true,
    defaultEvidenceNote: 'Unknown classifications always route to human review before publication or pickup.',
  },
] as const;

export async function seedReferenceCategories(db: Database): Promise<void> {
  for (const cat of MATERIAL_CATEGORIES) {
    await db.query(
      `INSERT INTO material_categories (slug, label, stream_group, requires_expert_review, permitted_in_pilot, default_evidence_note)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (slug) DO NOTHING`,
      [cat.slug, cat.label, cat.streamGroup, cat.requiresExpertReview, cat.permittedInPilot, cat.defaultEvidenceNote]
    );
  }
}

export async function seedDemoData(db: Database): Promise<void> {
  await seedReferenceCategories(db);

  await db.query(
    `INSERT INTO users (id, email, display_name) VALUES
     ('demo-producer', 'asha.demo@aravali.example', 'Asha Sharma (Demo Owner)'),
     ('demo-operator', 'ramesh.demo@aravali.example', 'Ramesh Patel (Demo Site Operator)'),
     ('demo-buyer', 'vikram.demo@pinkcity.example', 'Vikram Mehta (Demo Buyer)'),
     ('demo-compliance', 'neha.demo@aravali.example', 'Neha Gupta (Demo Compliance)'),
     ('demo-reviewer', 'reviewer.demo@medhaverse.example', 'MedhaVerse Pilot Reviewer')
     ON CONFLICT (id) DO NOTHING`
  );

  await db.query(
    `INSERT INTO platform_reviewers (actor_id, display_name, active) VALUES
     ('demo-reviewer', 'MedhaVerse Pilot Reviewer', true)
     ON CONFLICT (actor_id) DO NOTHING`
  );

  await db.query(
    `INSERT INTO organisations (id, name, registration_ref, city, state, status, review_reason) VALUES
     ('producer', 'Aravali Packaging Works (Demo)', 'DEMO-RJ-ORG-001', 'Jaipur', 'Rajasthan', 'verified', 'Illustrative pilot verification only — not government accreditation.'),
     ('buyer', 'Pink City Paper Recyclers (Demo)', 'DEMO-RJ-ORG-002', 'Jaipur', 'Rajasthan', 'verified', 'Illustrative pilot verification only — not government accreditation.'),
     ('marwar', 'Marwar Polymer Works (Demo)', 'DEMO-RJ-ORG-003', 'Jodhpur', 'Rajasthan', 'pending', 'Awaiting internal marketplace document check.')
     ON CONFLICT (id) DO NOTHING`
  );

  await db.query(
    `INSERT INTO memberships (actor_id, organisation_id, role, status) VALUES
     ('demo-producer', 'producer', 'owner', 'active'),
     ('demo-producer', 'marwar', 'owner', 'active'),
     ('demo-operator', 'producer', 'operator', 'active'),
     ('demo-buyer', 'buyer', 'buyer', 'active'),
     ('demo-compliance', 'producer', 'compliance', 'active'),
     ('demo-compliance', 'marwar', 'compliance', 'active')
     ON CONFLICT (actor_id, organisation_id) DO NOTHING`
  );

  await db.query(
    `INSERT INTO sites (id, organisation_id, name, city, state, industrial_area) VALUES
     ('jaipur', 'producer', 'Sitapura Unit', 'Jaipur', 'Rajasthan', 'Sitapura Industrial Area Phase II'),
     ('bhiwadi', 'producer', 'RIICO Bhiwadi Unit', 'Bhiwadi', 'Rajasthan', 'RIICO Industrial Area Phase III'),
     ('jodhpur', 'marwar', 'Boranada Unit', 'Jodhpur', 'Rajasthan', 'Boranada Industrial Park'),
     ('jaipur-buyer', 'buyer', 'VKI Processing Yard', 'Jaipur', 'Rajasthan', 'Vishwakarma Industrial Area')
     ON CONFLICT (id) DO NOTHING`
  );

  await db.query(
    `INSERT INTO site_assignments (actor_id, organisation_id, site_id) VALUES
     ('demo-operator', 'producer', 'jaipur')
     ON CONFLICT (actor_id, organisation_id, site_id) DO NOTHING`
  );

  const futureExpiry = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();

  await db.query(
    `INSERT INTO lots (
      id, organisation_id, site_id, category_slug, material, origin, description,
      measurement_basis, submitted_quantity, submitted_unit, quantity_kg, available_kg,
      min_quantity_kg, price_per_kg, currency, condition, availability_window,
      status, requires_classification_review, review_reason, reviewed_by, is_illustrative
    ) VALUES (
      'sample-lot', 'producer', 'jaipur', 'corrugated-cardboard', 'Corrugated cardboard',
      'Box die-cutting and trimming line',
      'Clean corrugated cardboard offcuts from packaging operations. Illustrative demo material; classification and movement permissions require review before real dispatch.',
      'measured', 1200, 'kg', 1200, 1200, 200, 12, 'INR', 'Dry, sorted, strapped bales',
      'Ready for pickup · Mon–Sat, 09:00–17:00',
      'published', false, 'Illustrative pilot listing approved for demo discovery.', 'demo-reviewer', true
    )
    ON CONFLICT (id) DO NOTHING`
  );

  await db.query(
    `INSERT INTO evidence_files (
      id, organisation_id, entity_type, entity_id, title, doc_type,
      file_name, mime_type, size_bytes, storage_key, status, expires_at, uploaded_by, reviewed_by, review_note
    ) VALUES (
      'sample-evidence-1', 'producer', 'lot', 'sample-lot',
      'Illustrative Bale Photo & Scale Ticket', 'weighment_photo',
      'demo-bale-scale-ticket.pdf', 'application/pdf', 42810,
      'demo/producer/sample-lot/demo-bale-scale-ticket.pdf', 'verified', $1,
      'demo-producer', 'demo-reviewer', 'Illustrative demo evidence record.'
    )
    ON CONFLICT (id) DO NOTHING`,
    [futureExpiry]
  );

  await db.query(
    `INSERT INTO lot_events (id, lot_id, actor_id, event_type, details) VALUES
     ('sample-lot-ev-1', 'sample-lot', 'demo-producer', 'draft_created', 'Illustrative seed lot created (1200 kg measured).'),
     ('sample-lot-ev-2', 'sample-lot', 'demo-reviewer', 'published', 'Illustrative pilot listing published for demonstration.')
     ON CONFLICT (id) DO NOTHING`
  );

  await db.query(
    `INSERT INTO ledger_events (
      id, organisation_id, site_id, stream_key, category_slug, lot_id,
      event_type, measurement_basis, submitted_quantity, submitted_unit, quantity_kg,
      evidence_id, actor_id, note
    ) VALUES
     ('sample-led-1', 'producer', 'jaipur', 'corrugated-cardboard', 'corrugated-cardboard', 'sample-lot',
      'generated_measured', 'measured', 1200, 'kg', 1200, 'sample-evidence-1', 'demo-producer',
      'Illustrative weighbridge-measured corrugated offcuts at Sitapura Unit.'),
     ('sample-led-2', 'producer', 'jaipur', 'corrugated-cardboard', 'corrugated-cardboard', 'sample-lot',
      'listed', 'self_reported', 1200, 'kg', 1200, 'sample-evidence-1', 'demo-producer',
      'Illustrative lot listed on MedhaVerse exchange.')
     ON CONFLICT (id) DO NOTHING`
  );
}
