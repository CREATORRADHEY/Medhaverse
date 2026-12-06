import { useCallback, useEffect, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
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
  SectionHead,
  Shell,
  UI_FONT,
  styles,
} from '@/components/medha';

const CONDITION_PRESETS = ['Dry, strapped bales', 'Clean sorted offcuts', 'Oil-free dry scrap', 'Mixed dry stock'];

export default function CreateLot() {
  const { role, organisationId, activeOrganisation } = useSession();

  const [categories, setCategories] = useState<Category[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [localDrafts, setLocalDrafts] = useState<LocalLotDraft[]>([]);
  const [activeLocalId, setActiveLocalId] = useState<string>(() => `local-${Date.now()}`);

  const [categorySlug, setCategorySlug] = useState('corrugated-cardboard');
  const [material, setMaterial] = useState('Corrugated cardboard');
  const [condition, setCondition] = useState('Dry, strapped bales');
  const [description, setDescription] = useState('');

  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<'kg' | 'tonnes'>('kg');
  const [pricePerKg, setPricePerKg] = useState('');
  const [minQuantityKg, setMinQuantityKg] = useState('100');
  const [measurementBasis, setMeasurementBasis] = useState<'measured' | 'estimated'>('measured');
  const [siteId, setSiteId] = useState('jaipur');

  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [availabilityWindow, setAvailabilityWindow] = useState('Ready for pickup · Mon–Sat');
  const [evidenceTitle, setEvidenceTitle] = useState('');
  const [evidenceFileName, setEvidenceFileName] = useState('');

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
  const qtyNum = Number(quantity);
  const normalisedKg =
    Number.isFinite(qtyNum) && qtyNum > 0 ? (unit === 'tonnes' ? qtyNum * 1000 : qtyNum) : 0;
  const priceNum = Number(pricePerKg);
  const estTotalInr =
    normalisedKg > 0 && Number.isFinite(priceNum) && priceNum > 0
      ? Math.round(normalisedKg * priceNum)
      : 0;

  const canCreate = role === 'producer' || role === 'operator';
  const formReady = material.trim().length >= 2 && normalisedKg > 0 && condition.trim().length >= 2;

  const selectCategory = (slug: string) => {
    setCategorySlug(slug);
    const match = categories.find((c) => c.slug === slug);
    if (match) {
      setMaterial(match.label.split('&')[0].split('(')[0].trim());
    }
  };

  const saveOffline = async () => {
    setError('');
    const next = await saveLocalDraft({
      localId: activeLocalId,
      organisationId: organisationId || 'producer',
      siteId,
      categorySlug,
      material,
      origin: 'Factory floor',
      description,
      measurementBasis,
      quantity,
      unit,
      minQuantityKg,
      pricePerKg,
      condition,
      availabilityWindow,
      evidenceTitle,
      evidenceDocType: 'weighment_photo',
      evidenceFileName,
      evidenceMimeType: 'application/pdf',
      evidenceExpiresAt: '',
      updatedAt: new Date().toISOString(),
    });
    setLocalDrafts(next);
    setStatusMsg('Saved locally on this device.');
  };

  const restoreDraft = (d: LocalLotDraft) => {
    setActiveLocalId(d.localId);
    setSiteId(d.siteId);
    setCategorySlug(d.categorySlug);
    setMaterial(d.material);
    setDescription(d.description);
    setMeasurementBasis(d.measurementBasis);
    setQuantity(d.quantity);
    setUnit(d.unit);
    setMinQuantityKg(d.minQuantityKg);
    setPricePerKg(d.pricePerKg);
    setCondition(d.condition);
    setAvailabilityWindow(d.availabilityWindow);
    setEvidenceTitle(d.evidenceTitle);
    setEvidenceFileName(d.evidenceFileName);
    setStatusMsg('Loaded saved draft.');
  };

  const submitLot = async (submitNow: boolean) => {
    if (!organisationId || !formReady) return;
    setBusy(true);
    setError('');
    setStatusMsg('');
    try {
      const hasEvidence =
        evidenceTitle.trim().length >= 2 && evidenceFileName.trim().length >= 3;
      await api<{ id: string }>(role, '/v1/lots', {
        method: 'POST',
        organisationId,
        idempotencyKey: createIdempotencyKey('lot-create'),
        body: {
          organisationId,
          siteId,
          categorySlug,
          material: material.trim(),
          description: description.trim() || `${material.trim()} — ${condition.trim()}`,
          measurementBasis,
          quantity: Number(quantity),
          unit,
          minQuantityKg: Math.min(Number(minQuantityKg || 1), normalisedKg),
          pricePerKg: pricePerKg.trim() ? Number(pricePerKg) : null,
          condition: condition.trim(),
          availabilityWindow: availabilityWindow.trim() || 'Ready for pickup',
          submitNow,
          ...(hasEvidence
            ? {
                evidence: {
                  title: evidenceTitle.trim(),
                  docType: 'weighment_photo',
                  fileName: evidenceFileName.trim(),
                  mimeType: 'application/pdf',
                  sizeBytes: 35000,
                },
              }
            : {}),
        },
      });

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
        eyebrow="SELL FACTORY SCRAP"
        title="Post scrap in 1 minute."
        description="Pick material, enter weight and rate per kg, and submit in one tap."
      />

      {!canCreate ? (
        <Notice>
          Switch role to Factory Owner or Site Operator (top-right role selector) to post scrap.
        </Notice>
      ) : (
        <View style={{ gap: 18, maxWidth: 760 }}>
          {activeOrganisation && activeOrganisation.status !== 'verified' && (
            <Notice tone="warn">
              {activeOrganisation.name} is {activeOrganisation.status}. Only verified companies can publish live lots.
            </Notice>
          )}
          {!!error && <Notice error>{error}</Notice>}
          {!!statusMsg && <Notice tone="ok">{statusMsg}</Notice>}

          {localDrafts.length > 0 && (
            <View style={[styles.card, { backgroundColor: C.creamSoft, padding: 16 }]}>
              <Text style={styles.small}>Saved local drafts:</Text>
              <View style={[styles.row, { gap: 8 }]}>
                {localDrafts.map((d) => (
                  <Button
                    key={d.localId}
                    secondary
                    label={d.material || 'Draft lot'}
                    onPress={() => restoreDraft(d)}
                  />
                ))}
              </View>
            </View>
          )}

          {/* Block 1: What Scrap */}
          <View style={styles.card}>
            <Text style={{ fontFamily: UI_FONT, fontSize: 16, fontWeight: '800', color: C.ink }}>
              1. Material & Condition
            </Text>

            {categories.length > 0 && (
              <ChipSelect
                label="Scrap type"
                options={categories.map((c) => ({
                  value: c.slug,
                  label: c.label.split('&')[0].split('(')[0].trim(),
                }))}
                value={categorySlug}
                onChange={selectCategory}
              />
            )}

            {selectedCategory?.requiresExpertReview && (
              <Notice tone="warn">
                Plastic and unclassified lots go through a quick specialist check before going live.
              </Notice>
            )}

            <Input
              label="Material name"
              value={material}
              onChangeText={setMaterial}
              placeholder="e.g. Corrugated cardboard bales"
            />

            <ChipSelect
              label="Condition"
              options={CONDITION_PRESETS.map((p) => ({ value: p, label: p }))}
              value={CONDITION_PRESETS.includes(condition) ? condition : CONDITION_PRESETS[0]}
              onChange={setCondition}
            />
            <Input
              label="Custom condition note"
              value={condition}
              onChangeText={setCondition}
              placeholder="Dry, strapped bales"
            />
          </View>

          {/* Block 2: Weight, Rate & Site */}
          <View style={styles.card}>
            <Text style={{ fontFamily: UI_FONT, fontSize: 16, fontWeight: '800', color: C.ink }}>
              2. Weight, Rate & Factory Site
            </Text>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              <View style={{ flex: 1, minWidth: 160 }}>
                <Input
                  label="Total quantity"
                  value={quantity}
                  onChangeText={setQuantity}
                  keyboardType="decimal-pad"
                  placeholder="1200"
                />
              </View>
              <View style={{ flex: 1, minWidth: 160 }}>
                <ChipSelect
                  label="Unit"
                  options={[
                    { value: 'kg', label: 'kg' },
                    { value: 'tonnes', label: 'Tonnes' },
                  ]}
                  value={unit}
                  onChange={setUnit}
                />
              </View>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              <View style={{ flex: 1, minWidth: 160 }}>
                <Input
                  label="Expected rate (₹ per kg)"
                  value={pricePerKg}
                  onChangeText={setPricePerKg}
                  keyboardType="decimal-pad"
                  placeholder="12"
                />
              </View>
              <View style={{ flex: 1, minWidth: 160 }}>
                <Input
                  label="Min order (kg)"
                  value={minQuantityKg}
                  onChangeText={setMinQuantityKg}
                  keyboardType="decimal-pad"
                  placeholder="100"
                />
              </View>
            </View>

            {normalisedKg > 0 && (
              <View style={{ backgroundColor: C.accentPale, borderRadius: 12, padding: 12 }}>
                <Text style={{ fontFamily: UI_FONT, fontSize: 13, fontWeight: '700', color: C.accentText }}>
                  {normalisedKg.toLocaleString('en-IN')} kg total
                  {estTotalInr > 0 ? ` · Est. value ₹${estTotalInr.toLocaleString('en-IN')}` : ''}
                </Text>
              </View>
            )}

            {sites.length > 0 && (
              <ChipSelect
                label="Factory pickup unit"
                options={sites
                  .filter((s) => s.assigned !== false)
                  .map((s) => ({ value: s.id, label: `${s.name} (${s.city})` }))}
                value={siteId}
                onChange={setSiteId}
              />
            )}

            <Pressable
              onPress={() => setShowMoreOptions((v) => !v)}
              style={{ minHeight: 36, justifyContent: 'center' }}
            >
              <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.accentText }}>
                {showMoreOptions ? 'Hide optional notes & photo slip −' : 'Add optional notes, weighment basis & slip +'}
              </Text>
            </Pressable>

            {showMoreOptions && (
              <View style={{ gap: 12, paddingTop: 6 }}>
                <ChipSelect
                  label="Weight check"
                  options={[
                    { value: 'measured', label: 'Scale / Weighbridge' },
                    { value: 'estimated', label: 'Estimated weight' },
                  ]}
                  value={measurementBasis}
                  onChange={setMeasurementBasis}
                />
                <Input
                  label="Extra notes (optional)"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  placeholder="Packaging line details, loading help, or truck entry notes"
                />
                <Input
                  label="Pickup timings"
                  value={availabilityWindow}
                  onChangeText={setAvailabilityWindow}
                  placeholder="Mon–Sat, 9 AM – 5 PM"
                />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  <View style={{ flex: 1, minWidth: 180 }}>
                    <Input
                      label="Slip / photo title (optional)"
                      value={evidenceTitle}
                      onChangeText={setEvidenceTitle}
                      placeholder="Bale photo or scale slip"
                    />
                  </View>
                  <View style={{ flex: 1, minWidth: 180 }}>
                    <Input
                      label="File name (optional)"
                      value={evidenceFileName}
                      onChangeText={setEvidenceFileName}
                      placeholder="bale-slip.pdf"
                    />
                  </View>
                </View>
              </View>
            )}
          </View>

          <View style={[styles.row, { justifyContent: 'space-between', gap: 10 }]}>
            <View style={[styles.row, { gap: 10 }]}>
              <Button
                label={busy ? 'Submitting…' : 'Post & Submit Lot'}
                disabled={!formReady || busy}
                onPress={() => submitLot(true)}
              />
              <Button
                secondary
                label="Save as Draft"
                disabled={!formReady || busy}
                onPress={() => submitLot(false)}
              />
            </View>
            <Button secondary label="Save on device" onPress={saveOffline} />
          </View>
        </View>
      )}
    </Shell>
  );
}
