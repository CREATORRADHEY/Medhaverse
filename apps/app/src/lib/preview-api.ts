import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ApiCallOptions, Role } from './api';

type OrgRecord = { id: string; name: string; status: string; city: string; state: string; registrationRef?: string; reviewReason?: string };
type SiteRecord = { id: string; organisationId: string; name: string; city: string; state: string; industrialArea?: string };
type LotRecord = {
  id: string;
  organisationId: string;
  siteId: string;
  categorySlug: string;
  material: string;
  origin: string;
  description: string;
  measurementBasis: 'measured' | 'estimated';
  submittedQuantity: number;
  submittedUnit: 'kg' | 'tonnes';
  quantityKg: number;
  availableKg: number;
  minQuantityKg: number;
  pricePerKg: number | null;
  condition: string;
  availabilityWindow: string;
  status: string;
  requiresClassificationReview: boolean;
  reviewReason?: string | null;
  isIllustrative: boolean;
  version: number;
  createdAt: string;
};
type EvidenceRecord = { id: string; organisationId: string; entityType: string; entityId: string; title: string; docType: string; fileName: string; mimeType: string; sizeBytes: number; status: string; expiresAt: string | null; createdAt: string };
type InquiryRecord = { id: string; lot_id: string; buyer_id: string; quantity_kg: number; submitted_quantity: number; submitted_unit: string; message: string; status: string; decision_reason?: string; created_at: string };
type HandoffRecord = { id: string; order_id: string; stage: 'pickup' | 'delivery'; recordedWeightKg: number; submittedQuantity: number; submittedUnit: string; vehicleRef: string | null; challanRef: string | null; notes: string; createdAt: string };
type OrderRecord = { id: string; lot_id: string; seller_id: string; buyer_id: string; site_id: string; quantity_kg: number; picked_up_kg: number; delivered_kg: number; accepted_kg: number; status: string; checks_status: string; checks_note?: string; created_at: string };
type LedgerRecord = { id: string; organisationId: string; siteId: string; streamKey: string; categorySlug: string; lotId?: string; orderId?: string; eventType: string; measurementBasis: string; submittedQuantity: number; submittedUnit: string; quantityKg: number; evidenceId?: string; actorId: string; note: string; createdAt: string };
type EprRecord = { id: string; organisationId: string; waste_stream: string; categorySlug?: string; legal_role: string; financial_year: string; registrationReference?: string; supportingNotes?: string; status: string; ruleSource?: string; reviewerId?: string; reviewedAt?: string; reviewNotes?: string; createdAt: string };

type Store = {
  orgs: OrgRecord[];
  sites: SiteRecord[];
  lots: LotRecord[];
  evidence: EvidenceRecord[];
  inquiries: InquiryRecord[];
  handoffs: HandoffRecord[];
  orders: OrderRecord[];
  ledger: LedgerRecord[];
  epr: EprRecord[];
};

const CATEGORIES = [
  { slug: 'corrugated-cardboard', label: 'Corrugated cardboard & OCC', streamGroup: 'paper_packaging', requiresExpertReview: false, permittedInPilot: true, defaultEvidenceNote: 'Bale photos, dry weight basis, and site declaration.' },
  { slug: 'kraft-paper', label: 'Kraft paper & core tubes', streamGroup: 'paper_packaging', requiresExpertReview: false, permittedInPilot: true, defaultEvidenceNote: 'Dry oil-free storage photo and weight slip.' },
  { slug: 'hdpe-packaging', label: 'HDPE drums & rigid scrap', streamGroup: 'plastics', requiresExpertReview: true, permittedInPilot: true, defaultEvidenceNote: 'Non-hazardous contents note and category review.' },
  { slug: 'ldpe-film', label: 'LDPE stretch & shrink film', streamGroup: 'plastics', requiresExpertReview: true, permittedInPilot: true, defaultEvidenceNote: 'Baling photo and plastic stream review.' },
  { slug: 'pet-flakes', label: 'PET sheet & trim scrap', streamGroup: 'plastics', requiresExpertReview: true, permittedInPilot: true, defaultEvidenceNote: 'Polymer grade note and category review.' },
  { slug: 'steel-offcuts', label: 'Mild steel sheet offcuts', streamGroup: 'metals', requiresExpertReview: false, permittedInPilot: true, defaultEvidenceNote: 'Weighbridge ticket and oil/surface condition.' },
  { slug: 'wood-pallets', label: 'Surplus wooden pallets & crates', streamGroup: 'wood', requiresExpertReview: false, permittedInPilot: true, defaultEvidenceNote: 'Weight estimate and pallet condition.' },
  { slug: 'unknown', label: 'Other / unclassified stream (human review)', streamGroup: 'unclassified', requiresExpertReview: true, permittedInPilot: true, defaultEvidenceNote: 'Routes to human review before publication.' },
];

const KEY = 'medhaverse-expo-preview-v3';

