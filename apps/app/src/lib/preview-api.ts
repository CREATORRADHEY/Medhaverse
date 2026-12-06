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
type OrderRecord = { id: string; lot_id: string; seller_id: string; buyer_id: string; site_id: string; quantity_kg: number; picked_up_kg: number; delivered_kg: number; accepted_kg: number; status: string; checks_status: string; checks_note?: string; created_at: string };
type LedgerRecord = { id: string; organisationId: string; siteId: string; streamKey: string; categorySlug: string; lotId?: string; orderId?: string; eventType: string; measurementBasis: string; submittedQuantity: number; submittedUnit: string; quantityKg: number; evidenceId?: string; actorId: string; note: string; createdAt: string };
type EprRecord = { id: string; organisationId: string; waste_stream: string; categorySlug?: string; legal_role: string; financial_year: string; registrationReference?: string; supportingNotes?: string; status: string; ruleSource?: string; reviewerId?: string; reviewedAt?: string; reviewNotes?: string; createdAt: string };

type Store = {
  orgs: OrgRecord[];
  sites: SiteRecord[];
  lots: LotRecord[];
  evidence: EvidenceRecord[];
  inquiries: InquiryRecord[];
  orders: OrderRecord[];
  ledger: LedgerRecord[];
  epr: EprRecord[];
};

const CATEGORIES = [
  { slug: 'corrugated-cardboard', label: 'Corrugated cardboard & OCC', streamGroup: 'paper_packaging', requiresExpertReview: false, permittedInPilot: true, defaultEvidenceNote: 'Bale photos, approximate dry weight basis, and generator site declaration.' },
  { slug: 'kraft-paper', label: 'Kraft paper & core tubes', streamGroup: 'paper_packaging', requiresExpertReview: false, permittedInPilot: true, defaultEvidenceNote: 'Photos showing dry storage and weight basis.' },
  { slug: 'hdpe-packaging', label: 'HDPE drums & rigid scrap', streamGroup: 'plastics', requiresExpertReview: true, permittedInPilot: true, defaultEvidenceNote: 'Prior contents declaration and category review required.' },
  { slug: 'ldpe-film', label: 'LDPE stretch & shrink film', streamGroup: 'plastics', requiresExpertReview: true, permittedInPilot: true, defaultEvidenceNote: 'Baling photos and plastic stream review required.' },
  { slug: 'steel-offcuts', label: 'Mild steel sheet offcuts', streamGroup: 'metals', requiresExpertReview: false, permittedInPilot: true, defaultEvidenceNote: 'Weighbridge or scale note and condition summary.' },
  { slug: 'unknown', label: 'Other / unclassified stream (human review)', streamGroup: 'unclassified', requiresExpertReview: true, permittedInPilot: true, defaultEvidenceNote: 'Routes to human review before publication or pickup.' },
];

const KEY = 'medhaverse-expo-preview-v2';

const seed: Store = {
  orgs: [
    { id: 'producer', name: 'Aravali Packaging Works (Demo)', status: 'verified', city: 'Jaipur', state: 'Rajasthan', registrationRef: 'DEMO-RJ-ORG-001', reviewReason: 'Illustrative pilot verification only.' },
    { id: 'buyer', name: 'Pink City Paper Recyclers (Demo)', status: 'verified', city: 'Jaipur', state: 'Rajasthan', registrationRef: 'DEMO-RJ-ORG-002', reviewReason: 'Illustrative pilot verification only.' },
  ],
  sites: [
    { id: 'jaipur', organisationId: 'producer', name: 'Sitapura Unit', city: 'Jaipur', state: 'Rajasthan', industrialArea: 'Sitapura Industrial Area Phase II' },
    { id: 'bhiwadi', organisationId: 'producer', name: 'RIICO Bhiwadi Unit', city: 'Bhiwadi', state: 'Rajasthan', industrialArea: 'RIICO Industrial Area Phase III' },
    { id: 'jaipur-buyer', organisationId: 'buyer', name: 'VKI Processing Yard', city: 'Jaipur', state: 'Rajasthan', industrialArea: 'Vishwakarma Industrial Area' },
  ],
  lots: [
    {
      id: 'sample-lot',
      organisationId: 'producer',
      siteId: 'jaipur',
      categorySlug: 'corrugated-cardboard',
      material: 'Corrugated cardboard',
      origin: 'Box die-cutting and trimming line',
      description: 'Clean corrugated offcuts from packaging operations. Illustrative demo material; classification and permissions require review.',
      measurementBasis: 'measured',
      submittedQuantity: 1200,
      submittedUnit: 'kg',
      quantityKg: 1200,
      availableKg: 1200,
      minQuantityKg: 200,
      pricePerKg: 12,
      condition: 'Dry, sorted, strapped bales',
      availabilityWindow: 'Ready for pickup · Mon–Sat',
      status: 'published',
      requiresClassificationReview: false,
      reviewReason: 'Illustrative pilot listing approved for demo discovery.',
      isIllustrative: true,
      version: 0,
      createdAt: '2026-12-06T00:00:00.000Z',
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
      createdAt: '2026-12-06T00:00:00.000Z',
    },
  ],
  inquiries: [],
  orders: [],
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
      createdAt: '2026-12-06T00:00:00.000Z',
    },
  ],
  epr: [],
};

