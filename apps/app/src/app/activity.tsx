import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import {
  api,
  createIdempotencyKey,
  errorMessage,
  type Inquiry,
  type Order,
  type OrderBill,
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import {
  Button,
  C,
  ChipSelect,
  EmptyState,
  FONT,
  Input,
  Notice,
  Pill,
  SectionHead,
  Shell,
  UI_FONT,
  styles,
} from '@/components/medha';

type ActiveAction = {
  orderId: string;
  event: 'picked_up' | 'delivered' | 'accepted' | 'disputed' | 'cancelled';
} | null;

export default function Activity() {
  const { width } = useWindowDimensions();
  const isCompact = width < 700;
  const { role, organisationId } = useSession();
  const { t, lang, translateNextAction } = useI18n();
  const [tab, setTab] = useState<'requests' | 'orders'>('orders');
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeBill, setActiveBill] = useState<OrderBill | null>(null);
  const [expandedTimeline, setExpandedTimeline] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');
  const [okMsg, setOkMsg] = useState('');
  const [busy, setBusy] = useState('');
  const [loading, setLoading] = useState(true);

  const [activeAction, setActiveAction] = useState<ActiveAction>(null);
  const [qtyInput, setQtyInput] = useState('');
  const [unitInput, setUnitInput] = useState<'kg' | 'tonnes'>('kg');
  const [vehicleRef, setVehicleRef] = useState('');
  const [challanRef, setChallanRef] = useState('');
  const [reasonCode, setReasonCode] = useState<
    'weight_mismatch' | 'quality_mismatch' | 'documentation' | 'other'
  >('weight_mismatch');
  const [claimedWeight, setClaimedWeight] = useState('');
  const [actionNote, setActionNote] = useState('');

  const orderSteps =
    lang === 'hi'
      ? [
          { key: 'pending_checks', label: 'जाँच' },
          { key: 'ready_for_pickup', label: 'पिकअप' },
          { key: 'in_transit', label: 'रास्ते में' },
          { key: 'delivered', label: 'डिलीवर' },
          { key: 'closed', label: 'पूरा' },
        ]
      : [
          { key: 'pending_checks', label: 'Check' },
          { key: 'ready_for_pickup', label: 'Pickup' },
          { key: 'in_transit', label: 'Transit' },
          { key: 'delivered', label: 'Delivered' },
          { key: 'closed', label: 'Done' },
        ];

  const load = useCallback(async () => {
    if (!organisationId || role === 'reviewer') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [i, o] = await Promise.all([
        api<{ items: Inquiry[] }>(
          role,
          `/v1/inquiries?organisationId=${encodeURIComponent(organisationId)}`
        ),
        api<{ items: Order[] }>(
          role,
          `/v1/orders?organisationId=${encodeURIComponent(organisationId)}`
        ),
      ]);
      setInquiries(i.items);
      setOrders(o.items);
      if (i.items.some((x) => x.status === 'pending') && o.items.length === 0) {
        setTab('requests');
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [role, organisationId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const acceptInquiry = async (id: string) => {
    setBusy(id);
    setError('');
    setOkMsg('');
    try {
      await api(role, `/v1/inquiries/${id}/accept`, {
        method: 'POST',
        organisationId,
        idempotencyKey: createIdempotencyKey(`accept-${id}`),
      });
      setOkMsg('Request accepted and stock locked.');
      setTab('orders');
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const declineOrCancelInquiry = async (id: string, kind: 'decline' | 'cancel') => {
    setBusy(id);
    setError('');
    try {
      await api(role, `/v1/inquiries/${id}/${kind}`, {
        method: 'POST',
        organisationId,
        body: kind === 'decline' ? { reason: 'Declined by seller' } : undefined,
      });
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const openOrderAction = (
    order: Order,
    event: 'picked_up' | 'delivered' | 'accepted' | 'disputed' | 'cancelled'
  ) => {
    setActiveAction({ orderId: order.id, event });
    setUnitInput('kg');
    const defaultQty =
      event === 'delivered' && Number(order.picked_up_kg) > 0
        ? String(order.picked_up_kg)
        : event === 'accepted' && Number(order.delivered_kg) > 0
          ? String(order.delivered_kg)
          : String(order.quantity_kg);
    setQtyInput(defaultQty);
    setVehicleRef('');
    setChallanRef('');
    setClaimedWeight('');
    setActionNote('');
  };

  const submitOrderEvent = async () => {
    if (!activeAction) return;
    setBusy(activeAction.orderId);
    setError('');
    setOkMsg('');
    try {
      const payload: Record<string, unknown> = {
        event: activeAction.event,
        ...(actionNote.trim() ? { note: actionNote.trim() } : {}),
      };
      if (['picked_up', 'delivered', 'accepted'].includes(activeAction.event) && Number(qtyInput) > 0) {
        payload.quantity = Number(qtyInput);
        payload.unit = unitInput;
      }
      if (activeAction.event === 'picked_up') {
        if (vehicleRef.trim()) payload.vehicleRef = vehicleRef.trim();
        if (challanRef.trim()) payload.challanRef = challanRef.trim();
      }
      if (activeAction.event === 'disputed') {
        payload.reasonCode = reasonCode;
        if (claimedWeight.trim()) payload.claimedWeightKg = Number(claimedWeight);
      }

      await api(role, `/v1/orders/${activeAction.orderId}/events`, {
        method: 'POST',
        organisationId,
        idempotencyKey: createIdempotencyKey(`order-${activeAction.orderId}-${activeAction.event}`),
        body: payload,
      });
      setActiveAction(null);
      setOkMsg('Order updated.');
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const loadBill = async (orderId: string) => {
    setBusy(orderId);
    setError('');
    try {
      const bill = await api<OrderBill>(role, `/v1/orders/${orderId}/bill`, { organisationId });
      setActiveBill(bill);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const downloadBillSlip = (bill: OrderBill) => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const esc = (v: unknown) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(bill.billNumber)}</title>
<style>body{font-family:system-ui,-apple-system,sans-serif;max-width:720px;margin:32px auto;padding:24px;color:#1e1f21}
h1{margin:0 0 6px}table{width:100%;border-collapse:collapse;margin:18px 0}th,td{border:1px solid #ddd;padding:10px;text-align:left}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:16px 0}.box{border:1px solid #e5e5e5;border-radius:10px;padding:12px}
.total{font-size:20px;font-weight:800}.note{font-size:12px;color:#666;margin-top:16px}</style></head><body>
<h1>MedhaVerse · Order Bill &amp; Dispatch Slip</h1>
<p><strong>Bill No:</strong> ${esc(bill.billNumber)} &nbsp;|&nbsp; <strong>Issued:</strong> ${esc(new Date(bill.issuedAt).toLocaleString('en-IN'))}</p>
<div class="grid">
<div class="box"><strong>Seller</strong><br>${esc(bill.seller.name)}<br>${esc(bill.seller.siteName || '')} (${esc(bill.seller.city || '')}, ${esc(bill.seller.state || '')})<br>Ref: ${esc(bill.seller.registrationRef || 'N/A')}</div>
<div class="box"><strong>Buyer</strong><br>${esc(bill.buyer.name)}<br>${esc(bill.buyer.city || '')}, ${esc(bill.buyer.state || '')}<br>Ref: ${esc(bill.buyer.registrationRef || 'N/A')}</div>
</div>
<table><tr><th>Material</th><th>Weight Basis</th><th>Qty (kg)</th><th>Rate</th><th>Subtotal</th></tr>
<tr><td>${esc(bill.material)}<br><small>${esc(bill.condition)}</small></td><td>${esc(bill.weightBasis)}</td><td>${esc(bill.billableKg.toLocaleString('en-IN'))} kg</td><td>${bill.unitPriceInr == null ? 'On request' : '&#8377;' + esc(bill.unitPriceInr) + '/kg'}</td><td class="total">${bill.subtotalInr == null ? 'N/A' : '&#8377;' + esc(bill.subtotalInr.toLocaleString('en-IN'))}</td></tr></table>
<p><strong>Booked:</strong> ${esc(bill.reservedKg)} kg &nbsp;|&nbsp; <strong>Picked up:</strong> ${esc(bill.pickedUpKg)} kg &nbsp;|&nbsp; <strong>Delivered:</strong> ${esc(bill.deliveredKg)} kg &nbsp;|&nbsp; <strong>Accepted:</strong> ${esc(bill.acceptedKg)} kg</p>
<p><strong>Vehicle:</strong> ${esc(bill.dispatch.vehicleRef || 'Not recorded')} &nbsp;|&nbsp; <strong>Challan:</strong> ${esc(bill.dispatch.challanRef || 'Not recorded')}</p>
<p class="note">${esc(bill.notice)}</p></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${bill.billNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canActAsSeller = role === 'producer' || role === 'operator';
  const canActAsBuyer = role === 'buyer' || role === 'producer';
  const pendingInqCount = inquiries.filter((x) => x.status === 'pending').length;

  return (
    <Shell>
      <SectionHead
        eyebrow={t.ordersEyebrow}
        title={t.ordersTitle}
        description={t.ordersDesc}
      />

      {role === 'reviewer' ? (
        <View style={[styles.card, { maxWidth: 620 }]}>
          <Text style={styles.body}>
            Reviewers approve pending gate checks and disputes in Review Queue.
          </Text>
          <Button label="Open review queue" onPress={() => router.push('/review')} />
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          {!!error && <Notice error>{error}</Notice>}
          {!!okMsg && <Notice tone="ok">{okMsg}</Notice>}

          <View style={[styles.row, { gap: 8 }]}>
            {[
              { key: 'orders' as const, label: `${t.ordersTab} (${orders.length})` },
              {
                key: 'requests' as const,
                label: `${t.requestsTab} (${inquiries.length})${pendingInqCount ? ` · ${pendingInqCount} ${t.newTag}` : ''}`,
              },
            ].map((item) => {
              const active = tab === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setTab(item.key)}
                  style={{
                    minHeight: 40,
                    paddingHorizontal: 14,
                    borderRadius: 999,
                    backgroundColor: active ? C.ink : C.white,
                    borderWidth: 1,
                    borderColor: active ? C.ink : C.lineStrong,
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: UI_FONT,
                      fontSize: 13,
                      fontWeight: '700',
                      color: active ? C.white : C.ink,
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {loading && <Text style={styles.small}>Loading…</Text>}

          {tab === 'requests' && (
            <View style={{ gap: 12 }}>
              {!loading && !inquiries.length && (
                <EmptyState
                  title="No booking requests yet"
                  description="Buyers can request stock from Buy Scrap."
                  actionLabel={t.browseLotsBtn}
                  onAction={() => router.push('/market')}
                />
              )}
              {inquiries.map((i) => (
                <View key={i.id} style={styles.card}>
                  <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
                    <View style={{ gap: 2, flex: 1 }}>
                      <Text style={{ fontFamily: FONT.bold, fontSize: 19, color: C.ink }}>
                        {i.material}
                      </Text>
                      <Text style={styles.small}>
                        {Number(i.quantity_kg).toLocaleString('en-IN')} kg ·{' '}
                        {(i.buyer_name || i.buyer_id).replace(' (Demo)', '')} →{' '}
                        {(i.seller_name || i.seller_id || '').replace(' (Demo)', '')}
                      </Text>
                    </View>
                    <Pill label={i.status} />
                  </View>

                  {!!i.message && <Text style={styles.small}>{i.message}</Text>}

                  {i.status === 'pending' && (
                    <View style={styles.row}>
                      {canActAsSeller && i.seller_id === organisationId && (
                        <>
                          <Button
                            label={busy === i.id ? '…' : t.acceptLockBtn}
                            disabled={!!busy}
                            onPress={() => acceptInquiry(i.id)}
                          />
                          <Button
                            secondary
                            label={t.declineBtn}
                            disabled={!!busy}
                            onPress={() => declineOrCancelInquiry(i.id, 'decline')}
                          />
                        </>
                      )}
                      {canActAsBuyer && i.buyer_id === organisationId && (
                        <Button
                          secondary
                          label={t.cancelReqBtn}
                          disabled={!!busy}
                          onPress={() => declineOrCancelInquiry(i.id, 'cancel')}
                        />
                      )}
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}

          {tab === 'orders' && (
            <View style={{ gap: 12 }}>
              {activeBill && (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: C.creamSoft, borderColor: C.accent, borderWidth: 1.5, gap: 10 },
                  ]}
                >
                  <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.eyebrow}>{t.billBanner}</Text>
                      <Text style={{ fontFamily: FONT.bold, fontSize: 21, color: C.ink }}>
                        {activeBill.billNumber}
                      </Text>
                    </View>
                    <Pill label={activeBill.orderStatus} />
                  </View>

                  <View
                    style={{
                      flexDirection: isCompact ? 'column' : 'row',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <View style={isCompact ? { width: '100%' } : { flex: 1, minWidth: 200 }}>
                      <Text style={styles.label}>{t.sellerLabel}</Text>
                      <Text style={styles.body}>{activeBill.seller.name}</Text>
                      <Text style={styles.small}>
                        {activeBill.seller.siteName || ''} ({activeBill.seller.city}, {activeBill.seller.state})
                      </Text>
                    </View>
                    <View style={isCompact ? { width: '100%' } : { flex: 1, minWidth: 200 }}>
                      <Text style={styles.label}>{t.buyerLabel}</Text>
                      <Text style={styles.body}>{activeBill.buyer.name}</Text>
                      <Text style={styles.small}>
                        {activeBill.buyer.city}, {activeBill.buyer.state}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <View style={[styles.row, { justifyContent: 'space-between' }]}>
                    <View style={{ flex: 1, minWidth: 160, gap: 2 }}>
                      <Text style={{ fontFamily: UI_FONT, fontWeight: '800', fontSize: 16, color: C.ink }}>
                        {activeBill.material}
                      </Text>
                      <Text style={styles.small}>
                        {activeBill.billableKg.toLocaleString('en-IN')} kg ({activeBill.weightBasis})
                        {activeBill.unitPriceInr != null ? ` × ₹${activeBill.unitPriceInr}/kg` : ''}
                      </Text>
                    </View>
                    <Text style={{ fontFamily: UI_FONT, fontWeight: '800', fontSize: 22, color: C.accentText }}>
                      {activeBill.subtotalInr != null
                        ? `₹${activeBill.subtotalInr.toLocaleString('en-IN')}`
                        : '—'}
                    </Text>
                  </View>

                  <Text style={styles.small}>
                    Booked: {activeBill.reservedKg.toLocaleString('en-IN')} kg · Picked up:{' '}
                    {activeBill.pickedUpKg.toLocaleString('en-IN')} kg · Delivered:{' '}
                    {activeBill.deliveredKg.toLocaleString('en-IN')} kg · Accepted:{' '}
                    {activeBill.acceptedKg.toLocaleString('en-IN')} kg
                  </Text>

                  {(activeBill.dispatch.vehicleRef || activeBill.dispatch.challanRef) && (
                    <Text style={styles.small}>
                      Vehicle: {activeBill.dispatch.vehicleRef || '—'} · Challan:{' '}
                      {activeBill.dispatch.challanRef || '—'}
                    </Text>
                  )}

                  <Text style={styles.small}>{activeBill.notice}</Text>

                  <View style={styles.row}>
                    {Platform.OS === 'web' && (
                      <Button label={t.downloadBillBtn} onPress={() => downloadBillSlip(activeBill)} />
                    )}
                    <Button secondary label={t.closeBillBtn} onPress={() => setActiveBill(null)} />
                  </View>
                </View>
              )}

              {!loading && !orders.length && (
                <EmptyState
                  title="No active orders yet"
                  description="Accepted buyer requests become orders here for pickup and delivery tracking."
                  actionLabel={t.requestsTab}
                  onAction={() => setTab('requests')}
                />
              )}

              {orders.map((o) => {
                const stageIdx = orderSteps.findIndex((s) => s.key === o.status);
                const permitted = o.permittedActions ?? [];
                const isActionOpen = activeAction?.orderId === o.id;
                const showLog = Boolean(expandedTimeline[o.id]);

                return (
                  <View key={o.id} style={styles.card}>
                    <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
                      <View style={{ gap: 2, flex: 1 }}>
                        <Text style={{ fontFamily: FONT.bold, fontSize: 19, color: C.ink }}>
                          {o.material}
                        </Text>
                        <Text style={styles.small}>
                          {Number(o.quantity_kg).toLocaleString('en-IN')} kg
                          {o.estimatedValueInr != null
                            ? ` · ${t.estPrefix} ₹${o.estimatedValueInr.toLocaleString('en-IN')}`
                            : ''}{' '}
                          · {o.site_name || o.city || 'Rajasthan'}
                        </Text>
                      </View>
                      <Pill label={o.status} />
                    </View>

                    <View style={[styles.row, { gap: 5 }]}>
                      {orderSteps.map((stage, idx) => {
                        const reached =
                          stageIdx >= idx && o.status !== 'cancelled' && o.status !== 'disputed';
                        const current = o.status === stage.key;
                        return (
                          <View
                            key={stage.key}
                            style={{
                              paddingHorizontal: isCompact ? 8 : 10,
                              paddingVertical: 4,
                              borderRadius: 8,
                              backgroundColor: current ? C.ink : reached ? C.okBg : C.soft,
                            }}
                          >
                            <Text
                              style={{
                                fontFamily: UI_FONT,
                                fontSize: 11,
                                fontWeight: '700',
                                color: current ? C.white : reached ? C.okText : C.muted,
                              }}
                            >
                              {stage.label}
                            </Text>
                          </View>
                        );
                      })}
                    </View>

                    {!!o.nextActionLabel && (
                      <Text style={{ fontFamily: UI_FONT, fontSize: 13, fontWeight: '700', color: C.accentText }}>
                        {t.nextPrefix} {translateNextAction(o.nextActionLabel)}
                      </Text>
                    )}

                    {(Number(o.picked_up_kg) > 0 || Number(o.delivered_kg) > 0 || Number(o.accepted_kg) > 0) && (
                      <Text style={styles.small}>
                        Picked up: {(o.picked_up_kg ?? 0).toLocaleString('en-IN')} kg · Delivered:{' '}
                        {(o.delivered_kg ?? 0).toLocaleString('en-IN')} kg · Accepted:{' '}
                        {(o.accepted_kg ?? 0).toLocaleString('en-IN')} kg
                      </Text>
                    )}

                    {o.status === 'pending_checks' && (
                      <Notice tone="warn">
                        Waiting for Reviewer to approve gate checks.
                      </Notice>
                    )}

                    {o.status === 'disputed' && (
                      <Notice error>
                        Issue flagged. Reviewer will verify weights and close or cancel this order.
                      </Notice>
                    )}

                    {!isActionOpen && (
                      <View style={[styles.row, { gap: 8 }]}>
                        {permitted.includes('picked_up') && canActAsSeller && (
                          <Button
                            label={t.markPickedUpBtn}
                            disabled={!!busy}
                            onPress={() => openOrderAction(o, 'picked_up')}
                          />
                        )}
                        {permitted.includes('delivered') && canActAsSeller && (
                          <Button
                            label={t.markDeliveredBtn}
                            disabled={!!busy}
                            onPress={() => openOrderAction(o, 'delivered')}
                          />
                        )}
                        {permitted.includes('accepted') && canActAsBuyer && (
                          <Button
                            label={t.confirmReceiptBtn}
                            disabled={!!busy}
                            onPress={() => openOrderAction(o, 'accepted')}
                          />
                        )}
                        {permitted.includes('disputed') && canActAsBuyer && (
                          <Button
                            secondary
                            label={t.flagIssueBtn}
                            disabled={!!busy}
                            onPress={() => openOrderAction(o, 'disputed')}
                          />
                        )}
                        {permitted.includes('cancel') && (
                          <Button
                            secondary
                            label={t.cancelBtn}
                            disabled={!!busy}
                            onPress={() => openOrderAction(o, 'cancelled')}
                          />
                        )}
                        <Button
                          secondary
                          label={busy === o.id ? '…' : t.generateBillBtn}
                          disabled={!!busy}
                          onPress={() => loadBill(o.id)}
                        />
                      </View>
                    )}

                    {isActionOpen && activeAction && (
                      <View
                        style={{
                          padding: 14,
                          borderRadius: 14,
                          backgroundColor: C.soft,
                          borderWidth: 1,
                          borderColor: C.line,
                          gap: 12,
                        }}
                      >
                        <Text style={{ fontFamily: UI_FONT, fontWeight: '800', color: C.ink }}>
                          {activeAction.event === 'picked_up'
                            ? 'Dispatch & Gate Weight'
                            : activeAction.event === 'delivered'
                              ? 'Confirm Delivery Weight'
                              : activeAction.event === 'accepted'
                                ? 'Confirm Accepted Weight'
                                : activeAction.event === 'disputed'
                                  ? 'Flag Weight or Quality Issue'
                                  : 'Cancel Order'}
                        </Text>

                        {['picked_up', 'delivered', 'accepted'].includes(activeAction.event) && (
                          <View
                            style={{
                              flexDirection: isCompact ? 'column' : 'row',
                              flexWrap: 'wrap',
                              gap: 10,
                            }}
                          >
                            <View style={isCompact ? { width: '100%' } : { flex: 1, minWidth: 140 }}>
                              <Input
                                label={`Actual weight (${unitInput})`}
                                value={qtyInput}
                                onChangeText={setQtyInput}
                                keyboardType="decimal-pad"
                              />
                            </View>
                            <View style={isCompact ? { width: '100%' } : { flex: 1, minWidth: 140 }}>
                              <ChipSelect
                                label={t.unitLabel}
                                options={[
                                  { value: 'kg', label: 'kg' },
                                  { value: 'tonnes', label: 'Tonnes' },
                                ]}
                                value={unitInput}
                                onChange={setUnitInput}
                              />
                            </View>
                          </View>
                        )}

                        {activeAction.event === 'picked_up' && (
                          <View
                            style={{
                              flexDirection: isCompact ? 'column' : 'row',
                              flexWrap: 'wrap',
                              gap: 10,
                            }}
                          >
                            <View style={isCompact ? { width: '100%' } : { flex: 1, minWidth: 150 }}>
                              <Input
                                label="Vehicle no. (optional)"
                                value={vehicleRef}
                                onChangeText={setVehicleRef}
                                placeholder="RJ14-TR-4402"
                              />
                            </View>
                            <View style={isCompact ? { width: '100%' } : { flex: 1, minWidth: 150 }}>
                              <Input
                                label="Challan / slip no. (optional)"
                                value={challanRef}
                                onChangeText={setChallanRef}
                                placeholder="CH-2026-09"
                              />
                            </View>
                          </View>
                        )}

                        {activeAction.event === 'disputed' && (
                          <>
                            <ChipSelect
                              label="Issue type"
                              options={[
                                { value: 'weight_mismatch', label: 'Weight mismatch' },
                                { value: 'quality_mismatch', label: 'Quality issue' },
                                { value: 'documentation', label: 'Document issue' },
                                { value: 'other', label: 'Other' },
                              ]}
                              value={reasonCode}
                              onChange={setReasonCode}
                            />
                            <Input
                              label="Buyer scale weight (kg)"
                              value={claimedWeight}
                              onChangeText={setClaimedWeight}
                              keyboardType="decimal-pad"
                              placeholder="e.g. 540"
                            />
                          </>
                        )}

                        <Input
                          label="Note (optional)"
                          value={actionNote}
                          onChangeText={setActionNote}
                          placeholder="Add weighbridge or gate remark if needed"
                        />

                        <View style={styles.row}>
                          <Button
                            label={busy === o.id ? '…' : t.confirmBtn}
                            disabled={!!busy}
                            onPress={submitOrderEvent}
                          />
                          <Button
                            secondary
                            label={t.closeBtn}
                            onPress={() => setActiveAction(null)}
                          />
                        </View>
                      </View>
                    )}

                    {(!!o.handoffs?.length || !!o.events?.length) && (
                      <Pressable
                        onPress={() =>
                          setExpandedTimeline((prev) => ({ ...prev, [o.id]: !prev[o.id] }))
                        }
                      >
                        <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.muted }}>
                          {showLog ? t.hideLog : t.showLog}
                        </Text>
                      </Pressable>
                    )}

                    {showLog && (
                      <View style={{ gap: 6 }}>
                        {o.handoffs?.map((h) => (
                          <Text key={h.id} style={styles.small}>
                            • {h.stage.toUpperCase()}: {h.recordedWeightKg} kg
                            {h.vehicleRef ? ` · ${h.vehicleRef}` : ''}
                            {h.challanRef ? ` · Challan ${h.challanRef}` : ''} — {h.notes}
                          </Text>
                        ))}
                        {o.events?.map((ev) => (
                          <Text key={ev.id} style={styles.small}>
                            • {ev.eventType.replaceAll('_', ' ')} — {ev.note}
                          </Text>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}
    </Shell>
  );
}