const seed: Store = {
  orgs: [
    { id: 'producer', name: 'Aravali Packaging Works (Demo)', status: 'verified', city: 'Jaipur', state: 'Rajasthan', registrationRef: 'DEMO-RJ-ORG-001', reviewReason: 'Illustrative pilot verification only.' },
    { id: 'buyer', name: 'Pink City Paper Recyclers (Demo)', status: 'verified', city: 'Jaipur', state: 'Rajasthan', registrationRef: 'DEMO-RJ-ORG-002', reviewReason: 'Illustrative pilot verification only.' },
    { id: 'marwar', name: 'Marwar Polymer Works (Demo)', status: 'pending', city: 'Jodhpur', state: 'Rajasthan', registrationRef: 'DEMO-RJ-ORG-003', reviewReason: 'Awaiting internal check.' },
    { id: 'kota-kraft', name: 'Kota Kraft & Board Mills (Demo)', status: 'verified', city: 'Kota', state: 'Rajasthan', registrationRef: 'DEMO-RJ-ORG-004' },
    { id: 'udaipur-metals', name: 'Udaipur Fabrication Pvt Ltd (Demo)', status: 'verified', city: 'Udaipur', state: 'Rajasthan', registrationRef: 'DEMO-RJ-ORG-005' },
  ],
  sites: [
    { id: 'jaipur', organisationId: 'producer', name: 'Sitapura Unit', city: 'Jaipur', state: 'Rajasthan', industrialArea: 'Sitapura Industrial Area Phase II' },
    { id: 'bhiwadi', organisationId: 'producer', name: 'RIICO Bhiwadi Unit', city: 'Bhiwadi', state: 'Rajasthan', industrialArea: 'RIICO Industrial Area Phase III' },
    { id: 'jodhpur', organisationId: 'marwar', name: 'Boranada Unit', city: 'Jodhpur', state: 'Rajasthan', industrialArea: 'Boranada Industrial Park' },
    { id: 'jaipur-buyer', organisationId: 'buyer', name: 'VKI Processing Yard', city: 'Jaipur', state: 'Rajasthan', industrialArea: 'Vishwakarma Industrial Area' },
    { id: 'udaipur-site', organisationId: 'udaipur-metals', name: 'Madri Fabrication Unit', city: 'Udaipur', state: 'Rajasthan', industrialArea: 'Mewar Industrial Area' },
  ],
  lots: [
    {
      id: 'sample-lot',
      organisationId: 'producer',
      siteId: 'jaipur',
      categorySlug: 'corrugated-cardboard',
      material: 'Corrugated cardboard',
      origin: 'Box die-cutting line',
      description: 'Clean corrugated offcuts from packaging operations.',
      measurementBasis: 'measured',
      submittedQuantity: 1200,
      submittedUnit: 'kg',
      quantityKg: 1200,
      availableKg: 1200,
      minQuantityKg: 200,
      pricePerKg: 12,
      condition: 'Dry, sorted, strapped bales',
      availabilityWindow: 'Mon–Sat, 09:00–17:00',
      status: 'published',
      requiresClassificationReview: false,
      reviewReason: 'Illustrative pilot listing approved.',
      isIllustrative: true,
      version: 0,
      createdAt: '2026-12-01T09:00:00.000Z',
    },
    {
      id: 'demo-lot-kraft-pub',
      organisationId: 'producer',
      siteId: 'jaipur',
      categorySlug: 'kraft-paper',
      material: 'Kraft paper & core tubes',
      origin: 'Slitter-rewinder bay',
      description: 'Clean kraft roll ends stored indoors.',
      measurementBasis: 'measured',
      submittedQuantity: 1800,
      submittedUnit: 'kg',
      quantityKg: 1800,
      availableKg: 1000,
      minQuantityKg: 200,
      pricePerKg: 18,
      condition: 'Clean sorted offcuts',
      availabilityWindow: 'Mon–Sat, 10:00–18:00',
      status: 'published',
      requiresClassificationReview: false,
      reviewReason: 'Approved for pilot discovery.',
      isIllustrative: true,
      version: 0,
      createdAt: '2026-12-02T09:00:00.000Z',
    },
    {
      id: 'demo-lot-steel-pub',
      organisationId: 'producer',
      siteId: 'bhiwadi',
      categorySlug: 'steel-offcuts',
      material: 'Mild steel sheet offcuts',
      origin: 'Press shop line',
      description: 'CRC mild steel punching bundles at RIICO Bhiwadi.',
      measurementBasis: 'measured',
      submittedQuantity: 3.5,
      submittedUnit: 'tonnes',
      quantityKg: 3500,
      availableKg: 1900,
      minQuantityKg: 500,
      pricePerKg: 42,
      condition: 'Oil-free dry scrap',
      availabilityWindow: 'Daily 08:00–16:00',
      status: 'published',
      requiresClassificationReview: false,
      reviewReason: 'Weighbridge verified.',
      isIllustrative: true,
      version: 0,
      createdAt: '2026-12-03T09:00:00.000Z',
    },
    {
      id: 'demo-lot-hdpe-pub',
      organisationId: 'udaipur-metals',
      siteId: 'udaipur-site',
      categorySlug: 'hdpe-packaging',
      material: 'HDPE drums & rigid scrap',
      origin: 'Container yard',
      description: 'Triple-rinsed non-hazardous HDPE blue drums.',
      measurementBasis: 'measured',
      submittedQuantity: 900,
      submittedUnit: 'kg',
      quantityKg: 900,
      availableKg: 900,
      minQuantityKg: 250,
      pricePerKg: 54,
      condition: 'Sorted dry scrap',
      availabilityWindow: 'Mon–Fri, 09:30–17:00',
      status: 'published',
      requiresClassificationReview: false,
      reviewReason: 'Approved.',
      isIllustrative: true,
      version: 0,
      createdAt: '2026-12-04T09:00:00.000Z',
    },
    {
      id: 'demo-lot-ldpe-sub',
      organisationId: 'producer',
      siteId: 'jaipur',
      categorySlug: 'ldpe-film',
      material: 'LDPE stretch & shrink film',
      origin: 'Wrapping bay',
      description: 'Clear LDPE pallet wrap compressed in dry bales.',
      measurementBasis: 'measured',
      submittedQuantity: 650,
      submittedUnit: 'kg',
      quantityKg: 650,
      availableKg: 650,
      minQuantityKg: 150,
      pricePerKg: 28,
      condition: 'Dry, strapped bales',
      availabilityWindow: 'Mon–Sat',
      status: 'submitted',
      requiresClassificationReview: true,
      isIllustrative: true,
      version: 0,
      createdAt: '2026-12-05T09:00:00.000Z',
    },
    {
      id: 'demo-lot-pet-chg',
      organisationId: 'producer',
      siteId: 'bhiwadi',
      categorySlug: 'pet-flakes',
      material: 'PET sheet & trim scrap',
      origin: 'Thermoforming line',
      description: 'Clear PET trim needing moisture note.',
      measurementBasis: 'estimated',
      submittedQuantity: 800,
      submittedUnit: 'kg',
      quantityKg: 800,
      availableKg: 800,
      minQuantityKg: 200,
      pricePerKg: 36,
      condition: 'Clean sorted offcuts',
      availabilityWindow: 'Mon–Sat',
      status: 'needs_changes',
      requiresClassificationReview: true,
      reviewReason: 'Please add moisture note and bale photo.',
      isIllustrative: true,
      version: 0,
      createdAt: '2026-12-05T11:00:00.000Z',
    },
    {
      id: 'demo-lot-draft',
      organisationId: 'producer',
      siteId: 'jaipur',
      categorySlug: 'corrugated-cardboard',
      material: 'Printed carton side trim',
      origin: 'Folding line',
      description: 'Fresh dry printed board side trims weighed on scale.',
      measurementBasis: 'measured',
      submittedQuantity: 450,
      submittedUnit: 'kg',
      quantityKg: 450,
      availableKg: 450,
      minQuantityKg: 100,
      pricePerKg: 11,
      condition: 'Clean sorted offcuts',
      availabilityWindow: 'Mon–Sat',
      status: 'draft',
      requiresClassificationReview: false,
      isIllustrative: true,
      version: 0,
      createdAt: '2026-12-06T08:00:00.000Z',
    },
    {
      id: 'demo-lot-closed-bales',
      organisationId: 'producer',
      siteId: 'jaipur',
      categorySlug: 'corrugated-cardboard',
      material: 'Baled brown carton offcuts',
      origin: 'Main packing line',
      description: 'Complete 800 kg bale batch sold and delivered.',
      measurementBasis: 'measured',
      submittedQuantity: 800,
      submittedUnit: 'kg',
      quantityKg: 800,
      availableKg: 0,
      minQuantityKg: 200,
      pricePerKg: 13,
      condition: 'Dry, strapped bales',
      availabilityWindow: 'Completed dispatch',
      status: 'reserved',
      requiresClassificationReview: false,
      isIllustrative: true,
      version: 0,
      createdAt: '2026-12-01T06:00:00.000Z',
    },
  ],
  evidence: [
    {
      id: 'sample-evidence-1',
      organisationId: 'producer',
      entityType: 'lot',
      entityId: 'sample-lot',
      title: 'Illustrative Bale Photo & Scale Ticket',
      docType: 'weighment_photo',
      fileName: 'demo-bale-scale-ticket.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 42810,
      status: 'verified',
      expiresAt: null,
      createdAt: '2026-12-01T09:00:00.000Z',
    },
  ],
  inquiries: [
    {
      id: 'demo-inq-pending-seller',
      lot_id: 'demo-lot-kraft-pub',
      buyer_id: 'kota-kraft',
      quantity_kg: 400,
      submitted_quantity: 400,
      submitted_unit: 'kg',
      message: 'Can send 14ft truck tomorrow at 11 AM.',
      status: 'pending',
      created_at: '2026-12-06T07:00:00.000Z',
    },
    {
      id: 'demo-inq-pending-buyer',
      lot_id: 'demo-lot-hdpe-pub',
      buyer_id: 'buyer',
      quantity_kg: 300,
      submitted_quantity: 300,
      submitted_unit: 'kg',
      message: 'Booking 300 kg clean HDPE drums.',
      status: 'pending',
      created_at: '2026-12-06T06:00:00.000Z',
    },
    {
      id: 'demo-inq-declined',
      lot_id: 'demo-lot-kraft-pub',
      buyer_id: 'kota-kraft',
      quantity_kg: 150,
      submitted_quantity: 150,
      submitted_unit: 'kg',
      message: 'Requesting small 150 kg pickup.',
      status: 'declined',
      decision_reason: 'Below 200 kg minimum lot quantity.',
      created_at: '2026-12-03T10:00:00.000Z',
    },
  ],
  handoffs: [
    {
      id: 'demo-hf-done-p',
      order_id: 'demo-order-completed',
      stage: 'pickup',
      recordedWeightKg: 800,
      submittedQuantity: 800,
      submittedUnit: 'kg',
      vehicleRef: 'RJ14-TR-2041',
      challanRef: 'CH-JP-104',
      notes: 'Dispatched from Sitapura gate.',
      createdAt: '2026-12-02T10:00:00.000Z',
    },
  ],
  orders: [
    {
      id: 'demo-order-completed',
      lot_id: 'demo-lot-closed-bales',
      seller_id: 'producer',
      buyer_id: 'buyer',
      site_id: 'jaipur',
      quantity_kg: 800,
      picked_up_kg: 800,
      delivered_kg: 800,
      accepted_kg: 800,
      status: 'closed',
      checks_status: 'approved_demo',
      checks_note: 'Completed dispatch & accepted.',
      created_at: '2026-12-02T09:00:00.000Z',
    },
    {
      id: 'demo-order-delivered',
      lot_id: 'demo-lot-kraft-pub',
      seller_id: 'producer',
      buyer_id: 'buyer',
      site_id: 'jaipur',
      quantity_kg: 500,
      picked_up_kg: 500,
      delivered_kg: 500,
      accepted_kg: 0,
      status: 'delivered',
      checks_status: 'approved_demo',
      created_at: '2026-12-04T09:00:00.000Z',
    },
    {
      id: 'demo-order-transit',
      lot_id: 'demo-lot-steel-pub',
      seller_id: 'producer',
      buyer_id: 'buyer',
      site_id: 'bhiwadi',
      quantity_kg: 1000,
      picked_up_kg: 980,
      delivered_kg: 0,
      accepted_kg: 0,
      status: 'in_transit',
      checks_status: 'approved_demo',
      created_at: '2026-12-05T09:00:00.000Z',
    },
    {
      id: 'demo-order-ready',
      lot_id: 'demo-lot-kraft-pub',
      seller_id: 'producer',
      buyer_id: 'buyer',
      site_id: 'jaipur',
      quantity_kg: 300,
      picked_up_kg: 0,
      delivered_kg: 0,
      accepted_kg: 0,
      status: 'ready_for_pickup',
      checks_status: 'approved_demo',
      created_at: '2026-12-05T14:00:00.000Z',
    },
    {
      id: 'demo-order-checks',
      lot_id: 'demo-lot-steel-pub',
      seller_id: 'producer',
      buyer_id: 'kota-kraft',
      site_id: 'bhiwadi',
      quantity_kg: 600,
      picked_up_kg: 0,
      delivered_kg: 0,
      accepted_kg: 0,
      status: 'pending_checks',
      checks_status: 'pending',
      created_at: '2026-12-06T05:00:00.000Z',
    },
  ],
  ledger: [
    {
      id: 'sample-led-1',
      organisationId: 'producer',
      siteId: 'jaipur',
      streamKey: 'corrugated-cardboard',
      categorySlug: 'corrugated-cardboard',
      lotId: 'sample-lot',
      eventType: 'generated_measured',
      measurementBasis: 'measured',
      submittedQuantity: 1200,
      submittedUnit: 'kg',
      quantityKg: 1200,
      evidenceId: 'sample-evidence-1',
      actorId: 'demo-producer',
      note: 'Illustrative weighbridge-measured corrugated offcuts.',
      createdAt: '2026-12-01T09:00:00.000Z',
    },
    {
      id: 'demo-led-acc-1',
      organisationId: 'producer',
      siteId: 'jaipur',
      streamKey: 'corrugated-cardboard',
      categorySlug: 'corrugated-cardboard',
      lotId: 'demo-lot-closed-bales',
      orderId: 'demo-order-completed',
      eventType: 'accepted',
      measurementBasis: 'evidenced',
      submittedQuantity: 800,
      submittedUnit: 'kg',
      quantityKg: 800,
      actorId: 'demo-buyer',
      note: 'Buyer accepted 800 kg (Challan CH-JP-104).',
      createdAt: '2026-12-02T12:00:00.000Z',
    },
  ],
  epr: [
    {
      id: 'demo-epr-review',
      organisationId: 'producer',
      waste_stream: 'LDPE flexible packaging wrap',
      categorySlug: 'ldpe-film',
      legal_role: 'Brand Owner',
      financial_year: '2026-27',
      registrationReference: 'CPCB-EPR-RJ-2026-11',
      status: 'needs_expert_review',
      createdAt: '2026-12-05T10:00:00.000Z',
    },
    {
      id: 'demo-epr-confirmed',
      organisationId: 'producer',
      waste_stream: 'Rigid HDPE containers',
      categorySlug: 'hdpe-packaging',
      legal_role: 'Importer',
      financial_year: '2025-26',
      registrationReference: 'CPCB-IMP-2025-88',
      status: 'confirmed_applicable',
      ruleSource: 'Plastic Waste Management Rules 2016 (Schedule II)',
      reviewerId: 'demo-reviewer',
      reviewedAt: '2026-12-01T10:00:00.000Z',
      reviewNotes: 'Verified legal role and financial year.',
      createdAt: '2026-12-01T09:00:00.000Z',
    },
  ],
};

