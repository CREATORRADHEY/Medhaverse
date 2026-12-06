import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage, type LedgerResponse, type Lot } from '@/lib/api';
import { useSession } from '@/lib/session';
import {
  Button,
  C,
  EmptyState,
  Input,
  Notice,
  Pill,
  SectionHead,
  Shell,
  styles,
} from '@/components/medha';

export default function Workspace() {
  const { role, organisationId, activeOrganisation } = useSession();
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
        body: { reason: 'Cancelled by seller in workspace' },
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
        eyebrow="ACTION CENTER"
        title={
          role === 'producer'
            ? 'Materials in your care.'
            : role === 'operator'
              ? 'Site operator workspace.'
              : role === 'buyer'
                ? 'Buyer procurement workspace.'
                : role === 'compliance'
                  ? 'Compliance manager workspace.'
                  : 'Internal reviewer workspace.'
        }
        description="Manage site lots, check review feedback, and jump directly to ledger, exchanges, or EPR intake."
      />

      {role === 'reviewer' ? (
        <View style={[styles.card, { maxWidth: 620 }]}>
          <Text style={styles.body}>
            Platform reviewers operate in a separate trust boundary. Open the restricted queue to
            review organisations, submitted lots, order checks, disputes, and EPR assessments.
          </Text>
          <Button label="Open review queue" onPress={() => router.push('/review')} />
        </View>
      ) : (
        <View style={{ gap: 18 }}>
          {!!activeOrganisation && activeOrganisation.status !== 'verified' && (
            <Notice tone={activeOrganisation.status === 'suspended' ? 'error' : 'warn'}>
              Organisation {activeOrganisation.name} is currently {activeOrganisation.status}.{' '}
              {activeOrganisation.status === 'suspended'
                ? 'Trading actions are suspended.'
                : 'Verification is required before lots can be submitted or inquiries sent.'}
            </Notice>
          )}

          {!!error && <Notice error>{error}</Notice>}

          {/* Quick Role Action Bar */}
          <View style={[styles.row, { gap: 10 }]}>
            {canManageLots && (
              <Button label="+ New 4-step listing" onPress={() => router.push('/create')} />
            )}
            <Button secondary label="Site material ledger" onPress={() => router.push('/ledger')} />
            <Button secondary label="Exchanges & orders" onPress={() => router.push('/activity')} />
            <Button
              secondary
              label="Organisation & sites"
              onPress={() => router.push('/organisation')}
            />
            {(role === 'producer' || role === 'compliance') && (
              <Button secondary label="EPR intake" onPress={() => router.push('/epr')} />
            )}
          </View>

          {!!ledger && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              <View style={[styles.card, { flex: 1, minWidth: 180 }]}>
                <Text style={styles.small}>LOT RECORDS</Text>
                <Text style={[styles.heading, { fontSize: 32 }]}>{lots.length}</Text>
              </View>
              <View style={[styles.card, { flex: 1, minWidth: 180 }]}>
                <Text style={styles.small}>ALLOCATED</Text>
                <Text style={[styles.heading, { fontSize: 32 }]}>
                  {ledger.summary.allocatedKg.toLocaleString('en-IN')}{' '}
                  <Text style={{ fontSize: 15 }}>kg</Text>
                </Text>
              </View>
              <View style={[styles.card, { flex: 1, minWidth: 180 }]}>
                <Text style={styles.small}>BUYER ACCEPTED</Text>
                <Text style={[styles.heading, { fontSize: 32 }]}>
                  {ledger.closedExchangeKg.toLocaleString('en-IN')}{' '}
                  <Text style={{ fontSize: 15 }}>kg</Text>
                </Text>
              </View>
            </View>
          )}

          {role === 'buyer' ? (
            <EmptyState
              title="Discover eligible industrial surplus"
              description="Search verified Rajasthan listings by material, city, condition, and quantity, then follow inquiries and deliveries under Exchanges."
              actionLabel="Explore materials"
              onAction={() => router.push('/market')}
            />
          ) : role === 'compliance' ? (
            <EmptyState
              title="Compliance & ledger records"
              description="Inspect site-specific material history in the Ledger or record legal-entity applicability reviews in the EPR workspace."
              actionLabel="Open EPR workspace"
              onAction={() => router.push('/epr')}
            />
          ) : loading ? (
            <Text style={styles.small}>Loading workspace…</Text>
          ) : !lots.length ? (
            <EmptyState
              title="No lots created yet"
              description="Start a 4-step material capture to draft a lot, attach evidence metadata, and submit for human review."
              actionLabel="Create first listing"
              onAction={() => router.push('/create')}
            />
          ) : (
            <View style={{ gap: 12 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
                Company material lots
              </Text>
              {lots.map((lot) => {
                const isEditing = editingId === lot.id;
                const editable = lot.status === 'draft' || lot.status === 'needs_changes';
                return (
                  <View key={lot.id} style={styles.card}>
                    <View style={[styles.row, { justifyContent: 'space-between' }]}>
                      <View style={{ gap: 2 }}>
                        <Text style={{ fontWeight: '800', color: C.ink, fontSize: 18 }}>
                          {lot.material}
                        </Text>
                        <Text style={styles.small}>
                          {lot.siteName || lot.siteId} ({lot.city}) ·{' '}
                          {lot.availableKg.toLocaleString('en-IN')} /{' '}
                          {lot.quantityKg.toLocaleString('en-IN')} kg ·{' '}
                          {lot.measurementBasis || 'estimated'}
                        </Text>
                      </View>
                      <Pill label={lot.status} />
                    </View>

                    {!!lot.reviewReason && (
                      <Notice tone={lot.status === 'needs_changes' ? 'error' : 'info'}>
                        Reviewer note: {lot.reviewReason}
                      </Notice>
                    )}

                    {isEditing && (
                      <View style={{ gap: 10, paddingTop: 6 }}>
                        <Input
                          label="Updated quantity (kg)"
                          value={editQty}
                          onChangeText={setEditQty}
                          keyboardType="decimal-pad"
                        />
                        <Input
                          label="Updated condition"
                          value={editCondition}
                          onChangeText={setEditCondition}
                        />
                        <View style={styles.row}>
                          <Button
                            label={busy === lot.id ? 'Saving…' : 'Save changes'}
                            disabled={!!busy}
                            onPress={() => saveEdit(lot)}
                          />
                          <Button
                            secondary
                            label="Cancel edit"
                            onPress={() => setEditingId(null)}
                          />
                        </View>
                      </View>
                    )}

                    <View style={styles.row}>
                      <Button
                        secondary
                        label="View detail"
                        onPress={() => router.push({ pathname: '/lot', params: { id: lot.id } })}
                      />
                      {editable && !isEditing && (
                        <Button
                          secondary
                          label="Quick edit"
                          onPress={() => {
                            setEditingId(lot.id);
                            setEditQty(String(lot.quantityKg));
                            setEditCondition(lot.condition);
                          }}
                        />
                      )}
                      {editable && (
                        <Button
                          label={busy === lot.id ? 'Submitting…' : 'Submit for review'}
                          disabled={!!busy}
                          onPress={() => submitLot(lot.id)}
                        />
                      )}
                      {(editable || lot.status === 'submitted' || lot.status === 'published') && (
                        <Button
                          secondary
                          label="Cancel lot"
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

          {!!ledger && (
            <Notice>{ledger.note}</Notice>
          )}
        </View>
      )}
    </Shell>
  );
}
