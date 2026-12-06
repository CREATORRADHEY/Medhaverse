import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage, type Category, type LedgerResponse, type Site } from '@/lib/api';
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

export default function LedgerScreen() {
  const { role, organisationId } = useSession();
  const [ledger, setLedger] = useState<LedgerResponse | null>(null);
  const [sites, setSites] = useState<Site[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [siteFilter, setSiteFilter] = useState('');

  const [siteId, setSiteId] = useState('jaipur');
  const [categorySlug, setCategorySlug] = useState('corrugated-cardboard');
  const [eventType, setEventType] = useState<
    'generated_measured' | 'generated_estimated' | 'processed_confirmed'
  >('generated_measured');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<'kg' | 'tonnes'>('kg');
  const [evidenceId, setEvidenceId] = useState('');
  const [note, setNote] = useState('');

  const [error, setError] = useState('');
  const [okMsg, setOkMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!organisationId || role === 'reviewer') return;
    setError('');
    try {
      const siteQuery = siteFilter ? `&siteId=${encodeURIComponent(siteFilter)}` : '';
      const [l, s, c] = await Promise.all([
        api<LedgerResponse>(
          role,
          `/v1/ledger?organisationId=${encodeURIComponent(organisationId)}${siteQuery}`
        ),
        api<{ items: Site[] }>(role, `/v1/sites?organisationId=${encodeURIComponent(organisationId)}`),
        api<{ items: Category[] }>(role, '/v1/categories'),
      ]);
      setLedger(l);
      setSites(s.items);
      setCategories(c.items);
      const firstAllowed = s.items.find((x) => x.assigned !== false);
      if (firstAllowed) setSiteId(firstAllowed.id);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [organisationId, role, siteFilter]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const recordEvent = async () => {
    if (!organisationId) return;
    setBusy(true);
    setError('');
    setOkMsg('');
    try {
      await api(role, '/v1/ledger/events', {
        method: 'POST',
        organisationId,
        body: {
          organisationId,
          siteId,
          categorySlug,
          eventType,
          quantity: Number(quantity),
          unit,
          evidenceId: evidenceId.trim() || undefined,
          note: note.trim(),
        },
      });
      setQuantity('');
      setNote('');
      setEvidenceId('');
      setOkMsg(`Recorded ${eventType.replaceAll('_', ' ')} event in site ledger.`);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const canWriteLedger = role === 'producer' || role === 'operator' || role === 'compliance';

  return (
    <Shell>
      <SectionHead
        eyebrow="SITE MATERIAL LEDGER"
        title="Separate measurement, handoff & processing."
        description="Site-specific, stream-specific append-only history. User-entered generation is self-reported until backed by evidence, and pickup never implies final recycling."
      />

      {role === 'reviewer' ? (
        <Notice>Switch to an organisation role (Producer, Operator, Compliance, or Buyer) to inspect a tenant ledger.</Notice>
      ) : (
        <View style={{ gap: 20 }}>
          {!!error && <Notice error>{error}</Notice>}
          {!!okMsg && <Notice tone="ok">{okMsg}</Notice>}

          {sites.length > 0 && (
            <ChipSelect
              label="Filter by site"
              options={[
                { value: '', label: 'All accessible sites' },
                ...sites.map((s) => ({ value: s.id, label: `${s.name} (${s.city})` })),
              ]}
              value={siteFilter}
              onChange={setSiteFilter}
            />
          )}

          {!!ledger && (
            <>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {[
                  ['Generated (measured)', ledger.summary.generatedMeasuredKg],
                  ['Generated (estimated)', ledger.summary.generatedEstimatedKg],
                  ['Listed', ledger.summary.listedKg],
                  ['Allocated', ledger.summary.allocatedKg],
                  ['Picked up', ledger.summary.pickedUpKg],
                  ['Delivered', ledger.summary.deliveredKg],
                  ['Accepted', ledger.summary.acceptedKg],
                  ['Rejected', ledger.summary.rejectedKg],
                  ['Processed confirmed', ledger.summary.processedConfirmedKg],
                ].map(([label, val]) => (
                  <View key={String(label)} style={[styles.card, { flexBasis: 165, flexGrow: 1, padding: 14 }]}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: C.muted, textTransform: 'uppercase' }}>
                      {label}
                    </Text>
                    <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink }}>
                      {Number(val).toLocaleString('en-IN')} kg
                    </Text>
                  </View>
                ))}
              </View>

              <Notice>{ledger.note}</Notice>
            </>
          )}

          {canWriteLedger && (
            <View style={[styles.card, { gap: 14 }]}>
              <Text style={{ fontSize: 19, fontWeight: '800', color: C.ink }}>
                Record site material event
              </Text>
              <ChipSelect
                label="Event type"
                options={[
                  { value: 'generated_measured', label: 'Generated (measured)' },
                  { value: 'generated_estimated', label: 'Generated (estimated)' },
                  { value: 'processed_confirmed', label: 'Processed confirmed (requires evidence ID)' },
                ]}
                value={eventType}
                onChange={setEventType}
              />
              {sites.length > 0 && (
                <ChipSelect
                  label="Site"
                  options={sites
                    .filter((s) => s.assigned !== false)
                    .map((s) => ({ value: s.id, label: `${s.name} (${s.city})` }))}
                  value={siteId}
                  onChange={setSiteId}
                />
              )}
              {categories.length > 0 && (
                <ChipSelect
                  label="Stream / category"
                  options={categories.map((c) => ({ value: c.slug, label: c.label }))}
                  value={categorySlug}
                  onChange={setCategorySlug}
                />
              )}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                <View style={{ flex: 1, minWidth: 160 }}>
                  <Input
                    label={`Quantity (${unit})`}
                    value={quantity}
                    onChangeText={setQuantity}
                    keyboardType="decimal-pad"
                    placeholder="e.g. 500"
                  />
                </View>
                <View style={{ flex: 1, minWidth: 180 }}>
                  <ChipSelect
                    label="Unit"
                    options={[
                      { value: 'kg', label: 'kg' },
                      { value: 'tonnes', label: 'tonnes' },
                    ]}
                    value={unit}
                    onChange={setUnit}
                  />
                </View>
              </View>
              {eventType === 'processed_confirmed' && (
                <Input
                  label="Supporting evidence ID (required)"
                  value={evidenceId}
                  onChangeText={setEvidenceId}
                  placeholder="Enter verified evidence record ID"
                />
              )}
              <Input
                label="Measurement basis & note"
                value={note}
                onChangeText={setNote}
                placeholder="Describe weighbridge ticket, shift log, or recycler confirmation."
              />
              <Button
                label={busy ? 'Recording…' : 'Append to site ledger'}
                disabled={busy || !Number(quantity) || note.trim().length < 6}
                onPress={recordEvent}
              />
            </View>
          )}

          {/* Event Log */}
          <View style={{ gap: 10 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
              Append-only event history ({ledger?.events.length ?? 0})
            </Text>
            {!(ledger?.events.length ?? 0) && (
              <Notice>No ledger events recorded for this filter yet.</Notice>
            )}
            {(ledger?.events ?? []).map((ev) => (
              <View key={ev.id} style={[styles.card, { padding: 16, gap: 6 }]}>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <View style={styles.row}>
                    <Pill label={ev.eventType} />
                    <Pill label={ev.measurementBasis} tone="neutral" />
                  </View>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>
                    {ev.quantityKg.toLocaleString('en-IN')} kg
                  </Text>
                </View>
                <Text style={styles.small}>
                  {ev.siteName || ev.siteId || 'Site'} · Stream {ev.streamKey} · Submitted{' '}
                  {ev.submittedQuantity} {ev.submittedUnit}
                </Text>
                <Text style={styles.body}>{ev.note}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </Shell>
  );
}
