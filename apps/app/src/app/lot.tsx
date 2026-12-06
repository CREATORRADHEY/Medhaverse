import { useCallback, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { api, createIdempotencyKey, errorMessage, type LotDetail } from '@/lib/api';
import { useSession } from '@/lib/session';
import {
  Button,
  C,
  ChipSelect,
  FONT,
  Input,
  Notice,
  Pill,
  SectionHead,
  Shell,
  UI_FONT,
  styles,
} from '@/components/medha';

export default function LotDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { role, organisationId, activeOrganisation } = useSession();

  const [lot, setLot] = useState<LotDetail | null>(null);
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<'kg' | 'tonnes'>('kg');
  const [message, setMessage] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await api<LotDetail>(role, `/v1/lots/${encodeURIComponent(id)}`);
      setLot(data);
    } catch (e) {
      setError(errorMessage(e));
      setLot(null);
    } finally {
      setLoading(false);
    }
  }, [id, role]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const inquire = async () => {
    if (!lot || !organisationId) return;
    setBusy(true);
    setError('');
    setDone('');
    try {
      await api(role, `/v1/lots/${lot.id}/inquiries`, {
        method: 'POST',
        organisationId,
        idempotencyKey: createIdempotencyKey(`inq-${lot.id}`),
        body: {
          buyerId: organisationId,
          quantity: Number(quantity),
          unit,
          ...(message.trim().length >= 2 ? { message: message.trim() } : {}),
        },
      });
      setDone('Request sent to seller. Track approval and pickup under Orders.');
      setQuantity('');
      setMessage('');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submitDraft = async () => {
    if (!lot) return;
    setBusy(true);
    setError('');
    try {
      await api(role, `/v1/lots/${lot.id}/submit`, { method: 'POST', organisationId });
      await load();
      setDone('Lot submitted for review.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const isOwnOrg = !!organisationId && lot?.organisationId === organisationId;
  const canInquire = (role === 'buyer' || (role === 'producer' && !isOwnOrg)) && !!organisationId;
  const qtyNum = Number(quantity);
  const reqKg = Number.isFinite(qtyNum) && qtyNum > 0 ? (unit === 'tonnes' ? qtyNum * 1000 : qtyNum) : 0;
  const estOrderInr =
    lot && lot.pricePerKg != null && reqKg > 0 ? Math.round(reqKg * lot.pricePerKg) : null;

  return (
    <Shell>
      <Button
        secondary
        label="← All scrap lots"
        onPress={() => router.push('/market')}
        style={{ alignSelf: 'flex-start', marginBottom: 16 }}
      />

      {!!error && <Notice error>{error}</Notice>}
      {loading && !lot && !error && <Text style={styles.small}>Loading lot details…</Text>}

      {!!lot && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
          <View style={[styles.card, { flex: 2, minWidth: 290 }]}>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <View style={[styles.row, { gap: 8 }]}>
                <Pill label={lot.status} />
                {lot.isIllustrative && <Pill label="Sample" tone="warn" />}
                {lot.requiresClassificationReview && (
                  <Pill label="Specialist Check" tone="bad" />
                )}
              </View>
              <Text style={styles.small}>
                {lot.city} · {lot.state}
              </Text>
            </View>

            <SectionHead
              eyebrow={lot.categoryLabel || lot.categorySlug}
              title={lot.material}
              description={lot.condition}
            />

            {!!lot.reviewReason && (
              <Notice tone={lot.status === 'needs_changes' ? 'error' : 'info'}>
                Note: {lot.reviewReason}
              </Notice>
            )}

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
              <View style={{ minWidth: 150, flex: 1 }}>
                <Text style={styles.small}>AVAILABLE STOCK</Text>
                <Text style={[styles.heading, { fontSize: 28 }]}>
                  {lot.availableKg.toLocaleString('en-IN')} kg
                </Text>
                <Text style={styles.small}>
                  Min {(lot.minQuantityKg ?? 1).toLocaleString('en-IN')} kg · {lot.measurementBasis || 'measured'}
                </Text>
              </View>

              <View style={{ minWidth: 150, flex: 1 }}>
                <Text style={styles.small}>RATE</Text>
                <Text style={[styles.heading, { fontSize: 28, color: C.accentText }]}>
                  {lot.pricePerKg === null ? 'On request' : `₹${lot.pricePerKg}/kg`}
                </Text>
                {lot.pricePerKg !== null && (
                  <Text style={styles.small}>
                    Full lot est. ₹{Math.round(lot.availableKg * lot.pricePerKg).toLocaleString('en-IN')}
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.divider} />

            <View style={{ gap: 6 }}>
              <Text style={styles.body}>
                Pickup unit: {lot.siteName || `${lot.city} cluster`}
                {lot.industrialArea ? ` (${lot.industrialArea})` : ''}
              </Text>
              <Text style={styles.body}>
                Timings: {lot.availabilityWindow || 'Mon–Sat, business hours'}
              </Text>
            </View>

            <Pressable
              onPress={() => setShowDetails((v) => !v)}
              style={{ minHeight: 36, justifyContent: 'center' }}
            >
              <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.accentText }}>
                {showDetails ? 'Hide notes, slips & timeline −' : 'View notes, slips & timeline +'}
              </Text>
            </Pressable>

            {showDetails && (
              <View style={{ gap: 12 }}>
                <Text style={styles.small}>{lot.description}</Text>

                {!!lot.evidence?.length ? (
                  <View style={{ gap: 8 }}>
                    <Text style={styles.label}>Attached slips & photos</Text>
                    {lot.evidence.map((ev) => (
                      <View
                        key={ev.id}
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          backgroundColor: C.soft,
                          borderWidth: 1,
                          borderColor: C.line,
                          gap: 4,
                        }}
                      >
                        <View style={[styles.row, { justifyContent: 'space-between' }]}>
                          <Text style={{ fontWeight: '700', color: C.ink }}>{ev.title}</Text>
                          <Pill label={ev.status} />
                        </View>
                        <Text style={styles.small}>
                          {ev.docType} · {ev.fileName}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.small}>
                    {lot.evidenceCount
                      ? `${lot.evidenceCount} file(s) verified internally.`
                      : 'No slips attached yet.'}
                  </Text>
                )}

                {!!lot.events?.length && (
                  <View style={{ gap: 4 }}>
                    <Text style={styles.label}>Timeline</Text>
                    {lot.events.map((ev) => (
                      <Text key={ev.id} style={styles.small}>
                        • {ev.eventType.replaceAll('_', ' ')} — {ev.details}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            )}

            {isOwnOrg && (lot.status === 'draft' || lot.status === 'needs_changes') && (
              <View style={[styles.row, { marginTop: 8 }]}>
                <Button
                  label={busy ? 'Submitting…' : 'Submit for review'}
                  onPress={submitDraft}
                  disabled={busy}
                />
              </View>
            )}
          </View>

          <View style={[styles.card, { flex: 1, minWidth: 270, alignSelf: 'flex-start' }]}>
            <Text style={{ fontFamily: FONT.bold, fontSize: 22, color: C.ink }}>Book Stock</Text>

            {lot.status !== 'published' ? (
              <Notice>Only live lots with available stock can be requested.</Notice>
            ) : !canInquire ? (
              <Notice>
                {isOwnOrg
                  ? 'This is your company’s lot. Switch role to Scrap Buyer (top bar) to test booking.'
                  : 'Switch role to Scrap Buyer (top bar) to request this lot.'}
              </Notice>
            ) : activeOrganisation && activeOrganisation.status !== 'verified' ? (
              <Notice error>
                {activeOrganisation.name} is {activeOrganisation.status}. Verified company status is needed to send requests.
              </Notice>
            ) : (
              <>
                <ChipSelect
                  label="Unit"
                  options={[
                    { value: 'kg', label: 'kg' },
                    { value: 'tonnes', label: 'Tonnes' },
                  ]}
                  value={unit}
                  onChange={setUnit}
                />

                {unit === 'kg' && (
                  <View style={[styles.row, { gap: 8 }]}>
                    {[
                      { label: `Min ${(lot.minQuantityKg ?? 100)} kg`, val: String(lot.minQuantityKg ?? 100) },
                      { label: `Half ${Math.round(lot.availableKg / 2)} kg`, val: String(Math.round(lot.availableKg / 2)) },
                      { label: `Full ${lot.availableKg} kg`, val: String(lot.availableKg) },
                    ].map((preset) => (
                      <Pressable
                        key={preset.label}
                        onPress={() => setQuantity(preset.val)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 999,
                          backgroundColor: quantity === preset.val ? C.accentPale : C.soft,
                          borderWidth: 1,
                          borderColor: quantity === preset.val ? C.accent : C.line,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: UI_FONT,
                            fontSize: 12,
                            fontWeight: '700',
                            color: quantity === preset.val ? C.accentText : C.ink,
                          }}
                        >
                          {preset.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                <Input
                  label={`Quantity needed (${unit})`}
                  value={quantity}
                  onChangeText={setQuantity}
                  keyboardType="decimal-pad"
                  placeholder={unit === 'kg' ? `e.g. ${lot.minQuantityKg ?? 200}` : 'e.g. 0.5'}
                />

                {estOrderInr !== null && (
                  <View style={{ backgroundColor: C.accentPale, borderRadius: 12, padding: 12 }}>
                    <Text style={{ fontFamily: UI_FONT, fontSize: 14, fontWeight: '700', color: C.accentText }}>
                      Est. value: ₹{estOrderInr.toLocaleString('en-IN')}
                    </Text>
                  </View>
                )}

                <Input
                  label="Pickup note (optional)"
                  value={message}
                  onChangeText={setMessage}
                  placeholder="e.g. Truck pickup tomorrow 11 AM"
                />

                <Button
                  label={busy ? 'Sending…' : 'Send Booking Request'}
                  onPress={inquire}
                  disabled={busy || !Number(quantity)}
                />
              </>
            )}

            {!!done && (
              <View style={{ gap: 10 }}>
                <Notice tone="ok">{done}</Notice>
                <Button secondary label="Open Orders →" onPress={() => router.push('/activity')} />
              </View>
            )}
          </View>
        </View>
      )}
    </Shell>
  );
}
