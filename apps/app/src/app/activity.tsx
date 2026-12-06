import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import {
  api,
  createIdempotencyKey,
  errorMessage,
  type Inquiry,
  type Order,
} from '@/lib/api';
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

const ORDER_STEPS = [
  { key: 'pending_checks', label: 'Check' },
  { key: 'ready_for_pickup', label: 'Pickup' },
  { key: 'in_transit', label: 'Transit' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'closed', label: 'Done' },
];

export default function Activity() {
  const { role, organisationId } = useSession();
  const [tab, setTab] = useState<'requests' | 'orders'>('orders');
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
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
      setOkMsg('Request accepted and stock locked. Track pickup under Orders.');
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

  const canActAsSeller = role === 'producer' || role === 'operator';
  const canActAsBuyer = role === 'buyer' || role === 'producer';
  const pendingInqCount = inquiries.filter((x) => x.status === 'pending').length;

  return (
    <Shell>
      <SectionHead
        eyebrow="ORDERS & PICKUPS"
        title="Manage requests and deliveries."
        description="Accept booking requests, enter truck & challan weights, and confirm delivery."
      />

      {role === 'reviewer' ? (
        <View style={[styles.card, { maxWidth: 620 }]}>
          <Text style={styles.body}>
            Reviewers approve pending gate checks and disputes in the Review Queue.
          </Text>
          <Button label="Open review queue" onPress={() => router.push('/review')} />
        </View>
      ) : (
        <View style={{ gap: 18 }}>
          {!!error && <Notice error>{error}</Notice>}
          {!!okMsg && <Notice tone="ok">{okMsg}</Notice>}

          {/* Clean 2-tab switcher */}
          <View style={[styles.row, { gap: 10 }]}>
            {[
              { key: 'orders' as const, label: `Orders (${orders.length})` },
              {
                key: 'requests' as const,
                label: `Booking Requests (${inquiries.length})${pendingInqCount ? ` · ${pendingInqCount} new` : ''}`,
              },
            ].map((item) => {
              const active = tab === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setTab(item.key)}
                  style={{
                    minHeight: 42,
                    paddingHorizontal: 18,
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
                  description="Buyers can request stock from Buy Scrap, or sellers can share their lot."
                  actionLabel="Browse scrap lots"
                  onAction={() => router.push('/market')}
                />
              )}
              {inquiries.map((i) => (
                <View key={i.id} style={styles.card}>
                  <View style={[styles.row, { justifyContent: 'space-between' }]}>
                    <View style={{ gap: 2 }}>
                      <Text style={{ fontFamily: FONT.bold, fontSize: 20, color: C.ink }}>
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
                            label={busy === i.id ? 'Locking…' : 'Accept & Lock Stock'}
                            disabled={!!busy}
                            onPress={() => acceptInquiry(i.id)}
                          />
                          <Button
                            secondary
                            label="Decline"
                            disabled={!!busy}
                            onPress={() => declineOrCancelInquiry(i.id, 'decline')}
                          />
                        </>
                      )}
                      {canActAsBuyer && i.buyer_id === organisationId && (
                        <Button
                          secondary
                          label="Cancel request"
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
            <View style={{ gap: 14 }}>
              {!loading && !orders.length && (
                <EmptyState
                  title="No active orders yet"
                  description="Accepted buyer requests become orders here for pickup and delivery tracking."
                  actionLabel="Check booking requests"
                  onAction={() => setTab('requests')}
                />
              )}

              {orders.map((o) => {
                const stageIdx = ORDER_STEPS.findIndex((s) => s.key === o.status);
                const permitted = o.permittedActions ?? [];
                const isActionOpen = activeAction?.orderId === o.id;
                const showLog = Boolean(expandedTimeline[o.id]);

                return (
                  <View key={o.id} style={styles.card}>
                    <View style={[styles.row, { justifyContent: 'space-between' }]}>
                      <View style={{ gap: 2 }}>
                        <Text style={{ fontFamily: FONT.bold, fontSize: 20, color: C.ink }}>
                          {o.material}
                        </Text>
                        <Text style={styles.small}>
                          {Number(o.quantity_kg).toLocaleString('en-IN')} kg
                          {o.estimatedValueInr != null
                            ? ` · Est. ₹${o.estimatedValueInr.toLocaleString('en-IN')}`
                            : ''}{' '}
                          · {o.site_name || o.city || 'Rajasthan'}
                        </Text>
                      </View>
                      <Pill label={o.status} />
                    </View>

                    {/* Clean 5-step progress chips */}
                    <View style={[styles.row, { gap: 6 }]}>
                      {ORDER_STEPS.map((stage, idx) => {
                        const reached =
                          stageIdx >= idx && o.status !== 'cancelled' && o.status !== 'disputed';
                        const current = o.status === stage.key;
                        return (
                          <View
                            key={stage.key}
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 5,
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
                        Next: {o.nextActionLabel}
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
                        Waiting for Reviewer to approve gate checks (switch role to Reviewer → Review to approve in demo).
                      </Notice>
                    )}

                    {o.status === 'disputed' && (
                      <Notice error>
                        Issue flagged. Reviewer will verify weights and close or cancel this order.
                      </Notice>
                    )}

                    {permitted.length > 0 && !isActionOpen && (
                      <View style={styles.row}>
                        {permitted.includes('picked_up') && canActAsSeller && (
                          <Button
                            label="Mark Picked Up"
                            disabled={!!busy}
                            onPress={() => openOrderAction(o, 'picked_up')}
                          />
                        )}
                        {permitted.includes('delivered') && canActAsSeller && (
                          <Button
                            label="Mark Delivered"
                            disabled={!!busy}
                            onPress={() => openOrderAction(o, 'delivered')}
                          />
                        )}
                        {permitted.includes('accepted') && canActAsBuyer && (
                          <Button
                            label="Confirm Receipt"
                            disabled={!!busy}
                            onPress={() => openOrderAction(o, 'accepted')}
                          />
                        )}
                        {permitted.includes('disputed') && canActAsBuyer && (
                          <Button
                            secondary
                            label="Flag Weight Issue"
                            disabled={!!busy}
                            onPress={() => openOrderAction(o, 'disputed')}
                          />
                        )}
                        {permitted.includes('cancel') && (
                          <Button
                            secondary
                            label="Cancel"
                            disabled={!!busy}
                            onPress={() => openOrderAction(o, 'cancelled')}
                          />
                        )}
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
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                            <View style={{ flex: 1, minWidth: 140 }}>
                              <Input
                                label={`Actual weight (${unitInput})`}
                                value={qtyInput}
                                onChangeText={setQtyInput}
                                keyboardType="decimal-pad"
                              />
                            </View>
                            <View style={{ flex: 1, minWidth: 140 }}>
                              <ChipSelect
                                label="Unit"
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
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                            <View style={{ flex: 1, minWidth: 150 }}>
                              <Input
                                label="Vehicle no. (optional)"
                                value={vehicleRef}
                                onChangeText={setVehicleRef}
                                placeholder="RJ14-TR-4402"
                              />
                            </View>
                            <View style={{ flex: 1, minWidth: 150 }}>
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
                            label={busy === o.id ? 'Saving…' : 'Confirm'}
                            disabled={!!busy}
                            onPress={submitOrderEvent}
                          />
                          <Button
                            secondary
                            label="Close"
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
                          {showLog ? 'Hide gate log ▲' : 'Show gate & challan log ▼'}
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
