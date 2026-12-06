import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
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
  Input,
  Notice,
  Pill,
  SectionHead,
  Shell,
  styles,
} from '@/components/medha';

type ActiveAction = {
  orderId: string;
  event: 'picked_up' | 'delivered' | 'accepted' | 'disputed' | 'cancelled';
} | null;

const ORDER_STAGES = ['pending_checks', 'ready_for_pickup', 'in_transit', 'delivered', 'closed'];

export default function Activity() {
  const { role, organisationId } = useSession();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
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
      setOkMsg('Inquiry accepted and quantity reserved atomically. Order entered documentation checks.');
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
        body: kind === 'decline' ? { reason: 'Declined by producer' } : undefined,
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
    setActionNote(
      event === 'picked_up'
        ? 'Pickup weight verified at site gate.'
        : event === 'delivered'
          ? 'Material delivered to buyer facility.'
          : event === 'accepted'
            ? 'Buyer inspected and accepted delivered material.'
            : event === 'disputed'
              ? 'Weight or condition mismatch observed on arrival.'
              : 'Order cancelled prior to physical pickup.'
    );
  };

  const submitOrderEvent = async () => {
    if (!activeAction) return;
    setBusy(activeAction.orderId);
    setError('');
    setOkMsg('');
    try {
      const payload: Record<string, unknown> = {
        event: activeAction.event,
        note: actionNote.trim(),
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
      setOkMsg('Order event recorded and ledger updated.');
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const canActAsSeller = role === 'producer' || role === 'operator';
  const canActAsBuyer = role === 'buyer' || role === 'producer';

  return (
    <Shell>
      <SectionHead
        eyebrow="EXCHANGE PIPELINE"
        title="Every step, accounted for."
        description="Track buyer inquiries, atomic reservations, documentation gates, partial pickups, delivery handoffs, and disputes."
      />

      {role === 'reviewer' ? (
        <View style={[styles.card, { maxWidth: 620 }]}>
          <Text style={styles.body}>
            Reviewers inspect pending documentation checks and open disputes in the internal Review
            Queue.
          </Text>
          <Button label="Open review queue" onPress={() => router.push('/review')} />
        </View>
      ) : (
        <View style={{ gap: 22 }}>
          {!!error && <Notice error>{error}</Notice>}
          {!!okMsg && <Notice tone="ok">{okMsg}</Notice>}
          {loading && <Text style={styles.small}>Loading exchange activity…</Text>}

          {/* Inquiries */}
          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 21, fontWeight: '800', color: C.ink }}>Inquiries</Text>
            {!loading && !inquiries.length && (
              <EmptyState
                title="No inquiries yet"
                description="Browse reviewed materials in Discover to send an inquiry, or wait for buyers to inquire on published lots."
                actionLabel="Explore materials"
                onAction={() => router.push('/market')}
              />
            )}
            {inquiries.map((i) => (
              <View key={i.id} style={styles.card}>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <View style={{ gap: 2 }}>
                    <Text style={{ fontWeight: '800', fontSize: 18, color: C.ink }}>
                      {i.material}
                    </Text>
                    <Text style={styles.small}>
                      Requested {Number(i.quantity_kg).toLocaleString('en-IN')} kg ·{' '}
                      {i.buyer_name || i.buyer_id} → {i.seller_name || i.seller_id}
                    </Text>
                  </View>
                  <Pill label={i.status} />
                </View>

                <Text style={styles.body}>{i.message}</Text>
                {!!i.decision_reason && (
                  <Text style={styles.small}>Note: {i.decision_reason}</Text>
                )}

                {i.status === 'pending' && (
                  <View style={styles.row}>
                    {canActAsSeller && i.seller_id === organisationId && (
                      <>
                        <Button
                          label={busy === i.id ? 'Allocating…' : 'Accept & reserve quantity'}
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
                        label="Withdraw inquiry"
                        disabled={!!busy}
                        onPress={() => declineOrCancelInquiry(i.id, 'cancel')}
                      />
                    )}
                  </View>
                )}
              </View>
            ))}
          </View>

          {/* Orders */}
          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 21, fontWeight: '800', color: C.ink }}>Orders & handoffs</Text>
            {!loading && !orders.length && (
              <Notice>No orders yet. Accepted inquiries create orders at the documentation gate.</Notice>
            )}

            {orders.map((o) => {
              const stageIdx = ORDER_STAGES.indexOf(o.status);
              const permitted = o.permittedActions ?? [];
              const isActionOpen = activeAction?.orderId === o.id;

              return (
                <View key={o.id} style={styles.card}>
                  <View style={[styles.row, { justifyContent: 'space-between' }]}>
                    <View style={{ gap: 2 }}>
                      <Text style={{ fontWeight: '800', fontSize: 18, color: C.ink }}>
                        {o.material}
                      </Text>
                      <Text style={styles.small}>
                        Reserved {Number(o.quantity_kg).toLocaleString('en-IN')} kg · Order{' '}
                        {o.id.slice(0, 8)} · {o.site_name || o.city || 'Rajasthan'}
                      </Text>
                    </View>
                    <Pill label={o.status} />
                  </View>

                  {/* Stage Progress Strip */}
                  <View style={[styles.row, { gap: 6 }]}>
                    {ORDER_STAGES.map((stage, idx) => {
                      const reached = stageIdx >= idx && o.status !== 'cancelled' && o.status !== 'disputed';
                      const current = o.status === stage;
                      return (
                        <View
                          key={stage}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: 8,
                            backgroundColor: current ? C.ink : reached ? C.okBg : C.soft,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: '700',
                              color: current ? C.white : reached ? C.okText : C.muted,
                            }}
                          >
                            {stage.replaceAll('_', ' ')}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  {/* Weights summary */}
                  <Text style={styles.small}>
                    Picked up: {(o.picked_up_kg ?? 0).toLocaleString('en-IN')} kg · Delivered:{' '}
                    {(o.delivered_kg ?? 0).toLocaleString('en-IN')} kg · Accepted:{' '}
                    {(o.accepted_kg ?? 0).toLocaleString('en-IN')} kg
                  </Text>

                  {o.status === 'pending_checks' && (
                    <Notice tone="warn">
                      Blocked until Reviewer approves the documentation gate (illustrative demo
                      check in pilot; category-specific document verification in production).
                    </Notice>
                  )}

                  {o.status === 'disputed' && (
                    <Notice error>
                      Order is disputed. A platform reviewer must review evidence and resolve the
                      dispute.
                    </Notice>
                  )}

                  {/* Permitted next actions decided by server */}
                  {permitted.length > 0 && !isActionOpen && (
                    <View style={styles.row}>
                      {permitted.includes('picked_up') && canActAsSeller && (
                        <Button
                          label="Record pickup"
                          disabled={!!busy}
                          onPress={() => openOrderAction(o, 'picked_up')}
                        />
                      )}
                      {permitted.includes('delivered') && canActAsSeller && (
                        <Button
                          label="Record delivery"
                          disabled={!!busy}
                          onPress={() => openOrderAction(o, 'delivered')}
                        />
                      )}
                      {permitted.includes('accepted') && canActAsBuyer && (
                        <Button
                          label="Accept delivery"
                          disabled={!!busy}
                          onPress={() => openOrderAction(o, 'accepted')}
                        />
                      )}
                      {permitted.includes('disputed') && canActAsBuyer && (
                        <Button
                          secondary
                          label="Raise dispute"
                          disabled={!!busy}
                          onPress={() => openOrderAction(o, 'disputed')}
                        />
                      )}
                      {permitted.includes('cancel') && (
                        <Button
                          secondary
                          label="Cancel order"
                          disabled={!!busy}
                          onPress={() => openOrderAction(o, 'cancelled')}
                        />
                      )}
                    </View>
                  )}

                  {/* Inline Action Form */}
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
                      <Text style={{ fontWeight: '800', color: C.ink }}>
                        {activeAction.event === 'picked_up'
                          ? 'Record physical pickup (supports partial weight)'
                          : activeAction.event === 'delivered'
                            ? 'Record delivery handoff'
                            : activeAction.event === 'accepted'
                              ? 'Confirm buyer acceptance'
                              : activeAction.event === 'disputed'
                                ? 'Raise weight or quality dispute'
                                : 'Cancel order before pickup'}
                      </Text>

                      {['picked_up', 'delivered', 'accepted'].includes(activeAction.event) && (
                        <>
                          <ChipSelect
                            label="Unit"
                            options={[
                              { value: 'kg', label: 'kg' },
                              { value: 'tonnes', label: 'tonnes' },
                            ]}
                            value={unitInput}
                            onChange={setUnitInput}
                          />
                          <Input
                            label={`Actual weight (${unitInput})`}
                            value={qtyInput}
                            onChangeText={setQtyInput}
                            keyboardType="decimal-pad"
                          />
                        </>
                      )}

                      {activeAction.event === 'picked_up' && (
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                          <View style={{ flex: 1, minWidth: 150 }}>
                            <Input
                              label="Vehicle ref (optional)"
                              value={vehicleRef}
                              onChangeText={setVehicleRef}
                              placeholder="e.g. RJ14-TR-4402"
                            />
                          </View>
                          <View style={{ flex: 1, minWidth: 150 }}>
                            <Input
                              label="Challan / weigh slip ref"
                              value={challanRef}
                              onChangeText={setChallanRef}
                              placeholder="e.g. CH-2026-09"
                            />
                          </View>
                        </View>
                      )}

                      {activeAction.event === 'disputed' && (
                        <>
                          <ChipSelect
                            label="Dispute reason"
                            options={[
                              { value: 'weight_mismatch', label: 'Weight mismatch' },
                              { value: 'quality_mismatch', label: 'Quality / contamination' },
                              { value: 'documentation', label: 'Documentation issue' },
                              { value: 'other', label: 'Other' },
                            ]}
                            value={reasonCode}
                            onChange={setReasonCode}
                          />
                          <Input
                            label="Buyer weighbridge weight (kg, optional)"
                            value={claimedWeight}
                            onChangeText={setClaimedWeight}
                            keyboardType="decimal-pad"
                            placeholder="e.g. 540"
                          />
                        </>
                      )}

                      <Input
                        label="Handoff or dispute note (min 8 chars)"
                        value={actionNote}
                        onChangeText={setActionNote}
                        multiline
                      />

                      <View style={styles.row}>
                        <Button
                          label={busy === o.id ? 'Saving…' : 'Confirm action'}
                          disabled={!!busy || actionNote.trim().length < 8}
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

                  {/* Handoffs & Event History */}
                  {!!o.handoffs?.length && (
                    <View style={{ gap: 4 }}>
                      <Text style={styles.label}>Recorded handoffs</Text>
                      {o.handoffs.map((h) => (
                        <Text key={h.id} style={styles.small}>
                          • {h.stage.toUpperCase()}: {h.recordedWeightKg} kg
                          {h.vehicleRef ? ` · Vehicle ${h.vehicleRef}` : ''}
                          {h.challanRef ? ` · Challan ${h.challanRef}` : ''} — {h.notes}
                        </Text>
                      ))}
                    </View>
                  )}

                  {!!o.events?.length && (
                    <View style={{ gap: 4 }}>
                      <Text style={styles.label}>Order audit trail</Text>
                      {o.events.map((ev) => (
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
        </View>
      )}
    </Shell>
  );
}
