import { useCallback, useEffect, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import {
  api,
  createIdempotencyKey,
  errorMessage,
  type Category,
  type Site,
} from '@/lib/api';
import {
  loadLocalDrafts,
  removeLocalDraft,
  saveLocalDraft,
  type LocalLotDraft,
} from '@/lib/drafts';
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

type Step = 1 | 2 | 3 | 4;

export default function CreateLot() {
  const { role, organisationId, activeOrganisation } = useSession();

  const [step, setStep] = useState<Step>(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [localDrafts, setLocalDrafts] = useState<LocalLotDraft[]>([]);
  const [activeLocalId, setActiveLocalId] = useState<string>(
    () => `local-${Date.now()}`
  );

  // Step 1: Material & origin
  const [categorySlug, setCategorySlug] = useState('corrugated-cardboard');
  const [material, setMaterial] = useState('');
  const [origin, setOrigin] = useState('');
  const [description, setDescription] = useState('');

  // Step 2: Quantity, basis, condition, price
  const [measurementBasis, setMeasurementBasis] = useState<'measured' | 'estimated'>('measured');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<'kg' | 'tonnes'>('kg');
  const [minQuantityKg, setMinQuantityKg] = useState('100');
  const [condition, setCondition] = useState('');
  const [pricePerKg, setPricePerKg] = useState('');

  // Step 3: Evidence metadata
  const [evidenceTitle, setEvidenceTitle] = useState('');
  const [evidenceDocType, setEvidenceDocType] = useState('weighment_photo');
  const [evidenceFileName, setEvidenceFileName] = useState('');
  const [evidenceMimeType, setEvidenceMimeType] = useState('application/pdf');
  const [evidenceExpiresAt, setEvidenceExpiresAt] = useState('');

  // Step 4: Site & availability
  const [siteId, setSiteId] = useState('jaipur');
  const [availabilityWindow, setAvailabilityWindow] = useState('Ready for pickup · Mon–Sat');

  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ items: Category[] }>(role, '/v1/categories')
      .then((r) => setCategories(r.items))
      .catch(() => {});
  }, [role]);

  const loadContext = useCallback(async () => {
    const drafts = await loadLocalDrafts();
    setLocalDrafts(drafts);
    if (!organisationId || (role !== 'producer' && role !== 'operator')) return;
    try {
      const res = await api<{ items: Site[] }>(
        role,
        `/v1/sites?organisationId=${encodeURIComponent(organisationId)}`
      );
      setSites(res.items);
      const firstAllowed = res.items.find((s) => s.assigned !== false);
      if (firstAllowed) {
        setSiteId((prev) =>
          res.items.some((s) => s.id === prev && s.assigned !== false) ? prev : firstAllowed.id
        );
      }
    } catch {
      setSites([]);
    }
  }, [organisationId, role]);

  useFocusEffect(
    useCallback(() => {
      loadContext();
    }, [loadContext])
  );

  const selectedCategory = categories.find((c) => c.slug === categorySlug);
  const selectedSite = sites.find((s) => s.id === siteId);
  const qtyNum = Number(quantity);
  const normalisedKg =
    Number.isFinite(qtyNum) && qtyNum > 0 ? (unit === 'tonnes' ? qtyNum * 1000 : qtyNum) : 0;

  const canCreate = role === 'producer' || role === 'operator';
  const step1Valid = material.trim().length >= 2 && description.trim().length >= 20 && origin.trim().length >= 3;
  const step2Valid = normalisedKg > 0 && condition.trim().length >= 2;
  const hasEvidenceInput =
    evidenceTitle.trim().length > 0 || evidenceFileName.trim().length > 0;
  const step3Valid =
    !hasEvidenceInput ||
    (evidenceTitle.trim().length >= 3 && evidenceFileName.trim().length >= 3);

  const saveOffline = async () => {
    setError('');
    const next = await saveLocalDraft({
      localId: activeLocalId,
      organisationId: organisationId || 'producer',
      siteId,
      categorySlug,
      material,
      origin,
      description,
      measurementBasis,
      quantity,
      unit,
      minQuantityKg,
      pricePerKg,
      condition,
      availabilityWindow,
      evidenceTitle,
      evidenceDocType,
      evidenceFileName,
      evidenceMimeType,
      evidenceExpiresAt,
      updatedAt: new Date().toISOString(),
    });
    setLocalDrafts(next);
    setStatusMsg('Saved locally on this device only. Nothing is sent to the server until you save or submit.');
  };

  const restoreDraft = (d: LocalLotDraft) => {
    setActiveLocalId(d.localId);
    setSiteId(d.siteId);
    setCategorySlug(d.categorySlug);
    setMaterial(d.material);
    setOrigin(d.origin);
    setDescription(d.description);
    setMeasurementBasis(d.measurementBasis);
    setQuantity(d.quantity);
    setUnit(d.unit);
    setMinQuantityKg(d.minQuantityKg);
    setPricePerKg(d.pricePerKg);
    setCondition(d.condition);
    setAvailabilityWindow(d.availabilityWindow);
    setEvidenceTitle(d.evidenceTitle);
    setEvidenceDocType(d.evidenceDocType);
    setEvidenceFileName(d.evidenceFileName);
    setEvidenceMimeType(d.evidenceMimeType);
    setEvidenceExpiresAt(d.evidenceExpiresAt);
    setStatusMsg('Loaded local offline draft. Complete review and submit to persist on server.');
  };

  const persistToServer = async (submitForReview: boolean) => {
    if (!organisationId) return;
    setBusy(true);
    setError('');
    setStatusMsg('');
    try {
      const created = await api<{ id: string }>(role, '/v1/lots', {
        method: 'POST',
        organisationId,
        idempotencyKey: createIdempotencyKey('lot-create'),
        body: {
          organisationId,
          siteId,
          categorySlug,
          material: material.trim(),
          origin: origin.trim(),
          description: description.trim(),
          measurementBasis,
          quantity: Number(quantity),
          unit,
          minQuantityKg: Number(minQuantityKg || 1),
          pricePerKg: pricePerKg.trim() ? Number(pricePerKg) : null,
          condition: condition.trim(),
          availabilityWindow: availabilityWindow.trim(),
        },
      });

      if (hasEvidenceInput && evidenceTitle.trim().length >= 3 && evidenceFileName.trim().length >= 3) {
        let isoExpiry: string | null = null;
        if (evidenceExpiresAt.trim()) {
          const parsed = new Date(evidenceExpiresAt.trim());
          if (Number.isNaN(parsed.getTime())) {
            throw new Error('Enter a valid evidence expiry date (YYYY-MM-DD).');
          }
          isoExpiry = parsed.toISOString();
        }
        await api(role, '/v1/evidence', {
          method: 'POST',
          organisationId,
          body: {
            organisationId,
            entityType: 'lot',
            entityId: created.id,
            title: evidenceTitle.trim(),
            docType: evidenceDocType,
            fileName: evidenceFileName.trim(),
            mimeType: evidenceMimeType,
            sizeBytes: 35000,
            expiresAt: isoExpiry,
          },
        });
      }

      if (submitForReview) {
        await api(role, `/v1/lots/${created.id}/submit`, {
          method: 'POST',
          organisationId,
        });
      }

      await removeLocalDraft(activeLocalId);
      router.push('/workspace');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell>
      <SectionHead
        eyebrow="4-STEP MATERIAL CAPTURE"
        title="List industrial surplus."
        description="Capture material classification, quantity basis, supporting evidence metadata, and site availability before submitting for human review."
      />

      {!canCreate ? (
        <Notice>
          Switch to Producer Owner or Site Operator in the demo bar to capture and submit a material lot.
        </Notice>
      ) : (
        <View style={{ gap: 18, maxWidth: 820 }}>
          {activeOrganisation && activeOrganisation.status !== 'verified' && (
            <Notice tone="warn">
              Your organisation status is {activeOrganisation.status}. You can save drafts locally or
              on the server, but submission for marketplace publication requires a verified
              organisation.
            </Notice>
          )}

          {localDrafts.length > 0 && (
            <View style={[styles.card, { backgroundColor: C.soft }]}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: C.ink }}>
                Saved offline drafts on this device ({localDrafts.length})
              </Text>
              <Text style={styles.small}>
                Local drafts are not visible to buyers or reviewers until acknowledged by the server.
              </Text>
              {localDrafts.map((d) => (
                <View key={d.localId} style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Text style={styles.small}>
                    {d.material || 'Untitled draft'} · {d.quantity || '0'} {d.unit}
                  </Text>
                  <View style={styles.row}>
                    <Button secondary label="Resume" onPress={() => restoreDraft(d)} />
                    <Button
                      secondary
                      label="Delete"
                      onPress={async () => setLocalDrafts(await removeLocalDraft(d.localId))}
                    />
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Stepper Indicator */}
          <View style={[styles.row, { gap: 8 }]}>
            {([
              [1, '1. Material'],
              [2, '2. Quantity'],
              [3, '3. Evidence'],
              [4, '4. Site & Review'],
            ] as const).map(([num, label]) => {
              const active = step === num;
              return (
                <Button
                  key={num}
                  secondary={!active}
                  label={label}
                  onPress={() => setStep(num)}
                  style={{ minHeight: 44, paddingHorizontal: 14 }}
                />
              );
            })}
          </View>

          {!!statusMsg && <Notice tone="ok">{statusMsg}</Notice>}
          {!!error && <Notice error>{error}</Notice>}

          <View style={[styles.card, { gap: 16 }]}>
            {step === 1 && (
              <>
                <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
                  Step 1 · Material & category
                </Text>
                <ChipSelect
                  label="Material category (controlled vocabulary)"
                  options={
                    categories.length
                      ? categories.map((c) => ({ value: c.slug, label: c.label }))
                      : [
                          { value: 'corrugated-cardboard', label: 'Corrugated cardboard & OCC' },
                          { value: 'unknown', label: 'Other / unclassified (human review)' },
                        ]
                  }
                  value={categorySlug}
                  onChange={setCategorySlug}
                />
                {selectedCategory?.requiresExpertReview && (
                  <Notice tone="warn">
                    {selectedCategory.label} routes to specialist human classification review before
                    publication or pickup. {selectedCategory.defaultEvidenceNote}
                  </Notice>
                )}
                <Input
                  label="Material title"
                  value={material}
                  onChangeText={setMaterial}
                  placeholder="e.g. Clean corrugated cardboard offcuts"
                />
                <Input
                  label="Process origin"
                  value={origin}
                  onChangeText={setOrigin}
                  placeholder="e.g. Box die-cutting and trimming line"
                />
                <Input
                  label="Specification & sorting notes (min 20 characters)"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  placeholder="Describe dimensions, moisture, contamination, baling, and generation frequency."
                />
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Button secondary label="Save offline draft" onPress={saveOffline} />
                  <Button
                    label="Next: Quantity & condition →"
                    disabled={!step1Valid}
                    onPress={() => setStep(2)}
                  />
                </View>
              </>
            )}

            {step === 2 && (
              <>
                <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
                  Step 2 · Quantity, measurement basis & price
                </Text>
                <ChipSelect
                  label="Measurement basis"
                  options={[
                    { value: 'measured', label: 'Measured (scale / weighbridge)' },
                    { value: 'estimated', label: 'Estimated (self-reported)' },
                  ]}
                  value={measurementBasis}
                  onChange={setMeasurementBasis}
                />
                <ChipSelect
                  label="Submitted unit (normalised to kg on server)"
                  options={[
                    { value: 'kg', label: 'Kilograms (kg)' },
                    { value: 'tonnes', label: 'Metric tonnes (1,000 kg)' },
                  ]}
                  value={unit}
                  onChange={setUnit}
                />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  <View style={{ flex: 1, minWidth: 160 }}>
                    <Input
                      label={`Quantity (${unit})`}
                      value={quantity}
                      onChangeText={setQuantity}
                      keyboardType="decimal-pad"
                      placeholder={unit === 'kg' ? 'e.g. 1200' : 'e.g. 1.2'}
                      helperText={
                        normalisedKg > 0
                          ? `Normalised: ${normalisedKg.toLocaleString('en-IN')} kg`
                          : undefined
                      }
                    />
                  </View>
                  <View style={{ flex: 1, minWidth: 160 }}>
                    <Input
                      label="Minimum inquiry (kg)"
                      value={minQuantityKg}
                      onChangeText={setMinQuantityKg}
                      keyboardType="decimal-pad"
                      placeholder="e.g. 200"
                    />
                  </View>
                  <View style={{ flex: 1, minWidth: 160 }}>
                    <Input
                      label="Indicative ₹/kg (blank = on inquiry)"
                      value={pricePerKg}
                      onChangeText={setPricePerKg}
                      keyboardType="decimal-pad"
                      placeholder="e.g. 12"
                    />
                  </View>
                </View>
                <Input
                  label="Condition & contamination"
                  value={condition}
                  onChangeText={setCondition}
                  placeholder="e.g. Dry, sorted, strapped bales; <2% tape"
                />
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Button secondary label="← Back" onPress={() => setStep(1)} />
                  <View style={styles.row}>
                    <Button secondary label="Save offline" onPress={saveOffline} />
                    <Button
                      label="Next: Evidence →"
                      disabled={!step2Valid}
                      onPress={() => setStep(3)}
                    />
                  </View>
                </View>
              </>
            )}

            {step === 3 && (
              <>
                <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
                  Step 3 · Supporting evidence metadata (optional in pilot)
                </Text>
                <Notice>
                  In this pilot, document metadata is validated (allowed types: PDF, JPEG, PNG,
                  WebP, CSV) and never represented as government verified. Live production requires
                  private object storage and reviewer verification.
                </Notice>
                <Input
                  label="Document title"
                  value={evidenceTitle}
                  onChangeText={setEvidenceTitle}
                  placeholder="e.g. Bale photo & weighbridge ticket"
                />
                <ChipSelect
                  label="Document type"
                  options={[
                    { value: 'weighment_photo', label: 'Weighment / photo' },
                    { value: 'material_spec', label: 'Material spec' },
                    { value: 'site_permit', label: 'Site permit / NOC' },
                  ]}
                  value={evidenceDocType}
                  onChange={setEvidenceDocType}
                />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  <View style={{ flex: 1, minWidth: 180 }}>
                    <Input
                      label="File name"
                      value={evidenceFileName}
                      onChangeText={setEvidenceFileName}
                      placeholder="e.g. sitapura-bales.pdf"
                    />
                  </View>
                  <View style={{ flex: 1, minWidth: 180 }}>
                    <Input
                      label="Expiry date (optional, YYYY-MM-DD)"
                      value={evidenceExpiresAt}
                      onChangeText={setEvidenceExpiresAt}
                      placeholder="e.g. 2027-06-30"
                    />
                  </View>
                </View>
                <ChipSelect
                  label="File format"
                  options={[
                    { value: 'application/pdf', label: 'PDF' },
                    { value: 'image/jpeg', label: 'JPEG' },
                    { value: 'image/png', label: 'PNG' },
                  ]}
                  value={evidenceMimeType}
                  onChange={setEvidenceMimeType}
                />
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Button secondary label="← Back" onPress={() => setStep(2)} />
                  <View style={styles.row}>
                    <Button secondary label="Save offline" onPress={saveOffline} />
                    <Button
                      label="Next: Site & review →"
                      disabled={!step3Valid}
                      onPress={() => setStep(4)}
                    />
                  </View>
                </View>
              </>
            )}

            {step === 4 && (
              <>
                <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
                  Step 4 · Site, availability & submit
                </Text>
                <ChipSelect
                  label="Generating site"
                  options={
                    sites.length
                      ? sites.map((s) => ({
                          value: s.id,
                          label:
                            s.assigned === false
                              ? `${s.name} (${s.city}) [Not assigned]`
                              : `${s.name} (${s.city})`,
                        }))
                      : [{ value: 'jaipur', label: 'Sitapura Unit (Jaipur)' }]
                  }
                  value={siteId}
                  onChange={setSiteId}
                />
                {selectedSite?.assigned === false && (
                  <Notice error>
                    Your Site Operator account is not assigned to {selectedSite.name}. Select an
                    assigned site or switch to Producer Owner.
                  </Notice>
                )}
                <Input
                  label="Availability window"
                  value={availabilityWindow}
                  onChangeText={setAvailabilityWindow}
                  placeholder="e.g. Ready for pickup · Mon–Sat, 09:00–17:00"
                />

                <View
                  style={{
                    padding: 16,
                    borderRadius: 14,
                    backgroundColor: C.soft,
                    borderWidth: 1,
                    borderColor: C.line,
                    gap: 6,
                  }}
                >
                  <View style={[styles.row, { justifyContent: 'space-between' }]}>
                    <Text style={{ fontWeight: '800', color: C.ink }}>Summary check</Text>
                    <Pill label={measurementBasis} tone="neutral" />
                  </View>
                  <Text style={styles.body}>
                    {material || '—'} ({selectedCategory?.label || categorySlug})
                  </Text>
                  <Text style={styles.small}>
                    Quantity: {quantity || '0'} {unit} ({normalisedKg.toLocaleString('en-IN')} kg
                    normalised) · Min order {minQuantityKg || '1'} kg
                  </Text>
                  <Text style={styles.small}>
                    Price: {pricePerKg ? `₹${pricePerKg}/kg indicative` : 'Price on inquiry'} ·
                    Condition: {condition || '—'}
                  </Text>
                  <Text style={styles.small}>
                    Site: {selectedSite?.name || siteId} · Evidence:{' '}
                    {hasEvidenceInput ? evidenceTitle || evidenceFileName : 'None attached'}
                  </Text>
                </View>

                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Button secondary label="← Back" onPress={() => setStep(3)} />
                  <View style={styles.row}>
                    <Button secondary label="Save offline" onPress={saveOffline} />
                    <Button
                      secondary
                      label={busy ? 'Saving…' : 'Save server draft'}
                      disabled={busy || !step1Valid || !step2Valid || selectedSite?.assigned === false}
                      onPress={() => persistToServer(false)}
                    />
                    <Button
                      label={busy ? 'Submitting…' : 'Submit for review'}
                      disabled={busy || !step1Valid || !step2Valid || selectedSite?.assigned === false}
                      onPress={() => persistToServer(true)}
                    />
                  </View>
                </View>
              </>
            )}
          </View>

          <Notice>
            Submitting sends this lot to a human reviewer. It does not grant legal authorisation or
            approve movement of regulated waste.
          </Notice>
        </View>
      )}
    </Shell>
  );
}
