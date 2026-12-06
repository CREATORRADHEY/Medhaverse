import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { previewApi } from './preview-api';

export type Role = 'producer' | 'operator' | 'buyer' | 'compliance' | 'reviewer';

function resolveApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');

  if (Platform.OS === 'web') {
    const webHost =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : '127.0.0.1';
    return `http://${webHost}:4000`;
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.expoGoConfig?.debuggerHost ||
    Constants.manifest2?.extra?.expoClient?.hostUri ||
    '';
  const host = hostUri.split(':')[0]?.trim();
  if (host && !host.endsWith('.exp.direct')) {
    return `http://${host}:4000`;
  }

  return Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://127.0.0.1:4000';
}

const base = resolveApiBaseUrl();

export function getApiBaseUrl(): string {
  return base;
}

export type OrganisationSummary = {
  id: string;
  name: string;
  status: 'unverified' | 'pending' | 'needs_changes' | 'verified' | 'suspended';
  city?: string | null;
  state?: string | null;
  registrationRef?: string | null;
  reviewReason?: string | null;
  role: 'owner' | 'operator' | 'buyer' | 'compliance' | 'transport';
  membershipStatus: string;
  assignedSiteIds: string[];
};

export type MeResponse = {
  actorId: string;
  displayName: string;
  email: string | null;
  demo: boolean;
  isReviewer: boolean;
  activeOrganisationId: string | null;
  organisations: OrganisationSummary[];
};

export type Category = {
  slug: string;
  label: string;
  streamGroup: string;
  requiresExpertReview: boolean;
  permittedInPilot: boolean;
  defaultEvidenceNote: string;
};

export type Site = {
  id: string;
  organisationId: string;
  name: string;
  city: string;
  state: string;
  industrialArea?: string | null;
  assigned?: boolean;
};

export type EvidenceFile = {
  id: string;
  organisationId?: string;
  entityType?: string;
  entityId?: string;
  title: string;
  docType: string;
  fileName: string;
  mimeType?: string;
  sizeBytes?: number;
  status: 'uploaded' | 'verified' | 'rejected' | 'expired';
  expiresAt: string | null;
  reviewNote?: string | null;
  storageMode?: string;
  createdAt: string;
};

export type LotEvent = {
  id: string;
  actorId: string;
  eventType: string;
  details: string;
  createdAt: string;
};

export type Lot = {
  id: string;
  organisationId: string;
  siteId: string;
  siteName?: string;
  city?: string;
  state?: string;
  categorySlug: string;
  categoryLabel?: string;
  material: string;
  origin?: string;
  description: string;
  measurementBasis?: 'measured' | 'estimated';
  submittedQuantity?: number;
  submittedUnit?: 'kg' | 'tonnes';
  quantityKg: number;
  availableKg: number;
  minQuantityKg?: number;
  quantityUnit?: 'kg';
  pricePerKg: number | null;
  totalValueInr?: number | null;
  currency?: string;
  condition: string;
  availabilityWindow?: string;
  status: string;
  requiresClassificationReview?: boolean;
  reviewReason?: string | null;
  isIllustrative?: boolean;
  version?: number;
  createdAt: string;
  evidenceCount?: number;
  matchReasons?: string[];
};

export type LotDetail = Lot & {
  industrialArea?: string | null;
  defaultEvidenceNote?: string;
  permittedActions?: string[];
  evidence?: EvidenceFile[];
  events?: LotEvent[];
};

export type Inquiry = {
  id: string;
  lot_id: string;
  buyer_id: string;
  seller_id?: string;
  buyer_name?: string;
  seller_name?: string;
  city?: string;
  state?: string;
  quantity_kg: string | number;
  submitted_quantity?: number;
  submitted_unit?: string;
  available_kg?: number;
  message: string;
  status: string;
  decision_reason?: string | null;
  material: string;
  created_at?: string;
};

export type OrderEvent = {
  id: string;
  actorId: string;
  eventType: string;
  quantityKg: number | null;
  note: string;
  createdAt: string;
};

export type Handoff = {
  id: string;
  stage: 'pickup' | 'delivery';
  recordedWeightKg: number;
  submittedQuantity: number;
  submittedUnit: string;
  vehicleRef: string | null;
  challanRef: string | null;
  notes: string;
  createdAt: string;
};

export type Dispute = {
  id: string;
  reasonCode: string;
  claimedWeightKg: number | null;
  description: string;
  status: string;
  resolutionNote: string | null;
  createdAt: string;
};

