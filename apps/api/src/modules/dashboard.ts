import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Database } from '../db/index.js';
import { authenticate, isPlatformReviewer, requireMembership } from '../auth/policy.js';
import { roundKg } from './units.js';

type NextAction = {
  id: string;
  label: string;
  detail: string;
  href: string;
  count?: number;
};

export async function registerDashboardRoutes(
  app: FastifyInstance,
  db: Database,
  options: { demo: boolean }
): Promise<void> {
  app.get('/v1/dashboard', async (req) => {
    const user = await authenticate(req, options.demo);
    const q = z
      .object({ organisationId: z.string().optional() })
      .parse(req.query);

    const reviewer = await isPlatformReviewer(db, user, options.demo);

    const featuredRows = (
      await db.query(
        `SELECT l.id, l.material, l.category_slug AS "categorySlug", c.label AS "categoryLabel",
                l.available_kg AS "availableKg", l.quantity_kg AS "quantityKg",
                l.min_quantity_kg AS "minQuantityKg", l.price_per_kg AS "pricePerKg",
                l.condition, l.measurement_basis AS "measurementBasis",
                l.is_illustrative AS "isIllustrative",
                s.city, s.state
         FROM lots l
         JOIN organisations o ON o.id = l.organisation_id
         JOIN sites s ON s.id = l.site_id
         LEFT JOIN material_categories c ON c.slug = l.category_slug
         WHERE l.status = 'published' AND l.available_kg > 0 AND o.status = 'verified'
         ORDER BY l.created_at DESC
         LIMIT 6`
      )
    ).rows;

    const totalLiveRes = await db.query(
      `SELECT COUNT(*)::int AS total
       FROM lots l
       JOIN organisations o ON o.id = l.organisation_id
       WHERE l.status = 'published' AND l.available_kg > 0 AND o.status = 'verified'`
    );
    const liveLotsCount = Number(totalLiveRes.rows[0]?.total ?? 0);

    const featuredLots = featuredRows.map((r: Record<string, any>) => {
      const availableKg = Number(r.availableKg);
      const pricePerKg = r.pricePerKg == null ? null : Number(r.pricePerKg);
      return {
        ...r,
        availableKg,
        quantityKg: Number(r.quantityKg),
        minQuantityKg: Number(r.minQuantityKg ?? 1),
        pricePerKg,
        totalValueInr: pricePerKg == null ? null : Math.round(availableKg * pricePerKg),
        currency: 'INR',
      };
    });

    const nextActions: NextAction[] = [];

    if (reviewer) {
      const [lotsQ, ordersQ, orgsQ, disputesQ, eprQ] = await Promise.all([
        db.query(`SELECT COUNT(*)::int AS c FROM lots WHERE status='submitted'`),
        db.query(`SELECT COUNT(*)::int AS c FROM orders WHERE status='pending_checks'`),
        db.query(`SELECT COUNT(*)::int AS c FROM organisations WHERE status IN ('pending', 'unverified', 'needs_changes')`),
        db.query(`SELECT COUNT(*)::int AS c FROM disputes WHERE status='open'`),
        db.query(`SELECT COUNT(*)::int AS c FROM epr_assessments WHERE status IN ('needs_expert_review', 'possibly_applicable')`),
      ]);
      const reviewQueueTotal =
        Number(lotsQ.rows[0]?.c ?? 0) +
        Number(ordersQ.rows[0]?.c ?? 0) +
        Number(orgsQ.rows[0]?.c ?? 0) +
        Number(disputesQ.rows[0]?.c ?? 0) +
        Number(eprQ.rows[0]?.c ?? 0);

      if (reviewQueueTotal > 0) {
        nextActions.push({
          id: 'review-queue',
          label: `Review ${reviewQueueTotal} pending item${reviewQueueTotal === 1 ? '' : 's'}`,
          detail: 'Approve lots, gate checks, companies, disputes, or EPR requests.',
          href: '/review',
          count: reviewQueueTotal,
        });
      }

      return {
        role: 'reviewer',
        marketSummary: {
          liveLotsCount,
          cities: ['Jaipur', 'Bhiwadi', 'Jodhpur'],
          featuredLots,
        },
        workspaceSummary: null,
        reviewQueueTotal,
        nextActions,
      };
    }

    let orgSummary: {
      organisationId: string;
      myLotsCount: number;
      draftCount: number;
      pendingInquiriesCount: number;
      activeOrdersCount: number;
      closedExchangeKg: number;
    } | null = null;

    if (q.organisationId) {
      try {
        const mem = await requireMembership(db, user, q.organisationId);
        const [lotsRes, draftsRes, inqRes, ordersRes, closedRes] = await Promise.all([
          db.query(`SELECT COUNT(*)::int AS c FROM lots WHERE organisation_id=$1`, [q.organisationId]),
          db.query(`SELECT COUNT(*)::int AS c FROM lots WHERE organisation_id=$1 AND status IN ('draft', 'needs_changes')`, [q.organisationId]),
          db.query(
            `SELECT COUNT(*)::int AS c
             FROM inquiries i JOIN lots l ON l.id = i.lot_id
             WHERE i.status='pending' AND (i.buyer_id=$1 OR l.organisation_id=$1)`,
            [q.organisationId]
          ),
          db.query(
            `SELECT COUNT(*)::int AS c FROM orders
             WHERE (seller_id=$1 OR buyer_id=$1) AND status NOT IN ('closed', 'cancelled')`,
            [q.organisationId]
          ),
          db.query(
            `SELECT quantity_kg, accepted_kg FROM orders WHERE seller_id=$1 AND status='closed'`,
            [q.organisationId]
          ),
        ]);

        const closedExchangeKg = roundKg(
          closedRes.rows.reduce(
            (sum: number, r: Record<string, any>) =>
              sum + Number(Number(r.accepted_kg) > 0 ? r.accepted_kg : r.quantity_kg),
            0
          )
        );

        const pendingInquiriesCount = Number(inqRes.rows[0]?.c ?? 0);
        const activeOrdersCount = Number(ordersRes.rows[0]?.c ?? 0);
        const draftCount = Number(draftsRes.rows[0]?.c ?? 0);

        orgSummary = {
          organisationId: q.organisationId,
          myLotsCount: Number(lotsRes.rows[0]?.c ?? 0),
          draftCount,
          pendingInquiriesCount,
          activeOrdersCount,
          closedExchangeKg,
        };

        if (pendingInquiriesCount > 0) {
          nextActions.push({
            id: 'pending-inquiries',
            label: `${pendingInquiriesCount} buyer request${pendingInquiriesCount === 1 ? '' : 's'} waiting`,
            detail: 'Review and lock pickup quantities.',
            href: '/activity',
            count: pendingInquiriesCount,
          });
        }
        if (activeOrdersCount > 0) {
          nextActions.push({
            id: 'active-orders',
            label: `${activeOrdersCount} active order${activeOrdersCount === 1 ? '' : 's'} in motion`,
            detail: 'Update dispatch, truck weight, or confirm receipt.',
            href: '/activity',
            count: activeOrdersCount,
          });
        }
        if ((mem.role === 'owner' || mem.role === 'operator') && draftCount > 0) {
          nextActions.push({
            id: 'draft-lots',
            label: `${draftCount} draft lot${draftCount === 1 ? '' : 's'} to submit`,
            detail: 'Finish and submit for buyer discovery.',
            href: '/workspace',
            count: draftCount,
          });
        }
      } catch {
        orgSummary = null;
      }
    }

    if (!nextActions.length && liveLotsCount > 0) {
      nextActions.push({
        id: 'browse-market',
        label: `${liveLotsCount} verified lot${liveLotsCount === 1 ? '' : 's'} ready to buy`,
        detail: 'Check rate per kg and book material for pickup.',
        href: '/market',
        count: liveLotsCount,
      });
    }

    return {
      role: 'member',
      marketSummary: {
        liveLotsCount,
        cities: ['Jaipur', 'Bhiwadi', 'Jodhpur'],
        featuredLots,
      },
      workspaceSummary: orgSummary,
      reviewQueueTotal: 0,
      nextActions,
    };
  });
}