const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
function read(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Store) : copy(seed);
  } catch {
    return copy(seed);
  }
}
function save(state: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Session preview fallback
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
  return globalThis.crypto?.randomUUID?.() ?? `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function previewApi<T>(role: Role, path: string, options?: ApiCallOptions): Promise<T> {
  const state = read();
  const url = new URL(path, 'https://preview.local');
  const route = url.pathname;
  const method = options?.method || 'GET';
  const body = (options?.body || {}) as Record<string, any>;
  let result: unknown;

  if (route === '/health') {
    return { ok: true, demo: true, timestamp: new Date().toISOString() } as T;
  }
  if (route === '/v1/demo/reset' && method === 'POST') {
    save(copy(seed));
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
    const orgId = url.searchParams.get('organisationId') || '';
    const sites = state.sites.filter((s) => s.organisationId === orgId);
    return { items: sites.map((s) => ({ ...s, assigned: role !== 'operator' || s.id === 'jaipur' })) } as T;
  }
  if (route === '/v1/dashboard' && method === 'GET') {
    const org = url.searchParams.get('organisationId') || '';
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
      })
      .reverse();
    const myLots = state.lots.filter((x) => x.organisationId === org);
    const pendingInquiriesCount = state.inquiries.filter(
      (i) => i.status === 'pending' && (i.buyer_id === org || state.lots.find((l) => l.id === i.lot_id)?.organisationId === org)
    ).length;
    const activeOrdersCount = state.orders.filter(
      (o) => (o.seller_id === org || o.buyer_id === org) && !['closed', 'cancelled'].includes(o.status)
    ).length;
    const closedExchangeKg = state.orders
      .filter((o) => o.seller_id === org && o.status === 'closed')
      .reduce((s, o) => s + o.quantity_kg, 0);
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
      reviewQueueTotal: role === 'reviewer' ? state.lots.filter((l) => l.status === 'submitted').length : 0,
      nextActions: liveLots.length
        ? [{ id: 'browse', label: `${liveLots.length} verified lot ready`, detail: 'Check rate & book pickup.', href: '/market', count: liveLots.length }]
        : [],
    } as T;
  }
  if (route === '/v1/lots' && method === 'GET') {
    const org = url.searchParams.get('organisationId');
    const q = (url.searchParams.get('q') || url.searchParams.get('material') || '').toLowerCase();
    const cat = url.searchParams.get('category') || '';
    const loc = (url.searchParams.get('location') || '').toLowerCase();
    const items = state.lots
      .filter((x) => {
        if (org) return x.organisationId === org;
        const site = state.sites.find((s) => s.id === x.siteId);
        const hay = `${x.material} ${x.description} ${x.condition} ${site?.city ?? ''} ${site?.state ?? ''}`.toLowerCase();
        const locOk = !loc || `${site?.city ?? ''} ${site?.state ?? ''}`.toLowerCase().includes(loc);
        const catOk = !cat || x.categorySlug === cat;
        return x.status === 'published' && x.availableKg > 0 && (!q || hay.includes(q)) && locOk && catOk;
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
      })
      .reverse();
    return { items, total: items.length, limit: 24, offset: 0, hasMore: false } as T;
  }
  if (route === '/v1/lots' && method === 'POST') {
    if (role !== 'producer' && role !== 'operator') fail('Producer or site operator access required.');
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
    state.lots.push(lot);
    result = { id: lot.id, status: lot.status, quantityKg: kg };
  } else if (route.match(/^\/v1\/lots\/([^/]+)\/submit$/) && method === 'POST') {
    const lotId = route.split('/')[3];
    const lot = state.lots.find((l) => l.id === lotId);
    if (!lot) fail('Lot not found.');
    lot.status = 'submitted';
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
    if (role !== 'buyer') fail('Switch to Buyer to request material.');
    const lotId = route.split('/')[3];
    const lot = state.lots.find((l) => l.id === lotId);
    if (!lot || lot.status !== 'published') fail('Published lot not found.');
    const qty = Number(body.quantity ?? body.quantityKg);
    if (qty > lot.availableKg) fail('Requested quantity exceeds available lot quantity.');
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
    state.inquiries.push(inq);
    result = { id: inq.id, status: inq.status };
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
    const org = url.searchParams.get('organisationId') || '';
    return {
      items: state.inquiries
        .filter((i) => i.buyer_id === org || state.lots.find((l) => l.id === i.lot_id)?.organisationId === org)
        .map((i) => ({ ...i, material: state.lots.find((l) => l.id === i.lot_id)?.material || 'Material' }))
        .reverse(),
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
    state.orders.push(order);
    result = { id: order.id, status: order.status };
  } else if (route === '/v1/orders' && method === 'GET') {
    const org = url.searchParams.get('organisationId') || '';
    return {
      items: state.orders
        .filter((o) => o.seller_id === org || o.buyer_id === org)
        .map((o) => {
          const lot = state.lots.find((l) => l.id === o.lot_id);
          const rate = lot?.pricePerKg ?? null;
          return {
            ...o,
            material: lot?.material || 'Material',
            unit_price_inr: rate,
            estimatedValueInr: rate == null ? null : Math.round(o.quantity_kg * rate),
            events: [],
            handoffs: [],
            disputes: [],
          };
        })
        .reverse(),
    } as T;
  } else if (route.match(/^\/v1\/orders\/([^/]+)\/bill$/) && method === 'GET') {
    const orderId = route.split('/')[3];
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) fail('Order not found.');
    const lot = state.lots.find((l) => l.id === order.lot_id);
    const site = state.sites.find((s) => s.id === order.site_id);
    const seller = state.orgs.find((o) => o.id === order.seller_id);
    const buyer = state.orgs.find((o) => o.id === order.buyer_id);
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
      dispatch: { vehicleRef: null, challanRef: null },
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
      notice: 'Indicative Order Bill & Dispatch Slip (Demo Pilot).',
    } as T;
  } else if (route.match(/^\/v1\/orders\/([^/]+)\/events$/) && method === 'POST') {
    const orderId = route.split('/')[3];
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) fail('Order not found.');
    const map: Record<string, string> = {
      checks_approved: 'ready_for_pickup',
      picked_up: 'in_transit',
      delivered: 'delivered',
      accepted: 'closed',
      disputed: 'disputed',
      cancelled: 'cancelled',
    };
    order.status = map[String(body.event)] || order.status;
    result = { id: order.id, status: order.status };
  } else if (route === '/v1/ledger' && method === 'GET') {
    const org = url.searchParams.get('organisationId') || '';
    const events = state.ledger.filter((e) => e.organisationId === org).reverse();
    const closedKg = state.orders
      .filter((o) => o.seller_id === org && o.status === 'closed')
      .reduce((s, o) => s + o.quantity_kg, 0);
    return {
      items: state.lots.filter((l) => l.organisationId === org).map((l) => ({ id: l.id, material: l.material, quantity_kg: l.quantityKg, status: l.status, evidenceStatus: 'self_reported' })),
      events,
      summary: {
        generatedEstimatedKg: 0,
        generatedMeasuredKg: 1200,
        listedKg: 1200,
        allocatedKg: 0,
        pickedUpKg: 0,
        deliveredKg: 0,
        acceptedKg: closedKg,
        rejectedKg: 0,
        processedConfirmedKg: 0,
      },
      closedExchangeKg: closedKg,
      note: 'Browser preview mode: user-entered amounts are self-reported.',
    } as T;
  } else if (route === '/v1/epr/assessments' && method === 'GET') {
    const org = url.searchParams.get('organisationId') || '';
    return { items: state.epr.filter((e) => e.organisationId === org).reverse() } as T;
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
    state.epr.push(entry);
    result = { id: entry.id, status: entry.status };
  } else {
    fail('Action not available in static preview mode. Run apps/api locally for full API features.');
  }

  save(state);
  return copy(result) as T;
}
