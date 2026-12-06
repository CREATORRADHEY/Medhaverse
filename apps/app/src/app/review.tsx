import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Button, C, Input, Notice, Pill, SectionHead, Shell, styles } from '@/components/medha';

type Queue = {
  lots: {
    id: string;
    material: string;
    categorySlug?: string;
    description: string;
    quantity_kg: number | string;
    measurementBasis?: string;
    requiresClassificationReview?: boolean;
    organisation_id: string;
    organisationName?: string;
    city?: string;
  }[];
  orders: {
    id: string;
    material: string;
    quantity_kg: number | string;
    sellerName?: string;
    buyerName?: string;
    requiresClassificationReview?: boolean;
  }[];
  organisations?: {
    id: string;
    name: string;
    city?: string;
    state?: string;
    registrationRef?: string;
    status: string;
    reviewReason?: string;
  }[];
  disputes?: {
    id: string;
    orderId: string;
    reasonCode: string;
    claimedWeightKg: number | null;
    description: string;
    orderQuantityKg: number | string;
    material: string;
  }[];
  eprAssessments?: {
    id: string;
    organisationId: string;
    organisationName?: string;
    wasteStream: string;
    legalRole: string;
    financialYear: string;
    status: string;
    registrationReference?: string | null;
  }[];
};

