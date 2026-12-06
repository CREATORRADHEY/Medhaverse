import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Database } from '../db/index.js';
import {
  authenticate,
  isPlatformReviewer,
  requireMembership,
  requireOrgNotSuspended,
  requireReviewer,
  requireSiteAccess,
} from '../auth/policy.js';
import { bad } from './errors.js';
import { normaliseQuantityKg, roundKg } from './units.js';
import { getOrderPermittedActions, type OrderStatus } from './state-machines.js';
import { recordAudit, enqueueOutbox, recordLedgerEvent } from './audit.js';
import { withIdempotency } from './idempotency.js';
import { isEvidenceExpired } from './evidence.js';

const idParam = z.object({ id: z.string().min(1) });

const inquiryBody = z.object({
  buyerId: z.string().min(1),
  quantity: z.number().positive().max(10_000_000).optional(),
  quantityKg: z.number().positive().max(10_000_000).optional(),
  unit: z.enum(['kg', 'tonnes']).default('kg'),
  message: z.string().trim().min(2).max(1000).default('Interested in booking pickup for this lot.'),
});

const orderEventBody = z.object({
  event: z.enum([
    'checks_approved',
    'picked_up',
    'delivered',
    'accepted',
    'disputed',
    'dispute_resolved_accepted',
    'dispute_resolved_cancelled',
    'cancelled',
  ]),
  note: z.string().trim().max(1000).optional(),
  quantity: z.number().positive().max(10_000_000).optional(),
  unit: z.enum(['kg', 'tonnes']).default('kg'),
  vehicleRef: z.string().trim().max(80).optional(),
  challanRef: z.string().trim().max(80).optional(),
  reasonCode: z.enum(['weight_mismatch', 'quality_mismatch', 'documentation', 'other']).optional(),
  claimedWeightKg: z.number().nonnegative().max(10_000_000).optional(),
});

function resolveOrderEventNote(event: string, note?: string): string {
  if (note && note.trim().length >= 2) return note.trim();
  const defaults: Record<string, string> = {
    checks_approved: 'Documentation checks approved.',
    picked_up: 'Pickup recorded at factory gate.',
    delivered: 'Delivered to buyer facility.',
    accepted: 'Buyer verified and accepted delivery.',
    disputed: 'Weight or condition issue flagged.',
    dispute_resolved_accepted: 'Dispute resolved and quantity accepted.',
    dispute_resolved_cancelled: 'Dispute resolved and order cancelled.',
    cancelled: 'Order cancelled prior to pickup.',
  };
  return defaults[event] || 'Order updated.';
}

function resolveNextActionLabel(
  status: OrderStatus,
  viewerRole: 'seller' | 'buyer' | 'reviewer' | 'other'
): string {
  if (status === 'pending_checks') {
    return viewerRole === 'reviewer' ? 'Approve check' : 'Waiting for approval';
  }
  if (status === 'ready_for_pickup') {
    return viewerRole === 'seller' ? 'Dispatch truck' : 'Waiting for pickup';
  }
  if (status === 'in_transit') {
    return viewerRole === 'seller' ? 'Mark delivered' : 'In transit to buyer';
  }
  if (status === 'delivered') {
    return viewerRole === 'buyer' ? 'Confirm receipt' : 'Waiting for buyer confirmation';
  }
  if (status === 'disputed') {
    return viewerRole === 'reviewer' ? 'Resolve issue' : 'Under review';
  }
  if (status === 'closed') return 'Completed';
  return 'Cancelled';
}

async function checkOrderEvidenceGate(
  db: Database,
  lotId: string,
  orderId: string,
  demo: boolean
): Promise<void> {
  const lotRes = await db.query(`SELECT requires_classification_review FROM lots WHERE id=$1`, [lotId]);
  if (lotRes.rows[0]?.requires_classification_review) {
    throw bad(
      422,
      'Material classification requires human review before documentation gate approval or pickup.',
      'CLASSIFICATION_REVIEW_REQUIRED'
    );
  }

  const evidenceRows = (
    await db.query(
      `SELECT id, status, expires_at FROM evidence_files
       WHERE ((entity_type='lot' AND entity_id=$1) OR (entity_type='order' AND entity_id=$2))
         AND status != 'rejected'`,
      [lotId, orderId]
    )
  ).rows as { id: string; status: string; expires_at: string | Date | null }[];

  for (const row of evidenceRows) {
    if (await isEvidenceExpired(row)) {
      throw bad(
        422,
        'Attached evidence has expired. Upload updated valid evidence before proceeding.',
        'EVIDENCE_EXPIRED'
      );
    }
  }

  if (!demo) {
    const verifiedValid = evidenceRows.filter((r) => r.status === 'verified');
    if (!verifiedValid.length) {
      throw bad(
        422,
        'At least one verified, non-expired supporting document is required before live pickup.',
        'EVIDENCE_REQUIRED'
      );
    }
  }
}