const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

function parsePathAndQuery(path: string): { route: string; params: Record<string, string> } {
  const [route, rawQs] = path.split('?');
  const params: Record<string, string> = {};
  if (rawQs) {
    for (const part of rawQs.split('&')) {
      if (!part) continue;
      const [k, v = ''] = part.split('=');
      params[decodeURIComponent(k)] = decodeURIComponent(v);
    }
  }
  return { route, params };
}

async function read(): Promise<Store> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Store) : copy(seed);
  } catch {
    return copy(seed);
  }
}

async function save(state: Store): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Ignore local storage errors
  }
}

function fail(message: string): never {
  throw new Error(message);
}

function roleOrg(role: Role): string | null {
  if (role === 'reviewer') return null;
  if (role === 'buyer') return 'buyer';
  return 'producer';
}

function id() {
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function orderPermitted(status: string, viewerRole: 'seller' | 'buyer' | 'reviewer'): string[] {
  if (viewerRole === 'reviewer') {
    if (status === 'pending_checks') return ['checks_approved'];
    if (status === 'disputed') return ['dispute_resolved_accepted', 'dispute_resolved_cancelled'];
    return [];
  }
  if (viewerRole === 'seller') {
    if (status === 'ready_for_pickup') return ['picked_up', 'cancel'];
    if (status === 'pending_checks') return ['cancel'];
    if (status === 'in_transit') return ['delivered'];
    return [];
  }
  if (status === 'pending_checks' || status === 'ready_for_pickup') return ['cancel'];
  if (status === 'in_transit') return ['disputed'];
  if (status === 'delivered') return ['accepted', 'disputed'];
  return [];
}

function nextActionFor(status: string, viewerRole: 'seller' | 'buyer' | 'reviewer'): string {
  if (status === 'pending_checks') return viewerRole === 'reviewer' ? 'Approve check' : 'Waiting for approval';
  if (status === 'ready_for_pickup') return viewerRole === 'seller' ? 'Dispatch truck' : 'Waiting for pickup';
  if (status === 'in_transit') return viewerRole === 'seller' ? 'Mark delivered' : 'In transit to buyer';
  if (status === 'delivered') return viewerRole === 'buyer' ? 'Confirm receipt' : 'Waiting for buyer confirmation';
  if (status === 'disputed') return viewerRole === 'reviewer' ? 'Resolve issue' : 'Under review';
  if (status === 'closed') return 'Completed';
  return 'Cancelled';
}

export async function previewApi<T>(role: Role, path: string, options?: ApiCallOptions): Promise<T> {
  const state = await read();
  const { route, params } = parsePathAndQuery(path);
  const method = options?.method || 'GET';
  const body = (options?.body || {}) as Record<string, any>;
  let result: unknown;

  if (route === '/health') {
    return { ok: true, demo: true, timestamp: new Date().toISOString() } as T;
  }
  if (route === '/v1/demo/reset' && method === 'POST') {
    await save(copy(seed));
    return { ok: true, resetAt: new Date().toISOString() } as T;
  }
  if (route === '/v1/me' && method === 'GET') {
    const myOrgId = roleOrg(role);
    const orgs = myOrgId ? state.orgs.filter((o) => o.id === myOrgId) : [];
    return {
      actorId: `demo-${role}`,
      displayName: `Demo ${role}`,
      email: null,
      demo: true,
      isReviewer: role === 'reviewer',
      activeOrganisationId: myOrgId,
      organisations: orgs.map((o) => ({
        ...o,
        role: role === 'producer' ? 'owner' : role,
        membershipStatus: 'active',
        assignedSiteIds: role === 'operator' ? ['jaipur'] : [],
      })),
    } as T;
  }
  if (route === '/v1/categories' && method === 'GET') {
    return { items: CATEGORIES } as T;
  }
  if (route === '/v1/sites' && method === 'GET') {
    const orgId = params.organisationId || '';
    const sites = state.sites.filter((s) => s.organisationId === orgId);
    return { items: sites.map((s) => ({ ...s, assigned: role !== 'operator' || s.id === 'jaipur' })) } as T;
  }
  if (route === '/v1/dashboard' && method === 'GET') {
    const org = params.organisationId || '';
    const liveLots = state.lots
      .filter((x) => x.status === 'published' && x.availableKg > 0)
      .map((x) => {
        const site = state.sites.find((s) => s.id === x.siteId);
        return {
          ...x,
          city: site?.city ?? 'Jaipur',
          state: site?.state ?? 'Rajasthan',
          totalValueInr: x.pricePerKg == null ? null : Math.round(x.availableKg * x.pricePerKg),
        };
      });
    const myLots = state.lots.filter((x) => x.organisationId === org);
    const pendingInquiriesCount = state.inquiries.filter(
      (i) => i.status === 'pending' && (i.buyer_id === org || state.lots.find((l) => l.id === i.lot_id)?.organisationId === org)
    ).length;
    const activeOrdersCount = state.orders.filter(
      (o) => (o.seller_id === org || o.buyer_id === org) && !['closed', 'cancelled'].includes(o.status)
    ).length;
    const closedExchangeKg = state.orders
      .filter((o) => o.seller_id === org && o.status === 'closed')
      .reduce((s, o) => s + (o.accepted_kg || o.quantity_kg), 0);
    return {
      role: role === 'reviewer' ? 'reviewer' : 'member',
      marketSummary: {
        liveLotsCount: liveLots.length,
        cities: ['Jaipur', 'Bhiwadi', 'Jodhpur'],
        featuredLots: liveLots.slice(0, 6),
      },
      workspaceSummary:
        role === 'reviewer' || !org
          ? null
          : {
              organisationId: org,
              myLotsCount: myLots.length,
              draftCount: myLots.filter((l) => l.status === 'draft' || l.status === 'needs_changes').length,
              pendingInquiriesCount,
              activeOrdersCount,
              closedExchangeKg,
            },
      reviewQueueTotal: role === 'reviewer' ? state.lots.filter((l) => l.status === 'submitted').length + state.orders.filter((o) => o.status === 'pending_checks').length : 0,
      nextActions: pendingInquiriesCount
        ? [{ id: 'inq', label: `${pendingInquiriesCount} booking request waiting`, detail: 'Accept or reply in Orders.', href: '/activity', count: pendingInquiriesCount }]
        : [{ id: 'browse', label: `${liveLots.length} live scrap lots ready`, detail: 'Check rate/kg & book pickup.', href: '/market', count: liveLots.length }],
    } as T;
  }
  if (route === '/v1/lots' && method === 'GET') {
    const org = params.organisationId;
    const q = (params.q || params.material || '').toLowerCase();
    const cat = params.category || '';
    const loc = (params.location || '').toLowerCase();
    const minKg = Number(params.minQuantityKg || 0);
    const items = state.lots
      .filter((x) => {
        if (org) return x.organisationId === org;
        const site = state.sites.find((s) => s.id === x.siteId);
        const hay = `${x.material} ${x.description} ${x.condition} ${site?.city ?? ''} ${site?.state ?? ''}`.toLowerCase();
        const locOk = !loc || `${site?.city ?? ''} ${site?.state ?? ''}`.toLowerCase().includes(loc);
        const catOk = !cat || x.categorySlug === cat;
        const minOk = !minKg || x.availableKg >= minKg;
        return x.status === 'published' && x.availableKg > 0 && (!q || hay.includes(q)) && locOk && catOk && minOk;
      })
      .map((x) => {
        const site = state.sites.find((s) => s.id === x.siteId);
        return {
          ...x,
          city: site?.city ?? 'Jaipur',
          state: site?.state ?? 'Rajasthan',
          siteName: site?.name,
          totalValueInr: x.pricePerKg == null ? null : Math.round(x.availableKg * x.pricePerKg),
        };
      });
    return { items, total: items.length, limit: 24, offset: 0, hasMore: false } as T;
  }
  if (route === '/v1/lots' && method === 'POST') {
    if (role !== 'producer' && role !== 'operator') fail('Factory Owner or Site Operator required.');
    const qty = Number(body.quantity ?? body.quantityKg);
    if (!Number.isFinite(qty) || qty <= 0) fail('Enter a positive quantity.');
    const kg = body.unit === 'tonnes' ? qty * 1000 : qty;
    const submitNow = Boolean(body.submitNow);
    const lot: LotRecord = {
      id: id(),
      organisationId: String(body.organisationId || 'producer'),
      siteId: String(body.siteId || 'jaipur'),
      categorySlug: String(body.categorySlug || 'corrugated-cardboard'),
      material: String(body.material || '').trim(),
      origin: String(body.origin || 'Factory floor'),
      description: String(body.description || `${body.material} — ${body.condition}`).trim(),
      measurementBasis: body.measurementBasis === 'measured' ? 'measured' : 'estimated',
      submittedQuantity: qty,
      submittedUnit: body.unit === 'tonnes' ? 'tonnes' : 'kg',
      quantityKg: kg,
      availableKg: kg,
      minQuantityKg: Number(body.minQuantityKg || 1),
      pricePerKg: body.pricePerKg == null ? null : Number(body.pricePerKg),
      condition: String(body.condition || ''),
      availabilityWindow: String(body.availabilityWindow || 'Ready for pickup'),
      status: submitNow ? 'submitted' : 'draft',
      requiresClassificationReview: body.categorySlug === 'unknown',
      isIllustrative: true,
      version: 0,
      createdAt: new Date().toISOString(),
    };
    state.lots.unshift(lot);
    result = { id: lot.id, status: lot.status, quantityKg: kg };
  } else if (route.match(/^\/v1\/lots\/([^/]+)\/submit$/) && method === 'POST') {
    const lotId = route.split('/')[3];
    const lot = state.lots.find((l) => l.id === lotId);
    if (!lot) fail('Lot not found.');
    lot.status = 'submitted';
    result = { id: lot.id, status: lot.status };
  } else if (route.match(/^\/v1\/lots\/([^/]+)\/cancel$/) && method === 'POST') {
    const lotId = route.split('/')[3];
    const lot = state.lots.find((l) => l.id === lotId);
    if (!lot) fail('Lot not found.');
    lot.status = 'cancelled';
    lot.availableKg = 0;
    result = { id: lot.id, status: lot.status };
  } else if (route.match(/^\/v1\/lots\/([^/]+)\/review$/) && method === 'POST') {
    if (role !== 'reviewer') fail('Reviewer access required.');
    const lotId = route.split('/')[3];
    const lot = state.lots.find((l) => l.id === lotId);
    if (!lot) fail('Lot not found.');
    lot.status = String(body.decision);
    lot.reviewReason = String(body.reason || '');
    result = { id: lot.id, status: lot.status };
  } else if (route.match(/^\/v1\/lots\/([^/]+)\/inquiries$/) && method === 'POST') {
    if (role !== 'buyer') fail('Switch role to Scrap Buyer to send a booking request.');
    const lotId = route.split('/')[3];
    const lot = state.lots.find((l) => l.id === lotId);
    if (!lot || lot.status !== 'published') fail('Published lot not found.');
    const qty = body.unit === 'tonnes' ? Number(body.quantity ?? 0) * 1000 : Number(body.quantity ?? body.quantityKg);
    if (qty > lot.availableKg) fail('Requested quantity exceeds available stock.');
    const inq: InquiryRecord = {
      id: id(),
      lot_id: lot.id,
      buyer_id: 'buyer',
      quantity_kg: qty,
      submitted_quantity: qty,
      submitted_unit: 'kg',
      message: String(body.message || 'Interested in booking pickup for this lot.'),
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    state.inquiries.unshift(inq);
    result = { id: inq.id, status: inq.status };
  } else if (route.match(/^\/v1\/lots\/([^/]+)$/) && method === 'PATCH') {
    const lotId = decodeURIComponent(route.split('/')[3]);
    const lot = state.lots.find((l) => l.id === lotId);
    if (!lot) fail('Lot not found.');
    if (body.condition) lot.condition = String(body.condition);
    if (body.quantity) {
      lot.quantityKg = Number(body.quantity);
      lot.availableKg = Number(body.quantity);
    }
    result = { id: lot.id, status: lot.status };
  } else if (route.match(/^\/v1\/lots\/([^/]+)$/) && method === 'GET') {
    const lotId = decodeURIComponent(route.split('/')[3]);
    const lot = state.lots.find((l) => l.id === lotId);
    if (!lot) fail('Lot not found.');
    const site = state.sites.find((s) => s.id === lot.siteId);
    return {
      ...lot,
      city: site?.city ?? 'Jaipur',
      state: site?.state ?? 'Rajasthan',
      siteName: site?.name ?? 'Sitapura Unit',
      evidence: state.evidence.filter((e) => e.entityId === lot.id),
      events: [],
      permittedActions: [],
    } as T;
  } else if (route === '/v1/review/queue' && method === 'GET') {
    if (role !== 'reviewer') fail('Reviewer access required.');
    return {
      lots: state.lots.filter((x) => x.status === 'submitted').map((x) => ({ ...x, quantity_kg: x.quantityKg })),
      orders: state.orders.filter((x) => x.status === 'pending_checks').map((x) => ({ ...x, material: state.lots.find((l) => l.id === x.lot_id)?.material || 'Material' })),
      organisations: state.orgs.filter((o) => o.status !== 'verified'),
      disputes: [],
      eprAssessments: state.epr.filter((e) => e.status === 'needs_expert_review' || e.status === 'possibly_applicable'),
    } as T;
  } else if (route === '/v1/inquiries' && method === 'GET') {
    const org = params.organisationId || '';
    return {
      items: state.inquiries
        .filter((i) => i.buyer_id === org || state.lots.find((l) => l.id === i.lot_id)?.organisationId === org)
        .map((i) => {
          const lot = state.lots.find((l) => l.id === i.lot_id);
          const buyer = state.orgs.find((o) => o.id === i.buyer_id);
          const seller = state.orgs.find((o) => o.id === lot?.organisationId);
          return {
            ...i,
            seller_id: lot?.organisationId,
            buyer_name: buyer?.name,
            seller_name: seller?.name,
            material: lot?.material || 'Material',
          };
        }),
    } as T;
  } else if (route.match(/^\/v1\/inquiries\/([^/]+)\/accept$/) && method === 'POST') {
    const inqId = route.split('/')[3];
    const inq = state.inquiries.find((i) => i.id === inqId);
    const lot = state.lots.find((l) => l.id === inq?.lot_id);
    if (!inq || !lot || lot.availableKg < inq.quantity_kg) fail('Quantity unavailable.');
    lot.availableKg -= inq.quantity_kg;
    if (lot.availableKg === 0) lot.status = 'reserved';
    inq.status = 'accepted';
    const order: OrderRecord = {
      id: id(),
      lot_id: lot.id,
      seller_id: lot.organisationId,
      buyer_id: inq.buyer_id,
      site_id: lot.siteId,
      quantity_kg: inq.quantity_kg,
      picked_up_kg: 0,
      delivered_kg: 0,
      accepted_kg: 0,
      status: 'pending_checks',
      checks_status: 'pending',
      created_at: new Date().toISOString(),
    };
    state.orders.unshift(order);
    result = { id: order.id, status: order.status };
  } else if (route.match(/^\/v1\/inquiries\/([^/]+)\/(decline|cancel)$/) && method === 'POST') {
    const parts = route.split('/');
    const inq = state.inquiries.find((i) => i.id === parts[3]);
    if (!inq) fail('Inquiry not found.');
    inq.status = parts[4] === 'decline' ? 'declined' : 'cancelled';
    result = { id: inq.id, status: inq.status };
  } else if (route === '/v1/orders' && method === 'GET') {
    const org = params.organisationId || '';
    return {
      items: state.orders
        .filter((o) => o.seller_id === org || o.buyer_id === org)
        .map((o) => {
          const lot = state.lots.find((l) => l.id === o.lot_id);
          const site = state.sites.find((s) => s.id === o.site_id);
          const rate = lot?.pricePerKg ?? null;
          const viewerRole = o.seller_id === org ? 'seller' : 'buyer';
          return {
            ...o,
            material: lot?.material || 'Material',
            site_name: site?.name,
            city: site?.city,
            unit_price_inr: rate,
            estimatedValueInr: rate == null ? null : Math.round(o.quantity_kg * rate),
            viewerRole,
            nextActionLabel: nextActionFor(o.status, viewerRole),
            permittedActions: orderPermitted(o.status, viewerRole),
            events: [],
            handoffs: state.handoffs.filter((h) => h.order_id === o.id),
            disputes: [],
          };
        }),
    } as T;
  } else if (route.match(/^\/v1\/orders\/([^/]+)\/bill$/) && method === 'GET') {
    const orderId = route.split('/')[3];
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) fail('Order not found.');
    const lot = state.lots.find((l) => l.id === order.lot_id);
    const site = state.sites.find((s) => s.id === order.site_id);
    const seller = state.orgs.find((o) => o.id === order.seller_id);
    const buyer = state.orgs.find((o) => o.id === order.buyer_id);
    const hf = state.handoffs.find((h) => h.order_id === order.id);
    const billableKg = order.accepted_kg || order.delivered_kg || order.picked_up_kg || order.quantity_kg;
    const rate = lot?.pricePerKg ?? null;
    return {
      billNumber: `MV-BILL-${order.id.slice(0, 8).toUpperCase()}`,
      orderId: order.id,
      orderStatus: order.status,
      issuedAt: new Date().toISOString(),
      createdAt: order.created_at,
      material: lot?.material || 'Material',
      categoryLabel: lot?.categorySlug || 'scrap',
      condition: lot?.condition || 'Dry, sorted',
      reservedKg: order.quantity_kg,
      pickedUpKg: order.picked_up_kg,
      deliveredKg: order.delivered_kg,
      acceptedKg: order.accepted_kg,
      billableKg,
      weightBasis: order.accepted_kg ? 'Buyer accepted weight' : 'Booked order weight',
      unitPriceInr: rate,
      subtotalInr: rate == null ? null : Math.round(billableKg * rate),
      currency: 'INR',
      dispatch: { vehicleRef: hf?.vehicleRef ?? null, challanRef: hf?.challanRef ?? null },
      seller: {
        id: seller?.id || order.seller_id,
        name: seller?.name || 'Seller',
        city: seller?.city || 'Jaipur',
        state: seller?.state || 'Rajasthan',
        registrationRef: seller?.registrationRef || null,
        siteName: site?.name || 'Factory Unit',
        industrialArea: site?.industrialArea || null,
      },
      buyer: {
        id: buyer?.id || order.buyer_id,
        name: buyer?.name || 'Buyer',
        city: buyer?.city || 'Jaipur',
        state: buyer?.state || 'Rajasthan',
        registrationRef: buyer?.registrationRef || null,
      },
      notice: 'Indicative Order Bill & Dispatch Slip (Offline Demo Mode).',
    } as T;
  } else if (route.match(/^\/v1\/orders\/([^/]+)\/events$/) && method === 'POST') {
    const orderId = route.split('/')[3];
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) fail('Order not found.');
    const ev = String(body.event);
    const qtyKg = body.quantity
      ? body.unit === 'tonnes'
        ? Number(body.quantity) * 1000
        : Number(body.quantity)
      : order.quantity_kg;
    if (ev === 'checks_approved') order.status = 'ready_for_pickup';
    else if (ev === 'picked_up') {
      order.status = 'in_transit';
      order.picked_up_kg = qtyKg;
      state.handoffs.push({
        id: id(),
        order_id: order.id,
        stage: 'pickup',
        recordedWeightKg: qtyKg,
        submittedQuantity: Number(body.quantity || qtyKg),
        submittedUnit: body.unit || 'kg',
        vehicleRef: body.vehicleRef || null,
        challanRef: body.challanRef || null,
        notes: String(body.note || 'Pickup recorded.'),
        createdAt: new Date().toISOString(),
      });
    } else if (ev === 'delivered') {
      order.status = 'delivered';
      order.delivered_kg = qtyKg;
    } else if (ev === 'accepted' || ev === 'dispute_resolved_accepted') {
      order.status = 'closed';
      order.accepted_kg = qtyKg;
    } else if (ev === 'disputed') {
      order.status = 'disputed';
    } else if (ev === 'cancelled' || ev === 'dispute_resolved_cancelled') {
      order.status = 'cancelled';
    }
    result = { id: order.id, status: order.status };
  } else if (route === '/v1/ledger' && method === 'GET') {
    const org = params.organisationId || '';
    const events = state.ledger.filter((e) => e.organisationId === org);
    const closedKg = state.orders
      .filter((o) => o.seller_id === org && o.status === 'closed')
      .reduce((s, o) => s + (o.accepted_kg || o.quantity_kg), 0);
    return {
      items: state.lots.filter((l) => l.organisationId === org).map((l) => ({ id: l.id, material: l.material, quantity_kg: l.quantityKg, status: l.status, evidenceStatus: 'self_reported' })),
      events,
      summary: {
        generatedEstimatedKg: 0,
        generatedMeasuredKg: 1200,
        listedKg: 1200,
        allocatedKg: 800,
        pickedUpKg: 800,
        deliveredKg: 800,
        acceptedKg: closedKg,
        rejectedKg: 0,
        processedConfirmedKg: 0,
      },
      closedExchangeKg: closedKg,
      note: 'Offline demo mode: device-local storage.',
    } as T;
  } else if (route === '/v1/epr/assessments' && method === 'GET') {
    const org = params.organisationId || '';
    return { items: state.epr.filter((e) => e.organisationId === org) } as T;
  } else if (route === '/v1/epr/assessments' && method === 'POST') {
    const entry: EprRecord = {
      id: id(),
      organisationId: String(body.organisationId || 'producer'),
      waste_stream: String(body.wasteStream),
      legal_role: String(body.legalRole),
      financial_year: String(body.financialYear),
      registrationReference: body.registrationReference,
      supportingNotes: body.supportingNotes,
      status: body.initialStatus || 'needs_expert_review',
      createdAt: new Date().toISOString(),
    };
    state.epr.unshift(entry);
    result = { id: entry.id, status: entry.status };
  } else if (route.match(/^\/v1\/organisations\/([^/]+)$/) && method === 'GET') {
    const orgId = route.split('/')[3];
    const org = state.orgs.find((o) => o.id === orgId);
    if (!org) fail('Organisation not found.');
    return {
      ...org,
      sites: state.sites.filter((s) => s.organisationId === orgId),
      members: [{ actorId: `demo-${role}`, role, status: 'active', displayName: `Demo ${role}` }],
      evidence: state.evidence.filter((e) => e.organisationId === orgId),
    } as T;
  } else {
    fail('Run apps/api or use connected mode for this action.');
  }

  await save(state);
  return copy(result) as T;
}
