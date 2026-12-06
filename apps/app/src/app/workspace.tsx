import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Text, useWindowDimensions, View } from 'react-native';
import { api, errorMessage, type LedgerResponse, type Lot } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import {
  Button,
  C,
  EmptyState,
  FONT,
  Input,
  Notice,
  Pill,
  SectionHead,
  Shell,
  styles,
} from '@/components/medha';

export default function Workspace() {
  const { width } = useWindowDimensions();
  const isCompact = width < 700;
  const { role, organisationId, activeOrganisation } = useSession();
  const { t } = useI18n();
  const [lots, setLots] = useState<Lot[]>([]);
  const [ledger, setLedger] = useState<LedgerResponse | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCondition, setEditCondition] = useState('');
  const [editQty, setEditQty] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!organisationId || role === 'reviewer') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [lotsRes, ledgerRes] = await Promise.all([
        api<{ items: Lot[] }>(role, `/v1/lots?organisationId=${encodeURIComponent(organisationId)}`),
        role === 'producer' || role === 'operator' || role === 'compliance'
          ? api<LedgerResponse>(role, `/v1/ledger?organisationId=${encodeURIComponent(organisationId)}`)
          : Promise.resolve(null),
      ]);
      setLots(lotsRes.items);
      setLedger(ledgerRes);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [organisationId, role]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const submitLot = async (id: string) => {
    setBusy(id);
    setError('');
    try {
      await api(role, `/v1/lots/${id}/submit`, { method: 'POST', organisationId });
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const cancelLot = async (id: string) => {
    setBusy(id);
    setError('');
    try {
      await api(role, `/v1/lots/${id}/cancel`, {
        method: 'POST',
        organisationId,
        body: { reason: 'Cancelled by seller' },
      });
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const saveEdit = async (lot: Lot) => {
    setBusy(lot.id);
    setError('');
    try {
      await api(role, `/v1/lots/${lot.id}`, {
        method: 'PATCH',
        organisationId,
        body: {
          condition: editCondition.trim() || lot.condition,
          quantity: Number(editQty) || lot.quantityKg,
          unit: 'kg',
          version: lot.version,
        },
      });
      setEditingId(null);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const canManageLots = role === 'producer' || role === 'operator';

  return (
    <Shell>
      <SectionHead
        eyebrow={t.lotsEyebrow}
        title={
          role === 'buyer'
            ? t.lotsTitleBuyer
            : role === 'compliance'
              ? t.lotsTitleCompliance
              : role === 'reviewer'
                ? t.lotsTitleReviewer
                : t.lotsTitleOwner
        }
        description={t.lotsDesc}
      />

      {role === 'reviewer' ? (
        <View style={[styles.card, { maxWidth: 560 }]}>
          <Text style={styles.body}>Open Review Queue to approve lots, checks, and companies.</Text>
          <Button label="Open review queue" onPress={() => router.push('/review')} />
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          {!!activeOrganisation && activeOrganisation.status !== 'verified' && (
            <Notice tone={activeOrganisation.status === 'suspended' ? 'error' : 'warn'}>
              {activeOrganisation.name} is {activeOrganisation.status}. Verification is needed before posting live lots.
            </Notice>
          )}

          {!!error && <Notice error>{error}</Notice>}

          <View style={[styles.row, { gap: 8 }]}>
            {canManageLots && <Button label={t.postScrapBtn} onPress={() => router.push('/create')} />}
            <Button secondary label={t.stockLogBtn} onPress={() => router.push('/ledger')} />
            <Button secondary label={t.companySitesBtn} onPress={() => router.push('/organisation')} />
            {(role === 'producer' || role === 'compliance') && (
              <Button secondary label={t.eprIntakeBtn} onPress={() => router.push('/epr')} />
            )}
          </View>

          {!!ledger && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <View style={[styles.card, { flex: 1, minWidth: isCompact ? 100 : 160, padding: isCompact ? 12 : 18 }]}>
                <Text style={styles.small}>{t.totalLotsStat}</Text>
                <Text style={[styles.heading, { fontSize: isCompact ? 22 : 30 }]}>{lots.length}</Text>
              </View>
              <View style={[styles.card, { flex: 1, minWidth: isCompact ? 100 : 160, padding: isCompact ? 12 : 18 }]}>
                <Text style={styles.small}>{t.bookedStat}</Text>
                <Text style={[styles.heading, { fontSize: isCompact ? 22 : 30 }]}>
                  {ledger.summary.allocatedKg.toLocaleString('en-IN')}{' '}
                  <Text style={{ fontSize: 13 }}>kg</Text>
                </Text>
              </View>
              <View style={[styles.card, { flex: 1, minWidth: isCompact ? 100 : 160, padding: isCompact ? 12 : 18 }]}>
                <Text style={styles.small}>{t.acceptedStat}</Text>
                <Text style={[styles.heading, { fontSize: isCompact ? 22 : 30, color: C.accentText }]}>
                  {ledger.closedExchangeKg.toLocaleString('en-IN')}{' '}
                  <Text style={{ fontSize: 13 }}>kg</Text>
                </Text>
              </View>
            </View>
          )}

          {role === 'buyer' ? (
            <EmptyState
              title="Ready to buy sorted scrap?"
              description="Search live lots in Buy Scrap or track your bookings under Orders."
              actionLabel={t.browseLotsBtn}
              onAction={() => router.push('/market')}
            />
          ) : role === 'compliance' ? (
            <EmptyState
              title="Compliance & Site Records"
              description="Open EPR Intake for applicability or check site stock logs."
              actionLabel={t.eprIntakeBtn}
              onAction={() => router.push('/epr')}
            />
          ) : loading ? (
            <Text style={styles.small}>Loading…</Text>
          ) : !lots.length ? (
            <EmptyState
              title="No lots posted yet"
              description="Post your factory scrap material, weight, and rate per kg in one screen."
              actionLabel={t.postScrapBtn}
              onAction={() => router.push('/create')}
            />
          ) : (
            <View style={{ gap: 12 }}>
              {lots.map((lot) => {
                const isEditing = editingId === lot.id;
                const editable = lot.status === 'draft' || lot.status === 'needs_changes';
                return (
                  <View key={lot.id} style={styles.card}>
                    <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
                      <View style={{ gap: 2, flex: 1 }}>
                        <Text style={{ fontFamily: FONT.bold, color: C.ink, fontSize: 19 }}>
                          {lot.material}
                        </Text>
                        <Text style={styles.small}>
                          {lot.siteName || lot.siteId} ({lot.city}) ·{' '}
                          {lot.availableKg.toLocaleString('en-IN')} /{' '}
                          {lot.quantityKg.toLocaleString('en-IN')} kg
                          {lot.pricePerKg != null ? ` · ₹${lot.pricePerKg}/kg` : ''}
                        </Text>
                      </View>
                      <Pill label={lot.status} />
                    </View>

                    {!!lot.reviewReason && (
                      <Notice tone={lot.status === 'needs_changes' ? 'error' : 'info'}>
                        {lot.reviewReason}
                      </Notice>
                    )}

                    {isEditing && (
                      <View style={{ gap: 10, paddingTop: 6 }}>
                        <Input
                          label="Quantity (kg)"
                          value={editQty}
                          onChangeText={setEditQty}
                          keyboardType="decimal-pad"
                        />
                        <Input
                          label="Condition"
                          value={editCondition}
                          onChangeText={setEditCondition}
                        />
                        <View style={styles.row}>
                          <Button
                            label={busy === lot.id ? '…' : 'Save'}
                            disabled={!!busy}
                            onPress={() => saveEdit(lot)}
                          />
                          <Button secondary label={t.closeBtn} onPress={() => setEditingId(null)} />
                        </View>
                      </View>
                    )}

                    <View style={styles.row}>
                      <Button
                        secondary
                        label="Open"
                        onPress={() => router.push({ pathname: '/lot', params: { id: lot.id } })}
                      />
                      {editable && !isEditing && (
                        <Button
                          secondary
                          label="Edit"
                          onPress={() => {
                            setEditingId(lot.id);
                            setEditQty(String(lot.quantityKg));
                            setEditCondition(lot.condition);
                          }}
                        />
                      )}
                      {editable && (
                        <Button
                          label={busy === lot.id ? '…' : 'Submit'}
                          disabled={!!busy}
                          onPress={() => submitLot(lot.id)}
                        />
                      )}
                      {(editable || lot.status === 'submitted' || lot.status === 'published') && (
                        <Button
                          secondary
                          label={t.cancelBtn}
                          disabled={!!busy}
                          onPress={() => cancelLot(lot.id)}
                        />
                      )}
                    </View>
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
