import type { Role } from './session';

// Browser-only, local demo transport. Real API calls remain the default in native builds.
type LotRecord = { id:string; organisationId:string; siteId:string; material:string; description:string; quantityKg:number; availableKg:number; pricePerKg:number|null; condition:string; status:string; createdAt:string };
type InquiryRecord = { id:string; lot_id:string; buyer_id:string; quantity_kg:number; message:string; status:string };
type OrderRecord = { id:string; lot_id:string; seller_id:string; buyer_id:string; quantity_kg:number; status:string };
type EprRecord = { id:string; organisation_id:string; waste_stream:string; legal_role:string; financial_year:string; status:string };
type Store = { lots:LotRecord[]; inquiries:InquiryRecord[]; orders:OrderRecord[]; epr:EprRecord[] };
const key='medhaverse-expo-preview-v1';
const seed:Store={lots:[{id:'sample-lot',organisationId:'producer',siteId:'jaipur',material:'Corrugated cardboard',description:'Clean corrugated offcuts from packaging operations. Illustrative demo material; classification and permissions require review.',quantityKg:1200,availableKg:1200,pricePerKg:12,condition:'Dry, sorted',status:'published',createdAt:'2026-12-06T00:00:00.000Z'}],inquiries:[],orders:[],epr:[]};
const copy=<T,>(value:T):T=>JSON.parse(JSON.stringify(value));
function read():Store {
  try { const raw=localStorage.getItem(key); return raw?JSON.parse(raw) as Store:copy(seed); }
  catch { return copy(seed); }
}
function save(state:Store) { try { localStorage.setItem(key,JSON.stringify(state)); } catch { /* The preview still works during this tab session. */ } }
function fail(message:string):never { throw new Error(message); }
function owns(role:Role,organisationId:string) { if(role!==organisationId) fail('This organisation is not part of your demo account.'); }
function id() { return globalThis.crypto?.randomUUID?.() ?? `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
function positive(value:unknown) { const n=Number(value); if(!Number.isFinite(n)||n<=0) fail('Enter a positive quantity.'); return n; }

export async function previewApi<T>(role:Role,path:string,options?:{method?:string;body?:unknown}):Promise<T> {
  const state=read(), url=new URL(path,'https://preview.local'), route=url.pathname, method=options?.method||'GET';
  const body=(options?.body||{}) as Record<string,unknown>;
  let result:unknown;
  const lotMatch=route.match(/^\/v1\/lots\/([^/]+)(?:\/(submit|review|inquiries))?$/);
  const inquiryMatch=route.match(/^\/v1\/inquiries\/([^/]+)\/accept$/);
  const eventMatch=route.match(/^\/v1\/orders\/([^/]+)\/events$/);
  if(route==='/v1/lots'&&method==='GET') {
    const org=url.searchParams.get('organisationId'), filter=url.searchParams.get('material')?.toLowerCase()||'';
    if(org) owns(role,org);
    result={items:state.lots.filter(x=>org?x.organisationId===org:x.status==='published'&&x.material.toLowerCase().includes(filter)).reverse()};
  } else if(route==='/v1/lots'&&method==='POST') {
    owns(role,String(body.organisationId));
    const quantityKg=positive(body.quantityKg);
    if(String(body.material||'').trim().length<3||String(body.description||'').trim().length<10) fail('Provide a material name and description.');
    const lot:LotRecord={id:id(),organisationId:'producer',siteId:'jaipur',material:String(body.material).trim(),description:String(body.description).trim(),quantityKg,availableKg:quantityKg,pricePerKg:body.pricePerKg===null?null:Number(body.pricePerKg),condition:String(body.condition||''),status:'draft',createdAt:new Date().toISOString()};
    state.lots.push(lot); result={id:lot.id,status:lot.status};
  } else if(lotMatch) {
    const lot=state.lots.find(x=>x.id===decodeURIComponent(lotMatch[1])); if(!lot) fail('Lot not found.');
    const action=lotMatch[2];
    if(method==='GET'&&!action) { if(lot.status!=='published') owns(role,lot.organisationId); result=lot; }
    else if(method==='POST'&&action==='submit') {
      owns(role,lot.organisationId); if(!['draft','needs_changes'].includes(lot.status)) fail('Lot cannot be submitted from its current state.');
      lot.status='submitted'; result={id:lot.id,status:lot.status};
    } else if(method==='POST'&&action==='review') {
      if(role!=='reviewer') fail('Reviewer access required.');
      if(lot.status!=='submitted') fail('Lot is not awaiting review.');
      if(!['published','needs_changes'].includes(String(body.decision))) fail('Choose a valid decision.');
      lot.status=String(body.decision); result={id:lot.id,status:lot.status};
    } else if(method==='POST'&&action==='inquiries') {
      if(role!=='buyer'||body.buyerId!=='buyer') fail('Switch to Buyer to request material.');
      const quantityKg=positive(body.quantityKg);
      if(lot.status!=='published'||quantityKg>lot.availableKg) fail('Requested quantity exceeds available published material.');
      if(String(body.message||'').trim().length<10) fail('Add a message of at least 10 characters.');
      if(state.inquiries.some(x=>x.lot_id===lot.id&&x.buyer_id==='buyer')) fail('Inquiry already exists for this lot.');
      const inquiry:InquiryRecord={id:id(),lot_id:lot.id,buyer_id:'buyer',quantity_kg:quantityKg,message:String(body.message),status:'pending'};
      state.inquiries.push(inquiry); result={id:inquiry.id,status:inquiry.status};
    } else fail('Unknown demo action.');
  } else if(route==='/v1/review/queue'&&method==='GET') {
    if(role!=='reviewer') fail('Reviewer access required.');
    result={lots:state.lots.filter(x=>x.status==='submitted').map(x=>({id:x.id,material:x.material,description:x.description,quantity_kg:x.quantityKg,organisation_id:x.organisationId})),orders:state.orders.filter(x=>x.status==='pending_checks').map(x=>({id:x.id,quantity_kg:x.quantity_kg,material:state.lots.find(l=>l.id===x.lot_id)?.material||'Material'}))};
  } else if(route==='/v1/inquiries'&&method==='GET') {
    const org=url.searchParams.get('organisationId')||''; owns(role,org);
    result={items:state.inquiries.filter(x=>x.buyer_id===org||state.lots.find(l=>l.id===x.lot_id)?.organisationId===org).map(x=>({...x,material:state.lots.find(l=>l.id===x.lot_id)?.material||'Material'})).reverse()};
  } else if(inquiryMatch&&method==='POST') {
    if(role!=='producer') fail('Producer access required.');
    const inquiry=state.inquiries.find(x=>x.id===inquiryMatch[1]), lot=state.lots.find(x=>x.id===inquiry?.lot_id);
    if(!inquiry||!lot||inquiry.status!=='pending'||lot.status!=='published'||lot.availableKg<inquiry.quantity_kg) fail('Inquiry is unavailable or quantity has already been reserved.');
    lot.availableKg-=inquiry.quantity_kg; if(lot.availableKg===0) lot.status='reserved';
    inquiry.status='accepted';
    const order:OrderRecord={id:id(),lot_id:lot.id,seller_id:lot.organisationId,buyer_id:inquiry.buyer_id,quantity_kg:inquiry.quantity_kg,status:'pending_checks'};
    state.orders.push(order); result={id:order.id,status:order.status};
  } else if(route==='/v1/orders'&&method==='GET') {
    const org=url.searchParams.get('organisationId')||''; owns(role,org);
    result={items:state.orders.filter(x=>x.seller_id===org||x.buyer_id===org).map(x=>({...x,material:state.lots.find(l=>l.id===x.lot_id)?.material||'Material'})).reverse()};
  } else if(eventMatch&&method==='POST') {
    const order=state.orders.find(x=>x.id===eventMatch[1]); if(!order) fail('Order not found.');
    const transitions:Record<string,[string,string,Role]>={checks_approved:['pending_checks','ready_for_pickup','reviewer'],picked_up:['ready_for_pickup','in_transit','producer'],delivered:['in_transit','delivered','producer'],accepted:['delivered','closed','buyer'],disputed:['delivered','disputed','buyer']};
    const change=transitions[String(body.event)]; if(!change||order.status!==change[0]||role!==change[2]) fail('This action is not allowed in the current order state.');
    order.status=change[1]; result={id:order.id,status:order.status};
  } else if(route==='/v1/ledger'&&method==='GET') {
    const org=url.searchParams.get('organisationId')||''; owns(role,org);
    result={items:state.lots.filter(x=>x.organisationId===org).map(x=>({id:x.id,material:x.material,quantity_kg:x.quantityKg,status:x.status,evidenceStatus:'self_reported'})),closedExchangeKg:state.orders.filter(x=>x.seller_id===org&&x.status==='closed').reduce((sum,x)=>sum+x.quantity_kg,0),note:'Listed quantity is self-reported; closed exchanges are not proof of recycling.'};
  } else if(route==='/v1/epr/assessments'&&method==='GET') {
    const org=url.searchParams.get('organisationId')||''; owns(role,org);
    result={items:state.epr.filter(x=>x.organisation_id===org).reverse()};
  } else if(route==='/v1/epr/assessments'&&method==='POST') {
    owns(role,String(body.organisationId));
    if(String(body.wasteStream||'').trim().length<3||String(body.legalRole||'').trim().length<3||!/^20\d\d-\d\d$/.test(String(body.financialYear))) fail('Complete the stream, role and financial year.');
    const entry:EprRecord={id:id(),organisation_id:role,waste_stream:String(body.wasteStream),legal_role:String(body.legalRole),financial_year:String(body.financialYear),status:'needs_expert_review'};
    state.epr.push(entry); result={id:entry.id,status:entry.status};
  } else fail('This action is unavailable in the browser demo.');
  save(state); return copy(result) as T;
}
