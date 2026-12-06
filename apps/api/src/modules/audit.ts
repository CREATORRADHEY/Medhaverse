import { randomUUID } from 'node:crypto';
import type { Database } from '../db/index.js';
import type { Actor } from '../auth/policy.js';
import type { QuantityUnit } from './units.js';

export type LedgerEventType =
  | 'generated_estimated'
  | 'generated_measured'
  | 'listed'
  | 'allocated'
  | 'picked_up'
  | 'delivered'
  | 'accepted'
  | 'rejected'
  | 'processed_confirmed';

export type MeasurementBasis = 'measured' | 'estimated' | 'self_reported' | 'evidenced';

type Queryable = Pick<Database, 'query'>;

export async function recordAudit(
  db: Queryable,
  params: {
    requestId?: string;
    actor: Actor;
    organisationId: string | null;
    entityType: string;
    entityId: string;
    action: string;
    details: string;
  }
): Promise<void> {
  await db.query(
    `INSERT INTO audit_events (id, request_id, actor_id, organisation_id, entity_type, entity_id, action, details)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      randomUUID(),
      params.requestId ?? null,
      params.actor.id,
      params.organisationId,
      params.entityType,
      params.entityId,
      params.action,
      params.details,
    ]
  );
}

export async function enqueueOutbox(
  db: Queryable,
  eventType: string,
  aggregateType: string,
  aggregateId: string,
  payload: Record<string, unknown>
): Promise<void> {
  await db.query(
    `INSERT INTO outbox_events (id, event_type, aggregate_type, aggregate_id, payload_json)
     VALUES ($1, $2, $3, $4, $5)`,
    [randomUUID(), eventType, aggregateType, aggregateId, JSON.stringify(payload)]
  );
}

export async function recordLedgerEvent(
  db: Queryable,
  params: {
    organisationId: string;
    siteId?: string | null;
    streamKey: string;
    categorySlug?: string | null;
    lotId?: string | null;
    orderId?: string | null;
    eventType: LedgerEventType;
    measurementBasis: MeasurementBasis;
    submittedQuantity: number;
    submittedUnit: QuantityUnit;
    quantityKg: number;
    evidenceId?: string | null;
    actorId: string;
    note: string;
  }
): Promise<string> {
  const id = randomUUID();
  await db.query(
    `INSERT INTO ledger_events (
      id, organisation_id, site_id, stream_key, category_slug, lot_id, order_id,
      event_type, measurement_basis, submitted_quantity, submitted_unit, quantity_kg,
      evidence_id, actor_id, note
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
    [
      id,
      params.organisationId,
      params.siteId ?? null,
      params.streamKey,
      params.categorySlug ?? null,
      params.lotId ?? null,
      params.orderId ?? null,
      params.eventType,
      params.measurementBasis,
      params.submittedQuantity,
      params.submittedUnit,
      params.quantityKg,
      params.evidenceId ?? null,
      params.actorId,
      params.note,
    ]
  );
  return id;
}