export async function registerExchangeRoutes(
  app: FastifyInstance,
  db: Database,
  options: { demo: boolean }
): Promise<void> {
  app.post('/v1/lots/:id/inquiries', async (req, reply) => {
    const user = await authenticate(req, options.demo);
    const { id: lotId } = idParam.parse(req.params);
    const b = inquiryBody.parse(req.body);

    return withIdempotency(db, req, reply, user, `POST:/v1/lots/${lotId}/inquiries`, async () => {
      await requireMembership(db, user, b.buyerId, ['buyer', 'owner']);
      await requireOrgNotSuspended(db, b.buyerId, true);

      const rawQty = b.quantity ?? b.quantityKg;
      if (!rawQty) throw bad(400, 'Enter a positive requested quantity.');
      const quantityKg = normaliseQuantityKg(rawQty, b.unit);

      const lot = (
        await db.query(
          `SELECT l.organisation_id, l.available_kg, l.min_quantity_kg, l.status, o.status AS org_status
           FROM lots l JOIN organisations o ON o.id = l.organisation_id
           WHERE l.id=$1`,
          [lotId]
        )
      ).rows[0];

      if (!lot || lot.status !== 'published' || lot.org_status !== 'verified') {
        throw bad(404, 'Published lot not found.');
      }
      if (lot.organisation_id === b.buyerId) {
        throw bad(400, 'Cannot inquire on your own lot.');
      }
      if (quantityKg < Number(lot.min_quantity_kg ?? 1)) {
        throw bad(
          400,
          `Requested quantity (${quantityKg} kg) is below the minimum order quantity (${lot.min_quantity_kg} kg).`
        );
      }
      if (quantityKg > Number(lot.available_kg)) {
        throw bad(400, 'Requested quantity exceeds available lot quantity.', 'INSUFFICIENT_QUANTITY');
      }

      const existing = await db.query(
        `SELECT id FROM inquiries WHERE lot_id=$1 AND buyer_id=$2 AND status='pending'`,
        [lotId, b.buyerId]
      );
      if (existing.rows.length) {
        throw bad(409, 'An active pending inquiry already exists for this lot.', 'DUPLICATE_INQUIRY');
      }

      const id = randomUUID();
      await db.query(
        `INSERT INTO inquiries (id, lot_id, buyer_id, submitted_quantity, submitted_unit, quantity_kg, message)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [id, lotId, b.buyerId, rawQty, b.unit, quantityKg, b.message]
      );

      await enqueueOutbox(db, 'inquiry.created', 'inquiry', id, {
        lotId,
        buyerId: b.buyerId,
        sellerId: lot.organisation_id,
        quantityKg,
      });
      await recordAudit(db, {
        requestId: req.id,
        actor: user,
        organisationId: b.buyerId,
        entityType: 'inquiry',
        entityId: id,
        action: 'created',
        details: `${quantityKg} kg requested: ${b.message}`,
      });

      return { body: { id, status: 'pending', quantityKg, quantityUnit: 'kg' } };
    });
  });

  app.get('/v1/inquiries', async (req) => {
    const user = await authenticate(req, options.demo);
    const q = z.object({ organisationId: z.string().min(1) }).parse(req.query);
    await requireMembership(db, user, q.organisationId);

    const rows = (
      await db.query(
        `SELECT i.*, l.material, l.organisation_id AS seller_id, l.site_id, l.available_kg,
                s.city, s.state, b.name AS buyer_name, sel.name AS seller_name
         FROM inquiries i
         JOIN lots l ON l.id = i.lot_id
         JOIN sites s ON s.id = l.site_id
         JOIN organisations b ON b.id = i.buyer_id
         JOIN organisations sel ON sel.id = l.organisation_id
         WHERE i.buyer_id=$1 OR l.organisation_id=$1
         ORDER BY i.created_at DESC LIMIT 100`,
        [q.organisationId]
      )
    ).rows;

    return {
      items: rows.map((r: Record<string, any>) => ({
        ...r,
        quantity_kg: Number(r.quantity_kg),
        submitted_quantity: Number(r.submitted_quantity ?? r.quantity_kg),
        available_kg: Number(r.available_kg),
        quantityUnit: 'kg',
      })),
    };
  });

  app.post('/v1/inquiries/:id/decline', async (req) => {
    const user = await authenticate(req, options.demo);
    const { id } = idParam.parse(req.params);
    const body = z.object({ reason: z.string().trim().min(4).max(300).default('Declined by seller') }).parse(req.body ?? {});

    const inquiry = (
      await db.query(
        `SELECT i.*, l.organisation_id AS seller_id, l.site_id
         FROM inquiries i JOIN lots l ON l.id = i.lot_id WHERE i.id=$1`,
        [id]
      )
    ).rows[0];
    if (!inquiry) throw bad(404, 'Inquiry not found.');
    const mem = await requireMembership(db, user, inquiry.seller_id, ['owner', 'operator']);
    await requireSiteAccess(db, user, inquiry.seller_id, mem.role, inquiry.site_id);

    const updated = await db.query(
      `UPDATE inquiries SET status='declined', decision_reason=$1, updated_at=now()
       WHERE id=$2 AND status='pending' RETURNING id, status`,
      [body.reason, id]
    );
    if (!updated.rows.length) throw bad(409, 'Inquiry has already been processed.');

    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: inquiry.seller_id,
      entityType: 'inquiry',
      entityId: id,
      action: 'declined',
      details: body.reason,
    });
    return updated.rows[0];
  });

  app.post('/v1/inquiries/:id/cancel', async (req) => {
    const user = await authenticate(req, options.demo);
    const { id } = idParam.parse(req.params);
    const inquiry = (await db.query(`SELECT * FROM inquiries WHERE id=$1`, [id])).rows[0];
    if (!inquiry) throw bad(404, 'Inquiry not found.');
    await requireMembership(db, user, inquiry.buyer_id, ['buyer', 'owner']);

    const updated = await db.query(
      `UPDATE inquiries SET status='cancelled', decision_reason='Withdrawn by buyer', updated_at=now()
       WHERE id=$1 AND status='pending' RETURNING id, status`,
      [id]
    );
    if (!updated.rows.length) throw bad(409, 'Inquiry cannot be cancelled in its current state.');

    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: inquiry.buyer_id,
      entityType: 'inquiry',
      entityId: id,
      action: 'cancelled',
      details: 'Buyer withdrew inquiry.',
    });
    return updated.rows[0];
  });

  app.post('/v1/inquiries/:id/accept', async (req, reply) => {
    const user = await authenticate(req, options.demo);
    const { id } = idParam.parse(req.params);

    return withIdempotency(db, req, reply, user, `POST:/v1/inquiries/${id}/accept`, async () => {
      const inquiry = (
        await db.query(
          `SELECT i.*, l.organisation_id AS seller_id, l.site_id, l.category_slug, l.price_per_kg
           FROM inquiries i JOIN lots l ON l.id = i.lot_id
           WHERE i.id=$1`,
          [id]
        )
      ).rows[0];
      if (!inquiry) throw bad(404, 'Inquiry not found.');

      const mem = await requireMembership(db, user, inquiry.seller_id, ['owner', 'operator']);
      await requireOrgNotSuspended(db, inquiry.seller_id, true);
      await requireOrgNotSuspended(db, inquiry.buyer_id, true);
      await requireSiteAccess(db, user, inquiry.seller_id, mem.role, inquiry.site_id);

      const qtyKg = Number(inquiry.quantity_kg);
      const orderId = randomUUID();
      const conn = await db.connect();

      try {
        await conn.query('BEGIN');
        const reserved = await conn.query(
          `UPDATE lots
           SET available_kg = available_kg - $2,
               status = CASE WHEN available_kg = $2 THEN 'reserved' ELSE 'published' END,
               version = version + 1,
               updated_at = now()
           WHERE id=$1 AND status='published' AND available_kg >= $2
           RETURNING id, available_kg, status`,
          [inquiry.lot_id, qtyKg]
        );
        if (!reserved.rows.length) {
          throw bad(409, 'Lot already reserved or quantity unavailable.', 'INSUFFICIENT_QUANTITY');
        }

        const accepted = await conn.query(
          `UPDATE inquiries SET status='accepted', updated_at=now()
           WHERE id=$1 AND status='pending' RETURNING id`,
          [id]
        );
        if (!accepted.rows.length) {
          throw bad(409, 'Inquiry has already been processed.');
        }

        await conn.query(
          `INSERT INTO orders (
            id, inquiry_id, lot_id, seller_id, buyer_id, site_id, quantity_kg, unit_price_inr, status, checks_status
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'pending_checks','pending')`,
          [
            orderId,
            id,
            inquiry.lot_id,
            inquiry.seller_id,
            inquiry.buyer_id,
            inquiry.site_id,
            qtyKg,
            inquiry.price_per_kg ?? null,
          ]
        );

        await conn.query(
          `INSERT INTO order_events (id, order_id, actor_id, event_type, quantity_kg, note)
           VALUES ($1, $2, $3, 'order_created', $4, $5)`,
          [
            randomUUID(),
            orderId,
            user.id,
            qtyKg,
            `Reserved ${qtyKg} kg from lot; awaiting documentation gate check.`,
          ]
        );

        await recordLedgerEvent(conn, {
          organisationId: inquiry.seller_id,
          siteId: inquiry.site_id,
          streamKey: inquiry.category_slug,
          categorySlug: inquiry.category_slug,
          lotId: inquiry.lot_id,
          orderId,
          eventType: 'allocated',
          measurementBasis: 'self_reported',
          submittedQuantity: Number(inquiry.submitted_quantity ?? qtyKg),
          submittedUnit: (inquiry.submitted_unit as 'kg' | 'tonnes') ?? 'kg',
          quantityKg: qtyKg,
          actorId: user.id,
          note: `Allocated ${qtyKg} kg to order ${orderId.slice(0, 8)} pending checks.`,
        });

        await conn.query('COMMIT');
      } catch (error) {
        await conn.query('ROLLBACK');
        throw error;
      } finally {
        conn.release();
      }

      await enqueueOutbox(db, 'order.created', 'order', orderId, {
        lotId: inquiry.lot_id,
        sellerId: inquiry.seller_id,
        buyerId: inquiry.buyer_id,
        quantityKg: qtyKg,
      });
      await recordAudit(db, {
        requestId: req.id,
        actor: user,
        organisationId: inquiry.seller_id,
        entityType: 'order',
        entityId: orderId,
        action: 'created',
        details: `Allocated ${qtyKg} kg; documentation check pending`,
      });

      return { body: { id: orderId, status: 'pending_checks', quantityKg: qtyKg, quantityUnit: 'kg' } };
    });
  });

  app.get('/v1/orders', async (req) => {
    const user = await authenticate(req, options.demo);
    const q = z.object({ organisationId: z.string().min(1) }).parse(req.query);
    await requireMembership(db, user, q.organisationId);

    const rows = (
      await db.query(
        `SELECT o.*, l.material, l.category_slug, s.name AS site_name, s.city, s.state,
                sel.name AS seller_name, buy.name AS buyer_name
         FROM orders o
         JOIN lots l ON l.id = o.lot_id
         JOIN sites s ON s.id = o.site_id
         JOIN organisations sel ON sel.id = o.seller_id
         JOIN organisations buy ON buy.id = o.buyer_id
         WHERE o.seller_id=$1 OR o.buyer_id=$1
         ORDER BY o.created_at DESC LIMIT 100`,
        [q.organisationId]
      )
    ).rows;

    const items = await Promise.all(
      rows.map(async (row: Record<string, any>) => {
        const viewerRole = row.seller_id === q.organisationId ? 'seller' : 'buyer';
        const events = (
          await db.query(
            `SELECT id, actor_id AS "actorId", event_type AS "eventType", quantity_kg AS "quantityKg",
                    note, created_at AS "createdAt"
             FROM order_events WHERE order_id=$1 ORDER BY created_at ASC`,
            [row.id]
          )
        ).rows;
        const handoffs = (
          await db.query(
            `SELECT id, stage, recorded_weight_kg AS "recordedWeightKg", submitted_quantity AS "submittedQuantity",
                    submitted_unit AS "submittedUnit", vehicle_ref AS "vehicleRef", challan_ref AS "challanRef",
                    notes, created_at AS "createdAt"
             FROM handoffs WHERE order_id=$1 ORDER BY created_at ASC`,
            [row.id]
          )
        ).rows;
        const disputes = (
          await db.query(
            `SELECT id, reason_code AS "reasonCode", claimed_weight_kg AS "claimedWeightKg",
                    description, status, resolution_note AS "resolutionNote", created_at AS "createdAt"
             FROM disputes WHERE order_id=$1 ORDER BY created_at DESC`,
            [row.id]
          )
        ).rows;

        return {
          ...row,
          quantity_kg: Number(row.quantity_kg),
          picked_up_kg: Number(row.picked_up_kg ?? 0),
          delivered_kg: Number(row.delivered_kg ?? 0),
          accepted_kg: Number(row.accepted_kg ?? 0),
          unit_price_inr: row.unit_price_inr == null ? null : Number(row.unit_price_inr),
          estimatedValueInr:
            row.unit_price_inr == null
              ? null
              : Math.round(Number(row.quantity_kg) * Number(row.unit_price_inr)),
          quantityUnit: 'kg',
          currency: 'INR',
          viewerRole,
          nextActionLabel: resolveNextActionLabel(row.status as OrderStatus, viewerRole),
          permittedActions: getOrderPermittedActions(row.status as OrderStatus, viewerRole),
          events,
          handoffs,
          disputes,
        };
      })
    );

    return { items };
  });

  app.get('/v1/orders/:id', async (req) => {
    const user = await authenticate(req, options.demo);
    const { id } = idParam.parse(req.params);
    const row = (
      await db.query(
        `SELECT o.*, l.material, l.category_slug, s.name AS site_name, s.city, s.state,
                sel.name AS seller_name, buy.name AS buyer_name
         FROM orders o
         JOIN lots l ON l.id = o.lot_id
         JOIN sites s ON s.id = o.site_id
         JOIN organisations sel ON sel.id = o.seller_id
         JOIN organisations buy ON buy.id = o.buyer_id
         WHERE o.id=$1`,
        [id]
      )
    ).rows[0];
    if (!row) throw bad(404, 'Order not found.');

    const reviewer = await isPlatformReviewer(db, user, options.demo);
    let viewerRole: 'seller' | 'buyer' | 'reviewer' | 'other' = reviewer ? 'reviewer' : 'other';
    if (!reviewer) {
      try {
        await requireMembership(db, user, row.seller_id);
        viewerRole = 'seller';
      } catch {
        await requireMembership(db, user, row.buyer_id);
        viewerRole = 'buyer';
      }
    }

    const events = (
      await db.query(
        `SELECT id, actor_id AS "actorId", event_type AS "eventType", quantity_kg AS "quantityKg", note, created_at AS "createdAt"
         FROM order_events WHERE order_id=$1 ORDER BY created_at ASC`,
        [id]
      )
    ).rows;
    const handoffs = (
      await db.query(
        `SELECT id, stage, recorded_weight_kg AS "recordedWeightKg", submitted_quantity AS "submittedQuantity",
                submitted_unit AS "submittedUnit", vehicle_ref AS "vehicleRef", challan_ref AS "challanRef",
                notes, created_at AS "createdAt"
         FROM handoffs WHERE order_id=$1 ORDER BY created_at ASC`,
        [id]
      )
    ).rows;
    const disputes = (
      await db.query(
        `SELECT id, reason_code AS "reasonCode", claimed_weight_kg AS "claimedWeightKg",
                description, status, resolution_note AS "resolutionNote", created_at AS "createdAt"
         FROM disputes WHERE order_id=$1 ORDER BY created_at DESC`,
        [id]
      )
    ).rows;

    return {
      ...row,
      quantity_kg: Number(row.quantity_kg),
      picked_up_kg: Number(row.picked_up_kg ?? 0),
      delivered_kg: Number(row.delivered_kg ?? 0),
      accepted_kg: Number(row.accepted_kg ?? 0),
      unit_price_inr: row.unit_price_inr == null ? null : Number(row.unit_price_inr),
      estimatedValueInr:
        row.unit_price_inr == null
          ? null
          : Math.round(Number(row.quantity_kg) * Number(row.unit_price_inr)),
      quantityUnit: 'kg',
      currency: 'INR',
      viewerRole,
      nextActionLabel: resolveNextActionLabel(row.status as OrderStatus, viewerRole),
      permittedActions: getOrderPermittedActions(row.status as OrderStatus, viewerRole),
      events,
      handoffs,
      disputes,
    };
  });

  app.get('/v1/orders/:id/bill', async (req) => {
    const user = await authenticate(req, options.demo);
    const { id } = idParam.parse(req.params);
    const row = (
      await db.query(
        `SELECT o.*, l.material, l.category_slug, c.label AS category_label, l.condition,
                s.name AS site_name, s.city AS site_city, s.state AS site_state, s.industrial_area,
                sel.name AS seller_name, sel.city AS seller_city, sel.state AS seller_state, sel.registration_ref AS seller_reg,
                buy.name AS buyer_name, buy.city AS buyer_city, buy.state AS buyer_state, buy.registration_ref AS buyer_reg
         FROM orders o
         JOIN lots l ON l.id = o.lot_id
         LEFT JOIN material_categories c ON c.slug = l.category_slug
         JOIN sites s ON s.id = o.site_id
         JOIN organisations sel ON sel.id = o.seller_id
         JOIN organisations buy ON buy.id = o.buyer_id
         WHERE o.id=$1`,
        [id]
      )
    ).rows[0];
    if (!row) throw bad(404, 'Order not found.');

    const reviewer = await isPlatformReviewer(db, user, options.demo);
    if (!reviewer) {
      try {
        await requireMembership(db, user, row.seller_id);
      } catch {
        await requireMembership(db, user, row.buyer_id);
      }
    }

    const handoffs = (
      await db.query(
        `SELECT stage, recorded_weight_kg AS "recordedWeightKg", vehicle_ref AS "vehicleRef", challan_ref AS "challanRef"
         FROM handoffs WHERE order_id=$1 ORDER BY created_at DESC`,
        [id]
      )
    ).rows as { stage: string; recordedWeightKg: number; vehicleRef: string | null; challanRef: string | null }[];

    const acceptedKg = Number(row.accepted_kg ?? 0);
    const deliveredKg = Number(row.delivered_kg ?? 0);
    const pickedUpKg = Number(row.picked_up_kg ?? 0);
    const reservedKg = Number(row.quantity_kg);

    const billableKg =
      acceptedKg > 0 ? acceptedKg : deliveredKg > 0 ? deliveredKg : pickedUpKg > 0 ? pickedUpKg : reservedKg;
    const weightBasis =
      acceptedKg > 0
        ? 'Buyer accepted weight'
        : deliveredKg > 0
          ? 'Delivered weight'
          : pickedUpKg > 0
            ? 'Gate pickup weight'
            : 'Booked order weight';

    const unitPriceInr = row.unit_price_inr == null ? null : Number(row.unit_price_inr);
    const subtotalInr = unitPriceInr == null ? null : Math.round(billableKg * unitPriceInr);
    const latestVehicle = handoffs.find((h) => h.vehicleRef)?.vehicleRef ?? null;
    const latestChallan = handoffs.find((h) => h.challanRef)?.challanRef ?? null;

    return {
      billNumber: `MV-BILL-${String(row.id).slice(0, 8).toUpperCase()}`,
      orderId: row.id,
      orderStatus: row.status,
      issuedAt: new Date().toISOString(),
      createdAt: row.created_at,
      material: row.material,
      categoryLabel: row.category_label ?? row.category_slug,
      condition: row.condition,
      reservedKg,
      pickedUpKg,
      deliveredKg,
      acceptedKg,
      billableKg,
      weightBasis,
      unitPriceInr,
      subtotalInr,
      currency: 'INR',
      dispatch: {
        vehicleRef: latestVehicle,
        challanRef: latestChallan,
      },
      seller: {
        id: row.seller_id,
        name: row.seller_name,
        city: row.seller_city,
        state: row.seller_state,
        registrationRef: row.seller_reg,
        siteName: row.site_name,
        industrialArea: row.industrial_area,
      },
      buyer: {
        id: row.buyer_id,
        name: row.buyer_name,
        city: row.buyer_city,
        state: row.buyer_state,
        registrationRef: row.buyer_reg,
      },
      notice:
        'Indicative Order Bill & Dispatch Slip (Demo Pilot). Generate statutory GST Tax Invoice & e-Way Bill externally before commercial dispatch.',
    };
  });

  app.post('/v1/orders/:id/events', async (req, reply) => {
    const user = await authenticate(req, options.demo);
    const { id } = idParam.parse(req.params);
    const parsed = orderEventBody.parse(req.body);
    const resolvedNote = resolveOrderEventNote(parsed.event, parsed.note);
    const b = { ...parsed, note: resolvedNote };

    return withIdempotency(db, req, reply, user, `POST:/v1/orders/${id}/events:${b.event}`, async () => {
      const order = (
        await db.query(
          `SELECT o.*, l.category_slug FROM orders o JOIN lots l ON l.id = o.lot_id WHERE o.id=$1`,
          [id]
        )
      ).rows[0];
      if (!order) throw bad(404, 'Order not found.');

      if (b.event === 'checks_approved' && !options.demo) {
        throw bad(501, 'Live document verification must be configured first.');
      }

      const allowedFrom: Record<string, { from: OrderStatus[]; to: OrderStatus }> = {
        checks_approved: { from: ['pending_checks'], to: 'ready_for_pickup' },
        picked_up: { from: ['ready_for_pickup'], to: 'in_transit' },
        delivered: { from: ['in_transit'], to: 'delivered' },
        accepted: { from: ['delivered'], to: 'closed' },
        disputed: { from: ['delivered', 'in_transit'], to: 'disputed' },
        dispute_resolved_accepted: { from: ['disputed'], to: 'closed' },
        dispute_resolved_cancelled: { from: ['disputed'], to: 'cancelled' },
        cancelled: { from: ['pending_checks', 'ready_for_pickup'], to: 'cancelled' },
      };

      const transition = allowedFrom[b.event];
      if (!transition.from.includes(order.status)) {
        throw bad(409, 'Order is not in the required state.');
      }

      if (
        b.event === 'checks_approved' ||
        b.event === 'dispute_resolved_accepted' ||
        b.event === 'dispute_resolved_cancelled'
      ) {
        await requireReviewer(db, user, options.demo);
      } else if (b.event === 'picked_up' || b.event === 'delivered') {
        const mem = await requireMembership(db, user, order.seller_id, ['owner', 'operator']);
        await requireOrgNotSuspended(db, order.seller_id, false);
        await requireSiteAccess(db, user, order.seller_id, mem.role, order.site_id);
      } else if (b.event === 'accepted' || b.event === 'disputed') {
        await requireMembership(db, user, order.buyer_id, ['buyer', 'owner']);
      } else if (b.event === 'cancelled') {
        try {
          const mem = await requireMembership(db, user, order.seller_id, ['owner', 'operator']);
          await requireSiteAccess(db, user, order.seller_id, mem.role, order.site_id);
        } catch {
          await requireMembership(db, user, order.buyer_id, ['buyer', 'owner']);
        }
      }

      if (b.event === 'checks_approved' || b.event === 'picked_up') {
        await checkOrderEvidenceGate(db, order.lot_id, id, options.demo);
      }
      if (b.event === 'picked_up' && !['approved_demo', 'approved_verified'].includes(order.checks_status)) {
        throw bad(409, 'Documentation gate must be approved before pickup.');
      }

      const reservedQty = Number(order.quantity_kg);
      const effectiveQty = b.quantity !== undefined ? normaliseQuantityKg(b.quantity, b.unit) : null;
      if (effectiveQty !== null && effectiveQty > reservedQty) {
        throw bad(
          400,
          `Recorded quantity (${effectiveQty} kg) cannot exceed reserved order quantity (${reservedQty} kg).`
        );
      }

      const conn = await db.connect();
      try {
        await conn.query('BEGIN');

        if (b.event === 'checks_approved') {
          const updated = await conn.query(
            `UPDATE orders
             SET status='ready_for_pickup', checks_status=$1, checks_note=$2, version=version+1, updated_at=now()
             WHERE id=$3 AND status='pending_checks' RETURNING id`,
            [options.demo ? 'approved_demo' : 'approved_verified', b.note, id]
          );
          if (!updated.rows.length) throw bad(409, 'Order is not awaiting checks.');
          await conn.query(
            `INSERT INTO reviews (id, entity_type, entity_id, reviewer_id, decision, reason, is_illustrative_demo)
             VALUES ($1, 'order_checks', $2, $3, 'approved', $4, $5)`,
            [randomUUID(), id, user.id, b.note, options.demo]
          );
        } else if (b.event === 'picked_up') {
          const pickupKg = effectiveQty ?? reservedQty;
          const updated = await conn.query(
            `UPDATE orders
             SET status='in_transit', picked_up_kg=$1, version=version+1, updated_at=now()
             WHERE id=$2 AND status='ready_for_pickup' RETURNING id`,
            [pickupKg, id]
          );
          if (!updated.rows.length) throw bad(409, 'Order is not ready for pickup.');

          await conn.query(
            `INSERT INTO handoffs (id, order_id, recorded_by, stage, submitted_quantity, submitted_unit, recorded_weight_kg, vehicle_ref, challan_ref, notes)
             VALUES ($1,$2,$3,'pickup',$4,$5,$6,$7,$8,$9)`,
            [
              randomUUID(),
              id,
              user.id,
              b.quantity ?? pickupKg,
              b.unit,
              pickupKg,
              b.vehicleRef ?? null,
              b.challanRef ?? null,
              b.note,
            ]
          );

          await recordLedgerEvent(conn, {
            organisationId: order.seller_id,
            siteId: order.site_id,
            streamKey: order.category_slug,
            categorySlug: order.category_slug,
            lotId: order.lot_id,
            orderId: id,
            eventType: 'picked_up',
            measurementBasis: b.challanRef ? 'evidenced' : 'self_reported',
            submittedQuantity: b.quantity ?? pickupKg,
            submittedUnit: b.unit,
            quantityKg: pickupKg,
            actorId: user.id,
            note:
              pickupKg < reservedQty
                ? `Partial pickup recorded (${pickupKg} kg of ${reservedQty} kg reserved). ${b.note}`
                : `Pickup recorded (${pickupKg} kg). ${b.note}`,
          });
        } else if (b.event === 'delivered') {
          const defaultDeliv = Number(order.picked_up_kg) > 0 ? Number(order.picked_up_kg) : reservedQty;
          const deliveredKg = effectiveQty ?? defaultDeliv;
          const updated = await conn.query(
            `UPDATE orders
             SET status='delivered', delivered_kg=$1, version=version+1, updated_at=now()
             WHERE id=$2 AND status='in_transit' RETURNING id`,
            [deliveredKg, id]
          );
          if (!updated.rows.length) throw bad(409, 'Order is not in transit.');

          await conn.query(
            `INSERT INTO handoffs (id, order_id, recorded_by, stage, submitted_quantity, submitted_unit, recorded_weight_kg, vehicle_ref, challan_ref, notes)
             VALUES ($1,$2,$3,'delivery',$4,$5,$6,$7,$8,$9)`,
            [
              randomUUID(),
              id,
              user.id,
              b.quantity ?? deliveredKg,
              b.unit,
              deliveredKg,
              b.vehicleRef ?? null,
              b.challanRef ?? null,
              b.note,
            ]
          );

          await recordLedgerEvent(conn, {
            organisationId: order.seller_id,
            siteId: order.site_id,
            streamKey: order.category_slug,
            categorySlug: order.category_slug,
            lotId: order.lot_id,
            orderId: id,
            eventType: 'delivered',
            measurementBasis: b.challanRef ? 'evidenced' : 'self_reported',
            submittedQuantity: b.quantity ?? deliveredKg,
            submittedUnit: b.unit,
            quantityKg: deliveredKg,
            actorId: user.id,
            note: `Delivery recorded (${deliveredKg} kg). Pickup/delivery does not prove final recycling. ${b.note}`,
          });
        } else if (b.event === 'accepted') {
          const defaultAcc =
            Number(order.delivered_kg) > 0
              ? Number(order.delivered_kg)
              : Number(order.picked_up_kg) > 0
                ? Number(order.picked_up_kg)
                : reservedQty;
          const acceptedKg = effectiveQty ?? defaultAcc;
          const updated = await conn.query(
            `UPDATE orders
             SET status='closed', accepted_kg=$1, version=version+1, updated_at=now()
             WHERE id=$2 AND status='delivered' RETURNING id`,
            [acceptedKg, id]
          );
          if (!updated.rows.length) throw bad(409, 'Order is not awaiting buyer acceptance.');

          await recordLedgerEvent(conn, {
            organisationId: order.seller_id,
            siteId: order.site_id,
            streamKey: order.category_slug,
            categorySlug: order.category_slug,
            lotId: order.lot_id,
            orderId: id,
            eventType: 'accepted',
            measurementBasis: 'evidenced',
            submittedQuantity: b.quantity ?? acceptedKg,
            submittedUnit: b.unit,
            quantityKg: acceptedKg,
            actorId: user.id,
            note: `Buyer accepted ${acceptedKg} kg. ${b.note}`,
          });
        } else if (b.event === 'disputed') {
          const updated = await conn.query(
            `UPDATE orders SET status='disputed', version=version+1, updated_at=now()
             WHERE id=$1 AND status IN ('delivered', 'in_transit') RETURNING id`,
            [id]
          );
          if (!updated.rows.length) throw bad(409, 'Order cannot be disputed in its current state.');

          await conn.query(
            `INSERT INTO disputes (id, order_id, raised_by, reason_code, claimed_weight_kg, description)
             VALUES ($1,$2,$3,$4,$5,$6)`,
            [
              randomUUID(),
              id,
              user.id,
              b.reasonCode ?? 'weight_mismatch',
              b.claimedWeightKg ?? null,
              b.note,
            ]
          );
        } else if (b.event === 'dispute_resolved_accepted') {
          const resolvedKg = effectiveQty ?? (Number(order.delivered_kg) || reservedQty);
          const updated = await conn.query(
            `UPDATE orders SET status='closed', accepted_kg=$1, version=version+1, updated_at=now()
             WHERE id=$2 AND status='disputed' RETURNING id`,
            [resolvedKg, id]
          );
          if (!updated.rows.length) throw bad(409, 'Order is not disputed.');
          await conn.query(
            `UPDATE disputes SET status='resolved_accepted', resolution_note=$1, resolved_by=$2, resolved_at=now()
             WHERE order_id=$3 AND status='open'`,
            [b.note, user.id, id]
          );
          await recordLedgerEvent(conn, {
            organisationId: order.seller_id,
            siteId: order.site_id,
            streamKey: order.category_slug,
            categorySlug: order.category_slug,
            lotId: order.lot_id,
            orderId: id,
            eventType: 'accepted',
            measurementBasis: 'evidenced',
            submittedQuantity: resolvedKg,
            submittedUnit: 'kg',
            quantityKg: resolvedKg,
            actorId: user.id,
            note: `Dispute resolved and accepted (${resolvedKg} kg). ${b.note}`,
          });
        } else if (b.event === 'dispute_resolved_cancelled') {
          const rejectedKg = Number(order.delivered_kg) || Number(order.picked_up_kg) || reservedQty;
          const updated = await conn.query(
            `UPDATE orders SET status='cancelled', version=version+1, updated_at=now()
             WHERE id=$1 AND status='disputed' RETURNING id`,
            [id]
          );
          if (!updated.rows.length) throw bad(409, 'Order is not disputed.');
          await conn.query(
            `UPDATE disputes SET status='resolved_cancelled', resolution_note=$1, resolved_by=$2, resolved_at=now()
             WHERE order_id=$3 AND status='open'`,
            [b.note, user.id, id]
          );
          await recordLedgerEvent(conn, {
            organisationId: order.seller_id,
            siteId: order.site_id,
            streamKey: order.category_slug,
            categorySlug: order.category_slug,
            lotId: order.lot_id,
            orderId: id,
            eventType: 'rejected',
            measurementBasis: 'evidenced',
            submittedQuantity: rejectedKg,
            submittedUnit: 'kg',
            quantityKg: rejectedKg,
            actorId: user.id,
            note: `Dispute resolved as rejected/cancelled (${rejectedKg} kg). ${b.note}`,
          });
        } else if (b.event === 'cancelled') {
          const updated = await conn.query(
            `UPDATE orders SET status='cancelled', version=version+1, updated_at=now()
             WHERE id=$1 AND status IN ('pending_checks', 'ready_for_pickup') RETURNING id`,
            [id]
          );
          if (!updated.rows.length) throw bad(409, 'Order cannot be cancelled after pickup.');

          await conn.query(
            `UPDATE lots
             SET available_kg = available_kg + $2,
                 status = CASE WHEN status = 'reserved' THEN 'published' ELSE status END,
                 version = version + 1,
                 updated_at = now()
             WHERE id=$1`,
            [order.lot_id, roundKg(reservedQty)]
          );
        }

        await conn.query(
          `INSERT INTO order_events (id, order_id, actor_id, event_type, quantity_kg, note)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [randomUUID(), id, user.id, b.event, effectiveQty ?? reservedQty, b.note]
        );

        await conn.query('COMMIT');
      } catch (error) {
        await conn.query('ROLLBACK');
        throw error;
      } finally {
        conn.release();
      }

      await enqueueOutbox(db, `order.${b.event}`, 'order', id, {
        sellerId: order.seller_id,
        buyerId: order.buyer_id,
        status: transition.to,
      });
      await recordAudit(db, {
        requestId: req.id,
        actor: user,
        organisationId: order.seller_id,
        entityType: 'order',
        entityId: id,
        action: b.event,
        details: b.note,
      });

      return { body: { id, status: transition.to } };
    });
  });
}