export type Order = {
  id: string;
  lot_id: string;
  seller_id: string;
  buyer_id: string;
  site_id?: string;
  site_name?: string;
  city?: string;
  state?: string;
  seller_name?: string;
  buyer_name?: string;
  quantity_kg: string | number;
  picked_up_kg?: number;
  delivered_kg?: number;
  accepted_kg?: number;
  unit_price_inr?: number | null;
  estimatedValueInr?: number | null;
  status: string;
  checks_status?: string;
  checks_note?: string | null;
  material: string;
  viewerRole?: 'seller' | 'buyer' | 'reviewer' | 'other';
  nextActionLabel?: string;
  permittedActions?: string[];
  events?: OrderEvent[];
  handoffs?: Handoff[];
  disputes?: Dispute[];
  created_at?: string;
};

export type LedgerEvent = {
  id: string;
  organisationId: string;
  siteId: string | null;
  siteName: string | null;
  city: string | null;
  streamKey: string;
  categorySlug: string | null;
  lotId: string | null;
  orderId: string | null;
  eventType: string;
  measurementBasis: string;
  submittedQuantity: number;
  submittedUnit: string;
  quantityKg: number;
  evidenceId: string | null;
  actorId: string;
  note: string;
  createdAt: string;
};

export type LedgerResponse = {
  items: { id: string; material: string; quantity_kg: number; status: string; evidenceStatus: string }[];
  events: LedgerEvent[];
  summary: {
    generatedEstimatedKg: number;
    generatedMeasuredKg: number;
    listedKg: number;
    allocatedKg: number;
    pickedUpKg: number;
    deliveredKg: number;
    acceptedKg: number;
    rejectedKg: number;
    processedConfirmedKg: number;
  };
  closedExchangeKg: number;
  note: string;
};

export type EprAssessment = {
  id: string;
  organisationId?: string;
  waste_stream: string;
  categorySlug?: string | null;
  legal_role: string;
  financial_year: string;
  registrationReference?: string | null;
  supportingNotes?: string | null;
  status: string;
  ruleSource?: string | null;
  reviewerId?: string | null;
  reviewedAt?: string | null;
  reviewNotes?: string | null;
  createdAt?: string;
};

export type OrderBill = {
  billNumber: string;
  orderId: string;
  orderStatus: string;
  issuedAt: string;
  createdAt: string;
  material: string;
  categoryLabel: string;
  condition: string;
  reservedKg: number;
  pickedUpKg: number;
  deliveredKg: number;
  acceptedKg: number;
  billableKg: number;
  weightBasis: string;
  unitPriceInr: number | null;
  subtotalInr: number | null;
  currency: string;
  dispatch: {
    vehicleRef: string | null;
    challanRef: string | null;
  };
  seller: {
    id: string;
    name: string;
    city: string | null;
    state: string | null;
    registrationRef: string | null;
    siteName: string | null;
    industrialArea: string | null;
  };
  buyer: {
    id: string;
    name: string;
    city: string | null;
    state: string | null;
    registrationRef: string | null;
  };
  notice: string;
};

export type DashboardAction = {
  id: string;
  label: string;
  detail: string;
  href: string;
  count?: number;
};

export type DashboardResponse = {
  role: 'reviewer' | 'member';
  marketSummary: {
    liveLotsCount: number;
    cities: string[];
    featuredLots: Lot[];
  };
  workspaceSummary: {
    organisationId: string;
    myLotsCount: number;
    draftCount: number;
    pendingInquiriesCount: number;
    activeOrdersCount: number;
    closedExchangeKg: number;
  } | null;
  reviewQueueTotal: number;
  nextActions: DashboardAction[];
};

export type ApiCallOptions = {
  method?: string;
  body?: unknown;
  organisationId?: string | null;
  idempotencyKey?: string;
};

export async function api<T>(role: Role, path: string, options?: ApiCallOptions): Promise<T> {
  if (process.env.EXPO_PUBLIC_DEMO_PREVIEW === 'true' && Platform.OS === 'web') {
    return previewApi<T>(role, path, options);
  }

  const headers: Record<string, string> = {
    'x-demo-actor': role,
  };
  if (options?.body !== undefined) {
    headers['content-type'] = 'application/json';
  }
  if (options?.organisationId) {
    headers['x-organisation-id'] = options.organisationId;
  }
  if (options?.idempotencyKey) {
    headers['idempotency-key'] = options.idempotencyKey;
  }

  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      method: options?.method || 'GET',
      headers,
      body: options?.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new Error(
      `Network error: could not reach MedhaVerse API at ${base}. Start the API server or check your connection.`
    );
  }

  let result: any;
  try {
    result = await response.json();
  } catch {
    throw new Error(`Server response could not be read (${response.status}).`);
  }

  if (!response.ok) {
    const reqTag = result.requestId ? ` (ref ${String(result.requestId).slice(0, 8)})` : '';
    throw new Error(`${result.message || `Request failed (${response.status})`}${reqTag}`);
  }

  return result as T;
}

export function createIdempotencyKey(prefix: string): string {
  const rand = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Please try again.';
}
