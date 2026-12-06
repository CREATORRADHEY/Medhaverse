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

  const ago = (hours: number) => new Date(Date.now() - hours * 3600_000).toISOString();
  const futureExpiry = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();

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
     ('marwar', 'Marwar Polymer Works (Demo)', 'DEMO-RJ-ORG-003', 'Jodhpur', 'Rajasthan', 'pending', 'Awaiting internal marketplace document check.'),
     ('kota-kraft', 'Kota Kraft & Board Mills (Demo)', 'DEMO-RJ-ORG-004', 'Kota', 'Rajasthan', 'verified', 'Illustrative pilot verification only.'),
     ('udaipur-metals', 'Udaipur Fabrication Pvt Ltd (Demo)', 'DEMO-RJ-ORG-005', 'Udaipur', 'Rajasthan', 'verified', 'Illustrative pilot verification only.')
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
     ('jaipur-buyer', 'buyer', 'VKI Processing Yard', 'Jaipur', 'Rajasthan', 'Vishwakarma Industrial Area'),
     ('kota-site', 'kota-kraft', 'Indraprastha Mill', 'Kota', 'Rajasthan', 'Indraprastha Industrial Area'),
     ('udaipur-site', 'udaipur-metals', 'Madri Fabrication Unit', 'Udaipur', 'Rajasthan', 'Mewar Industrial Area, Madri')
     ON CONFLICT (id) DO NOTHING`
  );

  await db.query(
    `INSERT INTO site_assignments (actor_id, organisation_id, site_id) VALUES
     ('demo-operator', 'producer', 'jaipur')
     ON CONFLICT (actor_id, organisation_id, site_id) DO NOTHING`
  );

  /* Core sample-lot stays unchanged at 1200/1200 published for compatibility with existing concurrency tests */
  await db.query(
    `INSERT INTO lots (
      id, organisation_id, site_id, category_slug, material, origin, description,
      measurement_basis, submitted_quantity, submitted_unit, quantity_kg, available_kg,
      min_quantity_kg, price_per_kg, currency, condition, availability_window,
      status, requires_classification_review, review_reason, reviewed_by, is_illustrative, created_at
    ) VALUES
     ('sample-lot', 'producer', 'jaipur', 'corrugated-cardboard', 'Corrugated cardboard',
      'Box die-cutting and trimming line',
      'Clean corrugated cardboard offcuts from packaging operations. Illustrative demo material; classification and movement permissions require review before real dispatch.',
      'measured', 1200, 'kg', 1200, 1200, 200, 12, 'INR', 'Dry, sorted, strapped bales',
      'Ready for pickup · Mon–Sat, 09:00–17:00',
      'published', false, 'Illustrative pilot listing approved for demo discovery.', 'demo-reviewer', true, $1),
     ('demo-lot-kraft-pub', 'producer', 'jaipur', 'kraft-paper', 'Kraft paper & core tubes',
      'Slitter-rewinder and core cutting',
      'Clean kraft roll ends and cardboard cores stored indoors away from moisture.',
      'measured', 1800, 'kg', 1800, 1000, 200, 18, 'INR', 'Clean sorted offcuts',
      'Mon–Sat, 10:00–18:00',
      'published', false, 'Sample verified listing for Jaipur cluster.', 'demo-reviewer', true, $2),
     ('demo-lot-steel-pub', 'producer', 'bhiwadi', 'steel-offcuts', 'Mild steel sheet offcuts',
      'Press shop punching line',
      'CRC mild steel punching sheets bundled on pallets at RIICO Bhiwadi.',
      'measured', 3.5, 'tonnes', 3500, 1900, 500, 42, 'INR', 'Oil-free dry scrap',
      'Daily truck loading · 08:00–16:00',
      'published', false, 'Weighbridge ticket verified.', 'demo-reviewer', true, $3),
     ('demo-lot-hdpe-pub', 'udaipur-metals', 'udaipur-site', 'hdpe-packaging', 'HDPE drums & rigid scrap',
      'Packaging container utility yard',
      'Triple-rinsed non-hazardous HDPE blue drums ready for granulation.',
      'measured', 900, 'kg', 900, 900, 250, 54, 'INR', 'Sorted dry scrap',
      'Mon–Fri, 09:30–17:00',
      'published', false, 'Clean plastic classification verified.', 'demo-reviewer', true, $4),
     ('demo-lot-pallet-pub', 'udaipur-metals', 'udaipur-site', 'wood-pallets', 'Surplus wooden pallets & crates',
      'Inbound machinery crating',
      'Reusable euro-size pine wooden pallets stacked dry under shed.',
      'estimated', 1500, 'kg', 1500, 1500, 300, 9, 'INR', 'Mixed dry stock',
      'Mon–Sat, 09:00–17:00',
      'published', false, 'Approved for pilot discovery.', 'demo-reviewer', true, $5),
     ('demo-lot-ldpe-sub', 'producer', 'jaipur', 'ldpe-film', 'LDPE stretch & shrink film',
      'Pallet wrapping bay',
      'Clear LDPE pallet wrap compressed in dry bales awaiting classification review.',
      'measured', 650, 'kg', 650, 650, 150, 28, 'INR', 'Dry, strapped bales',
      'Mon–Sat, 09:00–17:00',
      'submitted', true, NULL, NULL, true, $6),
     ('demo-lot-pet-chg', 'producer', 'bhiwadi', 'pet-flakes', 'PET sheet & trim scrap',
      'Thermoforming trim bay',
      'Clear PET thermoforming web trim; needs batch photo before listing.',
      'estimated', 800, 'kg', 800, 800, 200, 36, 'INR', 'Clean sorted offcuts',
      'Mon–Sat, 10:00–17:00',
      'needs_changes', true, 'Please add moisture note and attach bale photo.', 'demo-reviewer', true, $7),
     ('demo-lot-draft', 'producer', 'jaipur', 'corrugated-cardboard', 'Printed carton side trim',
      'Printing & folding section',
      'Fresh dry printed board side trims weighed on floor scale.',
      'measured', 450, 'kg', 450, 450, 100, 11, 'INR', 'Clean sorted offcuts',
      'Mon–Sat, 09:00–17:00',
      'draft', false, NULL, NULL, true, $8),
     ('demo-lot-closed-bales', 'producer', 'jaipur', 'corrugated-cardboard', 'Baled brown carton offcuts',
      'Main packing line',
      'Complete 800 kg bale batch sold and delivered with gate challan.',
      'measured', 800, 'kg', 800, 0, 200, 13, 'INR', 'Dry, strapped bales',
      'Completed dispatch',
      'reserved', false, 'Fulfilled batch.', 'demo-reviewer', true, $9),
     ('demo-lot-pallet-res', 'producer', 'jaipur', 'wood-pallets', 'Heavy pinewood packing crates',
      'Dispatch yard',
      'Sorted wooden crates reserved for Jaipur recycler pickup.',
      'estimated', 600, 'kg', 600, 0, 200, 9, 'INR', 'Mixed dry stock',
      'Mon–Sat',
      'reserved', false, 'Reserved in pilot order.', 'demo-reviewer', true, $10)
    ON CONFLICT (id) DO NOTHING`,
    [ago(120), ago(96), ago(80), ago(72), ago(60), ago(24), ago(18), ago(6), ago(140), ago(100)]
  );

  await db.query(
    `INSERT INTO evidence_files (
      id, organisation_id, entity_type, entity_id, title, doc_type,
      file_name, mime_type, size_bytes, storage_key, status, expires_at, uploaded_by, reviewed_by, review_note
    ) VALUES
     ('sample-evidence-1', 'producer', 'lot', 'sample-lot',
      'Illustrative Bale Photo & Scale Ticket', 'weighment_photo',
      'demo-bale-scale-ticket.pdf', 'application/pdf', 42810,
      'demo/producer/sample-lot/demo-bale-scale-ticket.pdf', 'verified', $1,
      'demo-producer', 'demo-reviewer', 'Illustrative demo evidence record.'),
     ('demo-ev-kraft', 'producer', 'lot', 'demo-lot-kraft-pub',
      'Sitapura Kraft Scale Slip', 'weighbridge_slip',
      'sitapura-kraft-slip.pdf', 'application/pdf', 38400,
      'demo/producer/demo-lot-kraft-pub/sitapura-kraft-slip.pdf', 'verified', $1,
      'demo-operator', 'demo-reviewer', 'Verified weighbridge slip.'),
     ('demo-ev-steel', 'producer', 'lot', 'demo-lot-steel-pub',
      'Bhiwadi Steel Sheet Weighment', 'weighbridge_slip',
      'bhiwadi-steel-weighment.pdf', 'application/pdf', 51200,
      'demo/producer/demo-lot-steel-pub/bhiwadi-steel-weighment.pdf', 'verified', $1,
      'demo-producer', 'demo-reviewer', 'Verified weighment slip.'),
     ('demo-ev-closed', 'producer', 'order', 'demo-order-completed',
      'Completed Dispatch & Gate Slip', 'challan',
      'challan-jp-104.pdf', 'application/pdf', 44100,
      'demo/producer/demo-order-completed/challan-jp-104.pdf', 'verified', $1,
      'demo-operator', 'demo-reviewer', 'Signed gate challan and recycler confirmation.')
    ON CONFLICT (id) DO NOTHING`,
    [futureExpiry]
  );

  await db.query(
    `INSERT INTO lot_events (id, lot_id, actor_id, event_type, details) VALUES
     ('sample-lot-ev-1', 'sample-lot', 'demo-producer', 'draft_created', 'Illustrative seed lot created (1200 kg measured).'),
     ('sample-lot-ev-2', 'sample-lot', 'demo-reviewer', 'published', 'Illustrative pilot listing published for demonstration.'),
     ('demo-lot-ev-3', 'demo-lot-ldpe-sub', 'demo-operator', 'submitted', 'Submitted 650 kg LDPE film for classification review.')
     ON CONFLICT (id) DO NOTHING`
  );

  /* Inquiries: NO pending inquiry from 'buyer' on 'sample-lot' so test suites remain conflict-free */
  await db.query(
    `INSERT INTO inquiries (
      id, lot_id, buyer_id, submitted_quantity, submitted_unit, quantity_kg, message, status, decision_reason, created_at
    ) VALUES
     ('demo-inq-pending-seller', 'demo-lot-kraft-pub', 'kota-kraft', 400, 'kg', 400,
      'Can send 14ft truck tomorrow at 11 AM from Kota route.', 'pending', NULL, $1),
     ('demo-inq-pending-buyer', 'demo-lot-hdpe-pub', 'buyer', 300, 'kg', 300,
      'Looking to pick up 300 kg clean rinsed HDPE drums this week.', 'pending', NULL, $2),
     ('demo-inq-declined', 'demo-lot-kraft-pub', 'kota-kraft', 150, 'kg', 150,
      'Requesting small 150 kg pickup.', 'declined', 'Below 200 kg minimum lot quantity.', $3),
     ('demo-inq-done', 'demo-lot-closed-bales', 'buyer', 800, 'kg', 800,
      'Full 800 kg bale batch pickup confirmed.', 'accepted', NULL, $4),
     ('demo-inq-deliv', 'demo-lot-kraft-pub', 'buyer', 500, 'kg', 500,
      'Booking 500 kg kraft cores for VKI Jaipur.', 'accepted', NULL, $5),
     ('demo-inq-transit', 'demo-lot-steel-pub', 'buyer', 1000, 'kg', 1000,
      'Booking 1 tonne mild steel offcuts from Bhiwadi.', 'accepted', NULL, $6),
     ('demo-inq-ready', 'demo-lot-kraft-pub', 'buyer', 300, 'kg', 300,
      'Morning gate pickup from Sitapura.', 'accepted', NULL, $7),
     ('demo-inq-checks', 'demo-lot-steel-pub', 'kota-kraft', 600, 'kg', 600,
      'Kota booking for 600 kg steel sheet offcuts.', 'accepted', NULL, $8),
     ('demo-inq-disputed', 'demo-lot-pallet-res', 'buyer', 600, 'kg', 600,
      'Wooden crates pickup for Jaipur.', 'accepted', NULL, $9)
    ON CONFLICT (id) DO NOTHING`,
    [ago(3), ago(4), ago(50), ago(130), ago(40), ago(30), ago(20), ago(10), ago(70)]
  );

  /* 6 orders spanning every operational stage + completed bill/invoice */
  await db.query(
    `INSERT INTO orders (
      id, inquiry_id, lot_id, seller_id, buyer_id, site_id,
      quantity_kg, picked_up_kg, delivered_kg, accepted_kg,
      unit_price_inr, status, checks_status, checks_note, created_at
    ) VALUES
     ('demo-order-completed', 'demo-inq-done', 'demo-lot-closed-bales', 'producer', 'buyer', 'jaipur',
      800, 800, 800, 800, 13, 'closed', 'approved_demo', 'Gate slip & buyer acceptance completed.', $1),
     ('demo-order-delivered', 'demo-inq-deliv', 'demo-lot-kraft-pub', 'producer', 'buyer', 'jaipur',
      500, 500, 500, 0, 18, 'delivered', 'approved_demo', 'Gate check approved; delivered to VKI Yard.', $2),
     ('demo-order-transit', 'demo-inq-transit', 'demo-lot-steel-pub', 'producer', 'buyer', 'bhiwadi',
      1000, 980, 0, 0, 42, 'in_transit', 'approved_demo', 'Gate check approved; truck in transit.', $3),
     ('demo-order-ready', 'demo-inq-ready', 'demo-lot-kraft-pub', 'producer', 'buyer', 'jaipur',
      300, 0, 0, 0, 18, 'ready_for_pickup', 'approved_demo', 'Approved for gate pickup at Sitapura.', $4),
     ('demo-order-checks', 'demo-inq-checks', 'demo-lot-steel-pub', 'producer', 'kota-kraft', 'bhiwadi',
      600, 0, 0, 0, 42, 'pending_checks', 'pending', 'Awaiting reviewer gate check.', $5),
     ('demo-order-disputed', 'demo-inq-disputed', 'demo-lot-pallet-res', 'producer', 'buyer', 'jaipur',
      600, 600, 600, 0, 9, 'disputed', 'approved_demo', 'Weight mismatch flagged at arrival.', $6)
    ON CONFLICT (id) DO NOTHING`,
    [ago(125), ago(36), ago(26), ago(16), ago(8), ago(65)]
  );

  await db.query(
    `INSERT INTO handoffs (
      id, order_id, recorded_by, stage, submitted_quantity, submitted_unit,
      recorded_weight_kg, vehicle_ref, challan_ref, notes, created_at
    ) VALUES
     ('demo-hf-done-p', 'demo-order-completed', 'demo-operator', 'pickup', 800, 'kg', 800, 'RJ14-TR-2041', 'CH-JP-104', 'Weighed and dispatched from Sitapura gate.', $1),
     ('demo-hf-done-d', 'demo-order-completed', 'demo-producer', 'delivery', 800, 'kg', 800, 'RJ14-TR-2041', 'CH-JP-104', 'Delivered cleanly at VKI Processing Yard.', $2),
     ('demo-hf-deliv-p', 'demo-order-delivered', 'demo-operator', 'pickup', 500, 'kg', 500, 'RJ14-GB-8821', 'CH-JP-112', 'Dispatched from Sitapura Unit.', $3),
     ('demo-hf-deliv-d', 'demo-order-delivered', 'demo-producer', 'delivery', 500, 'kg', 500, 'RJ14-GB-8821', 'CH-JP-112', 'Unloaded at buyer yard; awaiting confirmation.', $4),
     ('demo-hf-tr-p', 'demo-order-transit', 'demo-producer', 'pickup', 980, 'kg', 980, 'RJ02-TA-5590', 'CH-BH-044', 'Partial weighbridge load from RIICO Bhiwadi.', $5),
     ('demo-hf-disp-p', 'demo-order-disputed', 'demo-operator', 'pickup', 600, 'kg', 600, 'RJ14-CK-3310', 'CH-JP-098', 'Loaded at Sitapura.', $6)
    ON CONFLICT (id) DO NOTHING`,
    [ago(122), ago(120), ago(34), ago(32), ago(24), ago(62)]
  );

  await db.query(
    `INSERT INTO disputes (
      id, order_id, raised_by, reason_code, claimed_weight_kg, description, status, created_at
    ) VALUES
     ('demo-dispute-1', 'demo-order-disputed', 'demo-buyer', 'weight_mismatch', 540,
      'Buyer weighbridge recorded 540 kg vs 600 kg on gate slip due to moisture.', 'open', $1)
    ON CONFLICT (id) DO NOTHING`,
    [ago(60)]
  );

  await db.query(
    `INSERT INTO order_events (id, order_id, actor_id, event_type, quantity_kg, note, created_at) VALUES
     ('demo-oe-1', 'demo-order-completed', 'demo-producer', 'order_created', 800, 'Reserved 800 kg.', $1),
     ('demo-oe-2', 'demo-order-completed', 'demo-reviewer', 'checks_approved', 800, 'Gate check approved.', $2),
     ('demo-oe-3', 'demo-order-completed', 'demo-operator', 'picked_up', 800, 'Dispatched on RJ14-TR-2041 (Challan CH-JP-104).', $3),
     ('demo-oe-4', 'demo-order-completed', 'demo-buyer', 'accepted', 800, 'Accepted 800 kg; bill ready.', $4),
     ('demo-oe-5', 'demo-order-delivered', 'demo-producer', 'delivered', 500, 'Delivered to buyer yard; awaiting buyer receipt check.', $5),
     ('demo-oe-6', 'demo-order-transit', 'demo-producer', 'picked_up', 980, 'Truck RJ02-TA-5590 en route to Jaipur.', $6)
    ON CONFLICT (id) DO NOTHING`,
    [ago(125), ago(124), ago(122), ago(119), ago(32), ago(24)]
  );

  await db.query(
    `INSERT INTO ledger_events (
      id, organisation_id, site_id, stream_key, category_slug, lot_id, order_id,
      event_type, measurement_basis, submitted_quantity, submitted_unit, quantity_kg,
      evidence_id, actor_id, note, created_at
    ) VALUES
     ('sample-led-1', 'producer', 'jaipur', 'corrugated-cardboard', 'corrugated-cardboard', 'sample-lot', NULL,
      'generated_measured', 'measured', 1200, 'kg', 1200, 'sample-evidence-1', 'demo-producer',
      'Illustrative weighbridge-measured corrugated offcuts at Sitapura Unit.', $1),
     ('sample-led-2', 'producer', 'jaipur', 'corrugated-cardboard', 'corrugated-cardboard', 'sample-lot', NULL,
      'listed', 'self_reported', 1200, 'kg', 1200, 'sample-evidence-1', 'demo-producer',
      'Illustrative lot listed on MedhaVerse exchange.', $2),
     ('demo-led-kraft-1', 'producer', 'jaipur', 'kraft-paper', 'kraft-paper', 'demo-lot-kraft-pub', NULL,
      'generated_measured', 'measured', 1800, 'kg', 1800, 'demo-ev-kraft', 'demo-operator',
      'Sitapura Unit kraft roll ends weighed on floor scale.', $3),
     ('demo-led-done-alloc', 'producer', 'jaipur', 'corrugated-cardboard', 'corrugated-cardboard', 'demo-lot-closed-bales', 'demo-order-completed',
      'allocated', 'self_reported', 800, 'kg', 800, 'demo-ev-closed', 'demo-producer',
      'Allocated 800 kg to completed Jaipur order.', $4),
     ('demo-led-done-acc', 'producer', 'jaipur', 'corrugated-cardboard', 'corrugated-cardboard', 'demo-lot-closed-bales', 'demo-order-completed',
      'accepted', 'evidenced', 800, 'kg', 800, 'demo-ev-closed', 'demo-buyer',
      'Buyer accepted 800 kg (Challan CH-JP-104).', $5),
     ('demo-led-done-proc', 'producer', 'jaipur', 'corrugated-cardboard', 'corrugated-cardboard', 'demo-lot-closed-bales', 'demo-order-completed',
      'processed_confirmed', 'evidenced', 800, 'kg', 800, 'demo-ev-closed', 'demo-compliance',
      'Recycler pulping confirmation linked to verified evidence.', $6),
     ('demo-led-steel-gen', 'producer', 'bhiwadi', 'steel-offcuts', 'steel-offcuts', 'demo-lot-steel-pub', NULL,
      'generated_measured', 'measured', 3.5, 'tonnes', 3500, 'demo-ev-steel', 'demo-producer',
      'RIICO Bhiwadi sheet punching scrap weighed on weighbridge.', $7),
     ('demo-led-steel-alloc', 'producer', 'bhiwadi', 'steel-offcuts', 'steel-offcuts', 'demo-lot-steel-pub', 'demo-order-transit',
      'allocated', 'self_reported', 1000, 'kg', 1000, 'demo-ev-steel', 'demo-producer',
      'Allocated 1,000 kg steel offcuts for Jaipur delivery.', $8),
     ('demo-led-steel-pick', 'producer', 'bhiwadi', 'steel-offcuts', 'steel-offcuts', 'demo-lot-steel-pub', 'demo-order-transit',
      'picked_up', 'evidenced', 980, 'kg', 980, 'demo-ev-steel', 'demo-producer',
      'Dispatched 980 kg on RJ02-TA-5590 (Challan CH-BH-044).', $9)
    ON CONFLICT (id) DO NOTHING`,
    [ago(120), ago(118), ago(96), ago(125), ago(119), ago(110), ago(80), ago(30), ago(24)]
  );

  /* EPR assessments covering all 4 states for Compliance + Reviewer */
  await db.query(
    `INSERT INTO epr_assessments (
      id, organisation_id, waste_stream, category_slug, legal_role, financial_year,
      registration_reference, supporting_notes, status, rule_source, reviewer_id, review_notes, created_at
    ) VALUES
     ('demo-epr-review', 'producer', 'LDPE flexible packaging wrap', 'ldpe-film', 'Brand Owner', '2026-27',
      'CPCB-EPR-RJ-2026-11', 'Annual packaging stretch film usage review.', 'needs_expert_review', NULL, NULL, NULL, $1),
     ('demo-epr-possibly', 'producer', 'Corrugated transport cartons', 'corrugated-cardboard', 'Packaging Converter', '2026-27',
      'RJ-PCB-2026-04', 'Paper packaging exemption vs threshold review.', 'possibly_applicable', NULL, NULL, NULL, $2),
     ('demo-epr-confirmed', 'producer', 'Rigid HDPE containers', 'hdpe-packaging', 'Importer', '2025-26',
      'CPCB-IMP-2025-88', 'Verified import threshold compliance filing.', 'confirmed_applicable',
      'Plastic Waste Management Rules 2016 (Schedule II)', 'demo-reviewer', 'Verified legal role and reporting year.', $3),
     ('demo-epr-not-app', 'producer', 'Mild steel industrial offcuts', 'steel-offcuts', 'Industrial Generator', '2026-27',
      NULL, 'Pre-consumer ferrous scrap sold directly to foundry.', 'not_applicable',
      'Pre-consumer industrial scrap outside plastic EPR scope.', 'demo-reviewer', 'No statutory plastic EPR target applies.', $4)
    ON CONFLICT (id) DO NOTHING`,
    [ago(20), ago(14), ago(150), ago(90)]
  );
}
