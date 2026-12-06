import { randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { z, ZodError } from 'zod';
import type { Database } from './db.js';
import { authenticate, type Actor } from './auth.js';

const bad = (code: number, message: string) => Object.assign(new Error(message), { statusCode: code });
const idParam = z.object({ id: z.string().min(1) });
const orgBody = z.object({ name: z.string().trim().min(2).max(150) });
const siteBody = z.object({ organisationId: z.string(), name: z.string().min(2), city: z.string().min(2), state: z.string().min(2) });
const lotBody = z.object({ organisationId: z.string(), siteId: z.string(), material: z.string().trim().min(2).max(100), description: z.string().trim().min(20).max(2000), quantityKg: z.number().positive().max(10000000), pricePerKg: z.number().nonnegative().max(1000000).nullable().optional(), condition: z.string().min(2).max(250) });
const inquiryBody = z.object({ buyerId: z.string(), quantityKg: z.number().positive(), message: z.string().trim().min(10).max(1000) });
const reviewBody = z.object({ decision: z.enum(['published', 'needs_changes']), reason: z.string().trim().min(8) });
const orderEventBody = z.object({ event: z.enum(['checks_approved', 'picked_up', 'delivered', 'accepted', 'disputed']), note: z.string().trim().min(8) });
const eprBody = z.object({ organisationId: z.string(), wasteStream: z.string().min(3), legalRole: z.string().min(3), financialYear: z.string().regex(/^20\d\d-\d\d$/) });

function shapeLot(row: Record<string, any>) {
  return { id: row.id, organisationId: row.organisation_id, siteId: row.site_id, material: row.material, description: row.description, quantityKg: Number(row.quantity_kg), availableKg: Number(row.available_kg), pricePerKg: row.price_per_kg == null ? null : Number(row.price_per_kg), condition: row.condition, status: row.status, createdAt: row.created_at };
}

export async function buildApp(db: Database, options: { demo: boolean }) {
  const app = Fastify({ logger: false });
  await app.register(cors, { origin: options.demo ? true : (process.env.WEB_ORIGIN || false) });
  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ code: 'BAD_INPUT', message: err.issues.map(x => x.message).join('; ') });
    const apiError = err as Error & { statusCode?: number };
    const status = apiError.statusCode || 500;
    return reply.code(status).send({ code: status === 500 ? 'SERVER_ERROR' : 'REQUEST_ERROR', message: status === 500 ? 'Unexpected server error.' : apiError.message });
  });
  app.get('/health', async () => ({ ok: true, demo: options.demo }));

  const actor = (req: any) => authenticate(req, options.demo);
  const membership = async (user: Actor, orgId: string, roles?: string[]) => {
    const result = await db.query('SELECT role FROM memberships WHERE actor_id=$1 AND organisation_id=$2', [user.id, orgId]);
    const record = result.rows[0] as { role: string } | undefined;
    if (!record || (roles && !roles.includes(record.role))) throw bad(403, 'Not permitted for this organisation.');
    return record;
  };
  const requireReviewer = async (user: Actor) => {
    if (options.demo && user.id === 'demo-reviewer') return;
    const result = await db.query('SELECT actor_id FROM platform_reviewers WHERE actor_id=$1 AND active=true', [user.id]);
    if (!result.rows.length) throw bad(403, 'Reviewer permission required.');
  };
  const audit = async (user: Actor, orgId: string | null, type: string, entityId: string, action: string, details: string) => {
    await db.query('INSERT INTO audit_events (id,actor_id,organisation_id,entity_type,entity_id,action,details) VALUES ($1,$2,$3,$4,$5,$6,$7)', [randomUUID(), user.id, orgId, type, entityId, action, details]);
  };

  app.get('/v1/me', async req => {
    const user = await actor(req);
    const organisations = user.id === 'demo-reviewer' ? [] : (await db.query('SELECT o.id,o.name,o.status,m.role FROM organisations o JOIN memberships m ON m.organisation_id=o.id WHERE m.actor_id=$1', [user.id])).rows;
    return { actorId: user.id, organisations, demo: options.demo };
  });
  app.post('/v1/organisations', async req => {
    const user = await actor(req);
    const body = orgBody.parse(req.body);
    const id = randomUUID();
    const conn = await db.connect();
    try {
      await conn.query('BEGIN');
      await conn.query('INSERT INTO organisations (id,name) VALUES ($1,$2)', [id, body.name]);
      await conn.query('INSERT INTO memberships (actor_id,organisation_id,role) VALUES ($1,$2,$3)', [user.id,id,'owner']);
      await conn.query('COMMIT');
    } catch (error) { await conn.query('ROLLBACK'); throw error; } finally { conn.release(); }
    await audit(user, id, 'organisation', id, 'created', body.name);
    return { id, name: body.name, status: 'pending' };
  });
  app.get('/v1/sites', async req => {
    const user = await actor(req);
    const q = z.object({ organisationId: z.string() }).parse(req.query);
    await membership(user, q.organisationId);
    return { items: (await db.query('SELECT id,organisation_id AS "organisationId",name,city,state FROM sites WHERE organisation_id=$1 ORDER BY name', [q.organisationId])).rows };
  });
  app.post('/v1/sites', async req => {
    const user = await actor(req); const b = siteBody.parse(req.body);
    await membership(user, b.organisationId, ['owner','operator']);
    const id = randomUUID();
    await db.query('INSERT INTO sites (id,organisation_id,name,city,state) VALUES ($1,$2,$3,$4,$5)', [id,b.organisationId,b.name,b.city,b.state]);
    await audit(user,b.organisationId,'site',id,'created',b.name);
    return { id, ...b };
  });
  app.get('/v1/lots', async req => {
    const user = await actor(req);
    const q = z.object({ organisationId: z.string().optional(), material: z.string().optional() }).parse(req.query);
    if (q.organisationId) await membership(user,q.organisationId);
    const result = q.organisationId
      ? await db.query('SELECT * FROM lots WHERE organisation_id=$1 ORDER BY created_at DESC LIMIT 100',[q.organisationId])
      : await db.query("SELECT * FROM lots WHERE status='published' AND ($1::text IS NULL OR lower(material) LIKE lower($1)) ORDER BY created_at DESC LIMIT 100", [q.material ? `%${q.material}%` : null]);
    return { items: result.rows.map(shapeLot) };
  });
  app.get('/v1/lots/:id', async req => {
    const user = await actor(req); const { id } = idParam.parse(req.params);
    const r = await db.query('SELECT * FROM lots WHERE id=$1',[id]);
    const lot = r.rows[0]; if (!lot) throw bad(404,'Lot not found.');
    if (lot.status !== 'published') await membership(user,lot.organisation_id);
    return shapeLot(lot);
  });
  app.post('/v1/lots', async req => {
    const user = await actor(req); const b = lotBody.parse(req.body);
    await membership(user,b.organisationId,['owner','operator']);
    const site = await db.query('SELECT id FROM sites WHERE id=$1 AND organisation_id=$2',[b.siteId,b.organisationId]);
    if (!site.rows.length) throw bad(400,'Site does not belong to this organisation.');
    const id = randomUUID();
    await db.query('INSERT INTO lots (id,organisation_id,site_id,material,description,quantity_kg,available_kg,price_per_kg,condition) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',[id,b.organisationId,b.siteId,b.material,b.description,b.quantityKg,b.quantityKg,b.pricePerKg ?? null,b.condition]);
    await audit(user,b.organisationId,'lot',id,'draft_created',`Quantity: ${b.quantityKg} kg`);
    return { id, status: 'draft' };
  });
  app.post('/v1/lots/:id/submit', async req => {
    const user = await actor(req); const { id } = idParam.parse(req.params);
    const lot = (await db.query('SELECT organisation_id FROM lots WHERE id=$1',[id])).rows[0];
    if (!lot) throw bad(404,'Lot not found.'); await membership(user,lot.organisation_id,['owner','operator']);
    const r = await db.query("UPDATE lots SET status='submitted',version=version+1 WHERE id=$1 AND status IN ('draft','needs_changes') RETURNING id",[id]);
    if (!r.rows.length) throw bad(409,'Lot cannot be submitted from its current state.');
    await audit(user,lot.organisation_id,'lot',id,'submitted','Awaiting material and document review');
    return { id, status: 'submitted' };
  });
  app.post('/v1/lots/:id/review', async req => {
    const user = await actor(req); await requireReviewer(user);
    const { id } = idParam.parse(req.params); const b = reviewBody.parse(req.body);
    if (!options.demo && b.decision === 'published') throw bad(501, 'Live material classification and document review must be configured first.');
    const r = await db.query("UPDATE lots SET status=$1,version=version+1 WHERE id=$2 AND status='submitted' RETURNING organisation_id",[b.decision,id]);
    if (!r.rows.length) throw bad(409,'Lot is not awaiting review.');
    await audit(user,r.rows[0].organisation_id,'lot',id,b.decision,b.reason);
    return { id, status: b.decision };
  });
  app.get('/v1/review/queue', async req => {
    await requireReviewer(await actor(req));
    const lots = (await db.query("SELECT id,material,description,quantity_kg,organisation_id FROM lots WHERE status='submitted' ORDER BY created_at ASC LIMIT 100")).rows;
    const orders = (await db.query("SELECT o.id,o.quantity_kg,l.material FROM orders o JOIN lots l ON l.id=o.lot_id WHERE o.status='pending_checks' ORDER BY o.created_at ASC LIMIT 100")).rows;
    return { lots, orders };
  });
  app.post('/v1/lots/:id/inquiries', async req => {
    const user = await actor(req); const { id: lotId } = idParam.parse(req.params); const b = inquiryBody.parse(req.body);
    await membership(user,b.buyerId,['buyer','owner']);
    const lot = (await db.query("SELECT organisation_id,available_kg,status FROM lots WHERE id=$1",[lotId])).rows[0];
    if (!lot || lot.status !== 'published') throw bad(404,'Published lot not found.');
    if (lot.organisation_id === b.buyerId) throw bad(400,'Cannot inquire on your own lot.');
    if (b.quantityKg > Number(lot.available_kg)) throw bad(400,'Requested quantity exceeds available lot quantity.');
    const id=randomUUID();
    try { await db.query('INSERT INTO inquiries (id,lot_id,buyer_id,quantity_kg,message) VALUES ($1,$2,$3,$4,$5)',[id,lotId,b.buyerId,b.quantityKg,b.message]); }
    catch (error) { if ((error as { code?: string }).code === '23505') throw bad(409,'Inquiry already exists for this lot.'); throw error; }
    await audit(user,b.buyerId,'inquiry',id,'created',b.message);
    return { id, status:'pending' };
  });
  app.get('/v1/inquiries', async req => {
    const user=await actor(req); const q=z.object({ organisationId:z.string() }).parse(req.query);
    await membership(user,q.organisationId);
    return { items:(await db.query('SELECT i.*,l.material FROM inquiries i JOIN lots l ON l.id=i.lot_id WHERE i.buyer_id=$1 OR l.organisation_id=$1 ORDER BY i.created_at DESC LIMIT 100',[q.organisationId])).rows };
  });
  app.post('/v1/inquiries/:id/accept', async req => {
    const user=await actor(req); const { id }=idParam.parse(req.params);
    const inquiry=(await db.query('SELECT i.*,l.organisation_id AS seller_id FROM inquiries i JOIN lots l ON l.id=i.lot_id WHERE i.id=$1',[id])).rows[0];
    if (!inquiry) throw bad(404,'Inquiry not found.'); await membership(user,inquiry.seller_id,['owner','operator']);
    const conn=await db.connect(); const orderId=randomUUID();
    try {
      await conn.query('BEGIN');
      const reserved=await conn.query("UPDATE lots SET available_kg=available_kg-$2, status=CASE WHEN available_kg=$2 THEN 'reserved' ELSE 'published' END, version=version+1 WHERE id=$1 AND status='published' AND available_kg >= $2 RETURNING id",[inquiry.lot_id,inquiry.quantity_kg]);
      if (!reserved.rows.length) throw bad(409,'Lot already reserved or quantity unavailable.');
      const accepted=await conn.query("UPDATE inquiries SET status='accepted' WHERE id=$1 AND status='pending' RETURNING id",[id]);
      if (!accepted.rows.length) throw bad(409,'Inquiry has already been processed.');
      await conn.query('INSERT INTO orders (id,inquiry_id,lot_id,seller_id,buyer_id,quantity_kg) VALUES ($1,$2,$3,$4,$5,$6)',[orderId,id,inquiry.lot_id,inquiry.seller_id,inquiry.buyer_id,inquiry.quantity_kg]);
      await conn.query('COMMIT');
    } catch(error) { await conn.query('ROLLBACK'); throw error; } finally { conn.release(); }
    await audit(user,inquiry.seller_id,'order',orderId,'created','Documentation check pending');
    return { id:orderId,status:'pending_checks' };
  });
  app.get('/v1/orders', async req => {
    const user=await actor(req); const q=z.object({ organisationId:z.string() }).parse(req.query);
    await membership(user,q.organisationId);
    return {items:(await db.query('SELECT o.*,l.material FROM orders o JOIN lots l ON l.id=o.lot_id WHERE o.seller_id=$1 OR o.buyer_id=$1 ORDER BY o.created_at DESC LIMIT 100',[q.organisationId])).rows};
  });
  app.post('/v1/orders/:id/events', async req => {
    const user=await actor(req); const { id }=idParam.parse(req.params); const b=orderEventBody.parse(req.body);
    const order=(await db.query('SELECT * FROM orders WHERE id=$1',[id])).rows[0]; if (!order) throw bad(404,'Order not found.');
    const transitions: Record<string,{ from:string; to:string; party:'reviewer'|'seller'|'buyer'|'either' }> = {
      checks_approved:{from:'pending_checks',to:'ready_for_pickup',party:'reviewer'},
      picked_up:{from:'ready_for_pickup',to:'in_transit',party:'seller'},
      delivered:{from:'in_transit',to:'delivered',party:'seller'},
      accepted:{from:'delivered',to:'closed',party:'buyer'},
      disputed:{from:'delivered',to:'disputed',party:'buyer'}
    };
    if (!options.demo && b.event === 'checks_approved') throw bad(501, 'Live document verification must be configured first.');
    const t=transitions[b.event];
    if (t.party==='reviewer') await requireReviewer(user);
    else if(t.party==='seller') await membership(user,order.seller_id,['owner','operator']);
    else if(t.party==='buyer') await membership(user,order.buyer_id,['buyer','owner']);
    else { await membership(user,order.seller_id).catch(async()=>membership(user,order.buyer_id)); }
    const result=await db.query('UPDATE orders SET status=$1 WHERE id=$2 AND status=$3 RETURNING id',[t.to,id,t.from]);
    if(!result.rows.length) throw bad(409,'Order is not in the required state.');
    await audit(user,order.seller_id,'order',id,b.event,b.note);
    return {id,status:t.to};
  });
  app.get('/v1/ledger', async req => {
    const user=await actor(req); const q=z.object({organisationId:z.string()}).parse(req.query);
    await membership(user,q.organisationId);
    const lots=(await db.query('SELECT id,material,quantity_kg,status,created_at FROM lots WHERE organisation_id=$1 ORDER BY created_at DESC LIMIT 100',[q.organisationId])).rows;
    const orders=(await db.query("SELECT id,quantity_kg,status FROM orders WHERE seller_id=$1 AND status='closed'",[q.organisationId])).rows;
    return {items:lots.map(x=>({...x,quantity_kg:Number(x.quantity_kg),evidenceStatus:'self_reported'})),closedExchangeKg:orders.reduce((n,x)=>n+Number(x.quantity_kg),0),note:'Listed quantity is self-reported; closed exchanges are not proof of recycling.'};
  });
  app.get('/v1/epr/assessments', async req => {
    const user=await actor(req); const q=z.object({organisationId:z.string()}).parse(req.query);
    await membership(user,q.organisationId,['owner','compliance']);
    return {items:(await db.query('SELECT * FROM epr_assessments WHERE organisation_id=$1 ORDER BY created_at DESC',[q.organisationId])).rows};
  });
  app.post('/v1/epr/assessments', async req => {
    const user=await actor(req); const b=eprBody.parse(req.body);
    await membership(user,b.organisationId,['owner','compliance']); const id=randomUUID();
    await db.query('INSERT INTO epr_assessments (id,organisation_id,waste_stream,legal_role,financial_year) VALUES ($1,$2,$3,$4,$5)',[id,b.organisationId,b.wasteStream,b.legalRole,b.financialYear]);
    await audit(user,b.organisationId,'epr_assessment',id,'created','Requires qualified human review; no liability calculated');
    return {id,status:'needs_expert_review'};
  });
  return app;
}
