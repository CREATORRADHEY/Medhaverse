import { useCallback, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { api, createIdempotencyKey, errorMessage, type LotDetail } from '@/lib/api';
import { useSession } from '@/lib/session';
import {
  Button,
  C,
  ChipSelect,
  Input,
  Notice,
  Pill,
  SectionHead,
  Shell,
  styles,
} from '@/components/medha';

export default function LotDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { role, organisationId, activeOrganisation } = useSession();

  const [lot, setLot] = useState<LotDetail | null>(null);
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<'kg' | 'tonnes'>('kg');
  const [message, setMessage] = useState('');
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
          message,
        },
      });
      setDone('Inquiry submitted. Follow producer acceptance and order checks under Exchanges.');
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

  return (
    <Shell>
      <Button
        secondary
        label="← Back to materials"
        onPress={() => router.push('/market')}
        style={{ alignSelf: 'flex-start', marginBottom: 20 }}
      />

      {!!error && <Notice error>{error}</Notice>}
      {loading && !lot && !error && <Text style={styles.small}>Loading material details…</Text>}

      {!!lot && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
          {/* Main Specification */}
          <View style={[styles.card, { flex: 2, minWidth: 290 }]}>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <View style={[styles.row, { gap: 8 }]}>
                <Pill label={lot.status} />
                {lot.isIllustrative && <Pill label="Illustrative Demo" tone="warn" />}
                {lot.requiresClassificationReview && (
                  <Pill label="Classification Review Needed" tone="bad" />
                )}
              </View>
              <Text style={styles.small}>
                {lot.city} · {lot.state}
              </Text>
            </View>

            <SectionHead
              eyebrow={lot.categoryLabel || lot.categorySlug}
              title={lot.material}
              description={lot.description}
            />

            {!!lot.reviewReason && (
              <Notice tone={lot.status === 'needs_changes' ? 'error' : 'info'}>
                Reviewer note: {lot.reviewReason}
              </Notice>
            )}

            <View style={styles.divider} />

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
              <View style={{ minWidth: 160, flex: 1 }}>
                <Text style={styles.label}>Available quantity</Text>
                <Text style={[styles.heading, { fontSize: 28 }]}>
                  {lot.availableKg.toLocaleString('en-IN')} kg
                </Text>
                <Text style={styles.small}>
                  Submitted: {lot.submittedQuantity?.toLocaleString('en-IN') ?? lot.quantityKg}{' '}
                  {lot.submittedUnit || 'kg'} ({lot.measurementBasis || 'estimated'})
                </Text>
              </View>

              <View style={{ minWidth: 160, flex: 1 }}>
                <Text style={styles.label}>Indicative price</Text>
                <Text style={[styles.heading, { fontSize: 28 }]}>
                  {lot.pricePerKg === null ? 'On inquiry' : `₹${lot.pricePerKg}/kg`}
                </Text>
                <Text style={styles.small}>
                  Min order {(lot.minQuantityKg ?? 1).toLocaleString('en-IN')} kg · Currency INR
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={{ gap: 8 }}>
              <Text style={styles.label}>Origin & condition</Text>
              <Text style={styles.body}>Origin: {lot.origin || 'Industrial line'}</Text>
              <Text style={styles.body}>Condition: {lot.condition}</Text>
              <Text style={styles.body}>
                Availability: {lot.availabilityWindow || 'Scheduled pickup'}
              </Text>
              <Text style={styles.body}>
                Site: {lot.siteName || `${lot.city} cluster`}
                {lot.industrialArea ? ` (${lot.industrialArea})` : ''}
              </Text>
            </View>

            {!!lot.evidence?.length ? (
              <View style={{ gap: 8, marginTop: 6 }}>
                <Text style={styles.label}>Supporting evidence metadata (organisation / reviewer view)</Text>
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
                      {ev.expiresAt ? ` · Expires ${new Date(ev.expiresAt).toLocaleDateString()}` : ''}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Notice>
                {lot.evidenceCount
                  ? `${lot.evidenceCount} supporting evidence file(s) attached. Private company files are restricted to permitted exchange steps and reviewers.`
                  : 'No evidence files attached yet. Ask for supporting documents and a sample before confirming transport.'}
              </Notice>
            )}

            {!!lot.events?.length && (
              <View style={{ gap: 6, marginTop: 6 }}>
                <Text style={styles.label}>Lot audit history</Text>
                {lot.events.map((ev) => (
                  <Text key={ev.id} style={styles.small}>
                    • {ev.eventType.replaceAll('_', ' ')} — {ev.details}
                  </Text>
                ))}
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

          {/* Inquiry / Side Action Card */}
          <View style={[styles.card, { flex: 1, minWidth: 270, alignSelf: 'flex-start' }]}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>Start an inquiry</Text>

            {lot.status !== 'published' ? (
              <Notice>
                Only published lots with available quantity can receive new buyer inquiries.
              </Notice>
            ) : !canInquire ? (
              <Notice>
                {isOwnOrg
                  ? 'You cannot inquire on your own organisation’s lot. Switch to Buyer in the demo bar to test the buyer journey.'
                  : 'Switch to Buyer in the demo bar to send an inquiry.'}
              </Notice>
            ) : activeOrganisation && activeOrganisation.status !== 'verified' ? (
              <Notice error>
                Your active organisation ({activeOrganisation.name}) has status{' '}
                {activeOrganisation.status}. Only verified organisations can submit inquiries.
              </Notice>
            ) : (
              <>
                <ChipSelect
                  label="Unit"
                  options={[
                    { value: 'kg', label: 'kg' },
                    { value: 'tonnes', label: 'tonnes' },
                  ]}
                  value={unit}
                  onChange={setUnit}
                />
                <Input
                  label={`Quantity requested (${unit})`}
                  value={quantity}
                  onChangeText={setQuantity}
                  keyboardType="decimal-pad"
                  placeholder={unit === 'kg' ? 'e.g. 600' : 'e.g. 0.6'}
                />
                <Input
                  label="Message to producer"
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  placeholder="Describe your specification check, sample request, and proposed pickup window."
                />
                <Button
                  label={busy ? 'Sending…' : 'Send inquiry'}
                  onPress={inquire}
                  disabled={busy || !Number(quantity) || message.trim().length < 10}
                />
              </>
            )}

            {!!done && <Notice tone="ok">{done}</Notice>}
          </View>
        </View>
      )}
    </Shell>
  );
}
