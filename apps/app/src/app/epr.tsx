import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, useWindowDimensions, View } from 'react-native';
import { api, errorMessage, type Category, type EprAssessment } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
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

export default function Epr() {
  const { width } = useWindowDimensions();
  const isCompact = width < 700;
  const { role, organisationId } = useSession();
  const { t } = useI18n();
  const [items, setItems] = useState<EprAssessment[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [wasteStream, setWasteStream] = useState('');
  const [categorySlug, setCategorySlug] = useState('corrugated-cardboard');
  const [legalRole, setLegalRole] = useState('');
  const [year, setYear] = useState('2026-27');
  const [registrationReference, setRegistrationReference] = useState('');
  const [supportingNotes, setSupportingNotes] = useState('');
  const [initialStatus, setInitialStatus] = useState<'needs_expert_review' | 'possibly_applicable'>(
    'needs_expert_review'
  );

  const [error, setError] = useState('');
  const [okMsg, setOkMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ items: Category[] }>(role, '/v1/categories')
      .then((r) => setCategories(r.items))
      .catch(() => {});
  }, [role]);

  const canAccessEpr = role === 'producer' || role === 'compliance';

  const load = useCallback(async () => {
    if (!organisationId || !canAccessEpr) return;
    setError('');
    try {
      const r = await api<{ items: EprAssessment[] }>(
        role,
        `/v1/epr/assessments?organisationId=${encodeURIComponent(organisationId)}`
      );
      setItems(r.items);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [role, organisationId, canAccessEpr]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const add = async () => {
    if (!organisationId) return;
    setBusy(true);
    setError('');
    setOkMsg('');
    try {
      await api(role, '/v1/epr/assessments', {
        method: 'POST',
        organisationId,
        body: {
          organisationId,
          wasteStream: wasteStream.trim(),
          categorySlug,
          legalRole: legalRole.trim(),
          financialYear: year.trim(),
          registrationReference: registrationReference.trim() || undefined,
          supportingNotes: supportingNotes.trim() || undefined,
          initialStatus,
        },
      });
      setWasteStream('');
      setLegalRole('');
      setRegistrationReference('');
      setSupportingNotes('');
      setOkMsg('EPR applicability intake saved for specialist human review.');
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell>
      <SectionHead
        eyebrow={t.eprEyebrow}
        title={t.eprTitle}
        description={t.eprDesc}
      />

      <View style={{ marginBottom: 18 }}>
        <Notice>
          MedhaVerse does not calculate EPR obligations from scrap weights, does not issue official
          EPR certificates, and does not submit government filings. Trading on MedhaVerse never
          constitutes EPR compliance.
        </Notice>
      </View>

      {!!error && <Notice error>{error}</Notice>}
      {!!okMsg && <Notice tone="ok">{okMsg}</Notice>}

      {!canAccessEpr ? (
        <Notice>
          Switch to Producer Owner or Compliance Manager to record EPR intake, or use Reviewer to
          review pending assessments.
        </Notice>
      ) : (
        <View style={{ flexDirection: isCompact ? 'column' : 'row', flexWrap: 'wrap', gap: 16 }}>
          <View style={[styles.card, isCompact ? { width: '100%' } : { flex: 1, minWidth: 290 }]}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
              New applicability intake
            </Text>

            <Input
              label="Legal entity role"
              value={legalRole}
              onChangeText={setLegalRole}
              placeholder="e.g. Brand Owner, Producer, Importer, Converter"
            />
            <Input
              label="Product or material stream"
              value={wasteStream}
              onChangeText={setWasteStream}
              placeholder="e.g. Rigid plastic packaging"
            />
            {categories.length > 0 && (
              <ChipSelect
                label="Category reference"
                options={categories.map((c) => ({ value: c.slug, label: c.label }))}
                value={categorySlug}
                onChange={setCategorySlug}
              />
            )}
            <Input
              label="Reporting period (FY)"
              value={year}
              onChangeText={setYear}
              placeholder="2026-27"
            />
            <Input
              label="Registration reference (if any)"
              value={registrationReference}
              onChangeText={setRegistrationReference}
              placeholder="Optional portal registration number"
            />
            <Input
              label="Supporting document or threshold notes"
              value={supportingNotes}
              onChangeText={setSupportingNotes}
              multiline
              placeholder="Explain turnover/category facts or document references for the specialist reviewer."
            />
            <ChipSelect
              label="Initial intake classification"
              options={[
                { value: 'needs_expert_review', label: 'Needs expert review' },
                { value: 'possibly_applicable', label: 'Possibly applicable' },
              ]}
              value={initialStatus}
              onChange={setInitialStatus}
            />

            <Button
              label={busy ? 'Saving…' : 'Save for specialist review'}
              disabled={busy || wasteStream.trim().length < 3 || legalRole.trim().length < 3}
              onPress={add}
            />
          </View>

          <View style={[styles.card, isCompact ? { width: '100%' } : { flex: 1, minWidth: 290, alignSelf: 'flex-start' }]}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
              Applicability register ({items.length})
            </Text>
            {!items.length ? (
              <Text style={styles.small}>
                No intake records saved for this organisation yet.
              </Text>
            ) : (
              items.map((x) => {
                const confirmedSafe =
                  x.status === 'confirmed_applicable' &&
                  !!x.ruleSource &&
                  !!x.reviewerId &&
                  !!x.reviewedAt;

                return (
                  <View
                    key={x.id}
                    style={{
                      borderTopWidth: 1,
                      borderColor: C.line,
                      paddingTop: 12,
                      gap: 6,
                    }}
                  >
                    <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
                      <Text style={{ fontWeight: '700', color: C.ink, fontSize: 15, flex: 1 }}>
                        {x.waste_stream} · {x.legal_role}
                      </Text>
                      <Pill label={x.status} />
                    </View>
                    <Text style={styles.small}>
                      FY {x.financial_year}
                      {x.registrationReference ? ` · Ref ${x.registrationReference}` : ''}
                    </Text>
                    {!!x.supportingNotes && <Text style={styles.small}>{x.supportingNotes}</Text>}
                    {confirmedSafe ? (
                      <Notice tone="ok">
                        Rule source: {x.ruleSource} · Reviewed by {x.reviewerId} on{' '}
                        {new Date(x.reviewedAt!).toLocaleDateString()}
                      </Notice>
                    ) : (
                      !!x.reviewNotes && (
                        <Notice>
                          Review note ({x.reviewerId || 'specialist'}): {x.reviewNotes}
                        </Notice>
                      )
                    )}
                  </View>
                );
              })
            )}
          </View>
        </View>
      )}
    </Shell>
  );
}