export default function Review() {
  const { role } = useSession();
  const [queue, setQueue] = useState<Queue>({ lots: [], orders: [] });
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [eprRules, setEprRules] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [okMsg, setOkMsg] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    if (role !== 'reviewer') return;
    try {
      setQueue(await api<Queue>(role, '/v1/review/queue'));
      setError('');
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [role]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const getReason = (id: string, fallback: string) => reasons[id]?.trim() || fallback;

  const decideLot = async (id: string, decision: 'published' | 'needs_changes') => {
    setBusy(id);
    setError('');
    setOkMsg('');
    try {
      const reason = getReason(
        id,
        decision === 'published'
          ? 'Demonstration reviewer verified listing specification for pilot.'
          : 'Reviewer requested clearer origin and condition details.'
      );
      await api(role, `/v1/lots/${id}/review`, {
        method: 'POST',
        body: { decision, reason },
      });
      setOkMsg(`Lot updated to ${decision}.`);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const approveOrderChecks = async (id: string) => {
    setBusy(id);
    setError('');
    setOkMsg('');
    try {
      await api(role, `/v1/orders/${id}/events`, {
        method: 'POST',
        body: {
          event: 'checks_approved',
          note: getReason(id, 'Illustrative documentation gate approved by demo reviewer.'),
        },
      });
      setOkMsg('Illustrative order documentation check approved.');
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const reviewOrg = async (id: string, decision: 'verified' | 'needs_changes' | 'suspended') => {
    setBusy(id);
    setError('');
    setOkMsg('');
    try {
      await api(role, `/v1/organisations/${id}/review`, {
        method: 'POST',
        body: {
          decision,
          reason: getReason(
            id,
            decision === 'verified'
              ? 'Internal marketplace verification granted (not government accreditation).'
              : 'Reviewer requested updated organisation details.'
          ),
        },
      });
      setOkMsg(`Organisation marked ${decision}.`);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const resolveDispute = async (
    orderId: string,
    event: 'dispute_resolved_accepted' | 'dispute_resolved_cancelled',
    claimedWeightKg?: number | null
  ) => {
    setBusy(orderId);
    setError('');
    try {
      await api(role, `/v1/orders/${orderId}/events`, {
        method: 'POST',
        body: {
          event,
          quantity: claimedWeightKg ?? undefined,
          unit: 'kg',
          note: getReason(orderId, 'Dispute resolved after reviewer check.'),
        },
      });
      setOkMsg('Dispute resolved.');
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const reviewEpr = async (
    id: string,
    status: 'confirmed_applicable' | 'possibly_applicable' | 'not_applicable'
  ) => {
    setBusy(id);
    setError('');
    setOkMsg('');
    try {
      await api(role, `/v1/epr/assessments/${id}/review`, {
        method: 'POST',
        body: {
          status,
          ruleSource: eprRules[id]?.trim() || undefined,
          reviewNotes: getReason(id, 'Reviewed by qualified specialist in pilot queue.'),
        },
      });
      setOkMsg(`EPR assessment updated to ${status}.`);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  return (
    <Shell>
      <SectionHead
        eyebrow="RESTRICTED INTERNAL REVIEW QUEUE"
        title="Decisions require actor, timestamp & reason."
        description="Approve or return submitted listings, illustrative demo order checks, organisation verifications, open disputes, and EPR assessments."
      />

      {role !== 'reviewer' ? (
        <Notice>
          This queue is restricted to MedhaVerse platform reviewers. Switch to Reviewer in the demo
          bar to test reviewer actions.
        </Notice>
      ) : (
        <View style={{ gap: 22 }}>
          {!!error && <Notice error>{error}</Notice>}
          {!!okMsg && <Notice tone="ok">{okMsg}</Notice>}

          {/* Submitted Lots */}
          <View style={{ gap: 10 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
              Listings awaiting review ({queue.lots.length})
            </Text>
            {!queue.lots.length && <Notice>No submitted listings are waiting.</Notice>}
            {queue.lots.map((l) => (
              <View key={l.id} style={styles.card}>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>
                    {l.material} · {Number(l.quantity_kg).toLocaleString('en-IN')} kg
                  </Text>
                  <View style={styles.row}>
                    {l.requiresClassificationReview && (
                      <Pill label="Specialist classification required" tone="bad" />
                    )}
                    <Pill label={l.measurementBasis || 'estimated'} tone="neutral" />
                  </View>
                </View>
                <Text style={styles.small}>
                  {l.organisationName || l.organisation_id} · {l.city || 'Jaipur'} · Category{' '}
                  {l.categorySlug || '—'}
                </Text>
                <Text style={styles.body}>{l.description}</Text>
                <Input
                  label="Decision reason (min 8 chars)"
                  value={reasons[l.id] || ''}
                  onChangeText={(v) => setReasons((prev) => ({ ...prev, [l.id]: v }))}
                  placeholder="Enter classification and evidence check notes"
                />
                <View style={styles.row}>
                  <Button
                    label="Publish demo lot"
                    disabled={!!busy}
                    onPress={() => decideLot(l.id, 'published')}
                  />
                  <Button
                    secondary
                    label="Request changes"
                    disabled={!!busy}
                    onPress={() => decideLot(l.id, 'needs_changes')}
                  />
                </View>
              </View>
            ))}
          </View>

          {/* Pending Order Checks */}
          <View style={{ gap: 10 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
              Order documentation gate ({queue.orders.length})
            </Text>
            {!queue.orders.length && <Notice>No orders are waiting for a document check.</Notice>}
            {queue.orders.map((o) => (
              <View key={o.id} style={styles.card}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>
                  {o.material} · {Number(o.quantity_kg).toLocaleString('en-IN')} kg
                </Text>
                <Text style={styles.small}>
                  {o.sellerName || 'Seller'} → {o.buyerName || 'Buyer'}
                </Text>
                <Notice tone="warn">
                  Demo check is illustrative. Live shipments require verified, non-expired category
                  documents and human sign-off.
                </Notice>
                <Input
                  label="Gate check note"
                  value={reasons[o.id] || ''}
                  onChangeText={(v) => setReasons((prev) => ({ ...prev, [o.id]: v }))}
                  placeholder="Illustrative demo check note"
                />
                <Button
                  label="Approve illustrative demo check"
                  disabled={!!busy}
                  onPress={() => approveOrderChecks(o.id)}
                />
              </View>
            ))}
          </View>

          {/* Organisations awaiting verification */}
          <View style={{ gap: 10 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
              Organisation verifications ({queue.organisations?.length ?? 0})
            </Text>
            {!(queue.organisations?.length ?? 0) && (
              <Notice>No organisations waiting for verification.</Notice>
            )}
            {(queue.organisations ?? []).map((org) => (
              <View key={org.id} style={styles.card}>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>{org.name}</Text>
                  <Pill label={org.status} />
                </View>
                <Text style={styles.small}>
                  {org.city || 'Rajasthan'}, {org.state || 'India'} · Ref:{' '}
                  {org.registrationRef || 'None'}
                </Text>
                <Input
                  label="Verification reason"
                  value={reasons[org.id] || ''}
                  onChangeText={(v) => setReasons((prev) => ({ ...prev, [org.id]: v }))}
                  placeholder="Internal check note (not government accreditation)"
                />
                <View style={styles.row}>
                  <Button
                    label="Verify (internal)"
                    disabled={!!busy}
                    onPress={() => reviewOrg(org.id, 'verified')}
                  />
                  <Button
                    secondary
                    label="Needs changes"
                    disabled={!!busy}
                    onPress={() => reviewOrg(org.id, 'needs_changes')}
                  />
                  <Button
                    secondary
                    label="Suspend"
                    disabled={!!busy}
                    onPress={() => reviewOrg(org.id, 'suspended')}
                  />
                </View>
              </View>
            ))}
          </View>

          {/* Open Disputes */}
          {!!queue.disputes?.length && (
            <View style={{ gap: 10 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
                Open disputes ({queue.disputes.length})
              </Text>
              {queue.disputes.map((d) => (
                <View key={d.id} style={styles.card}>
                  <View style={[styles.row, { justifyContent: 'space-between' }]}>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>
                      {d.material} · {d.reasonCode.replaceAll('_', ' ')}
                    </Text>
                    <Pill label="open" tone="bad" />
                  </View>
                  <Text style={styles.body}>{d.description}</Text>
                  {d.claimedWeightKg != null && (
                    <Text style={styles.small}>
                      Buyer claimed weight: {d.claimedWeightKg} kg (Order reserved:{' '}
                      {Number(d.orderQuantityKg)} kg)
                    </Text>
                  )}
                  <Input
                    label="Resolution note"
                    value={reasons[d.orderId] || ''}
                    onChangeText={(v) => setReasons((prev) => ({ ...prev, [d.orderId]: v }))}
                    placeholder="Explain agreed resolution"
                  />
                  <View style={styles.row}>
                    <Button
                      label="Resolve & accept"
                      disabled={!!busy}
                      onPress={() =>
                        resolveDispute(d.orderId, 'dispute_resolved_accepted', d.claimedWeightKg)
                      }
                    />
                    <Button
                      secondary
                      label="Resolve & reject"
                      disabled={!!busy}
                      onPress={() => resolveDispute(d.orderId, 'dispute_resolved_cancelled')}
                    />
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* EPR Expert Review */}
          <View style={{ gap: 10 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
              EPR applicability reviews ({queue.eprAssessments?.length ?? 0})
            </Text>
            {!(queue.eprAssessments?.length ?? 0) && (
              <Notice>No EPR assessments awaiting review.</Notice>
            )}
            {(queue.eprAssessments ?? []).map((epr) => (
              <View key={epr.id} style={styles.card}>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>
                    {epr.organisationName || epr.organisationId} · {epr.wasteStream}
                  </Text>
                  <Pill label={epr.status} />
                </View>
                <Text style={styles.small}>
                  Role: {epr.legalRole} · FY {epr.financialYear} · Ref:{' '}
                  {epr.registrationReference || 'None'}
                </Text>
                <Input
                  label="Statutory rule source (required to confirm applicability)"
                  value={eprRules[epr.id] || ''}
                  onChangeText={(v) => setEprRules((prev) => ({ ...prev, [epr.id]: v }))}
                  placeholder="e.g. Plastic Waste Management Rules 2016 (Schedule II)"
                />
                <Input
                  label="Specialist review notes"
                  value={reasons[epr.id] || ''}
                  onChangeText={(v) => setReasons((prev) => ({ ...prev, [epr.id]: v }))}
                  placeholder="Document basis for classification"
                />
                <View style={styles.row}>
                  <Button
                    label="Confirm applicable"
                    disabled={!!busy}
                    onPress={() => reviewEpr(epr.id, 'confirmed_applicable')}
                  />
                  <Button
                    secondary
                    label="Possibly applicable"
                    disabled={!!busy}
                    onPress={() => reviewEpr(epr.id, 'possibly_applicable')}
                  />
                  <Button
                    secondary
                    label="Not applicable"
                    disabled={!!busy}
                    onPress={() => reviewEpr(epr.id, 'not_applicable')}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </Shell>
  );
}
