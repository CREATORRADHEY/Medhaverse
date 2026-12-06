import { useCallback, useEffect, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Pressable, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, errorMessage, type Category, type Lot } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import {
  Button,
  C,
  ChipSelect,
  CircleArrowButton,
  EmptyState,
  FONT,
  Input,
  Notice,
  Pill,
  SectionHead,
  Shell,
  UI_FONT,
  styles,
} from '@/components/medha';

export function generateMetadata(): Metadata {
  return {
    title: 'Buy Scrap | MedhaVerse',
    description: 'Browse verified industrial scrap and surplus lots across Rajasthan.',
  };
}

export default function Market() {
  const { width } = useWindowDimensions();
  const isCompact = width < 700;
  const { role } = useSession();
  const { t } = useI18n();
  const [lots, setLots] = useState<Lot[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [minQty, setMinQty] = useState('');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ items: Category[] }>(role, '/v1/categories')
      .then((res) => setCategories(res.items))
      .catch(() => {});
  }, [role]);

  const load = useCallback(
    async (offset = 0, append = false) => {
      setLoading(true);
      setError('');
      try {
        const queryPairs: [string, string][] = [
          ['limit', '12'],
          ['offset', String(offset)],
        ];
        if (query.trim()) queryPairs.push(['q', query.trim()]);
        if (category) queryPairs.push(['category', category]);
        if (location) queryPairs.push(['location', location]);
        if (minQty.trim() && Number(minQty) > 0) {
          queryPairs.push(['minQuantityKg', String(Number(minQty))]);
        }
        const qs = queryPairs.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

        const r = await api<{ items: Lot[]; total: number; hasMore: boolean }>(
          role,
          `/v1/lots?${qs}`
        );
        setLots((prev) => (append ? [...prev, ...r.items] : r.items));
        setTotal(r.total);
        setHasMore(r.hasMore);
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [role, query, category, location, minQty]
  );

  useFocusEffect(
    useCallback(() => {
      load(0, false);
    }, [load])
  );

  const clearFilters = () => {
    setQuery('');
    setCategory('');
    setLocation('');
    setMinQty('');
  };

  const cityChips = [
    { value: '', label: t.allCities },
    { value: 'Jaipur', label: 'Jaipur' },
    { value: 'Bhiwadi', label: 'Bhiwadi' },
    { value: 'Jodhpur', label: 'Jodhpur' },
  ];

  const categoryOptions = [
    { value: '', label: t.allMaterials },
    ...categories.map((c) => ({ value: c.slug, label: c.label.split('&')[0].trim() })),
  ];

  return (
    <Shell>
      <SectionHead
        eyebrow={t.marketEyebrow}
        title={t.marketTitle}
        description={t.marketDesc}
      />

      <View style={[styles.card, { marginBottom: 16, gap: 12 }]}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: C.soft,
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: 14,
            paddingHorizontal: 14,
            minHeight: 46,
          }}
        >
          <Ionicons name="search-outline" size={18} color={C.muted} />
          <TextInput
            accessibilityLabel={t.searchPlaceholder}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => load(0, false)}
            placeholder={t.searchPlaceholder}
            placeholderTextColor="#78787D"
            style={{ flex: 1, fontFamily: UI_FONT, fontSize: 15, color: C.ink }}
          />
          {Boolean(query) && (
            <Pressable onPress={() => setQuery('')} accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={C.muted} />
            </Pressable>
          )}
        </View>

        <ChipSelect label={t.cityLabel} options={cityChips} value={location} onChange={setLocation} />

        {categories.length > 0 && (
          <ChipSelect
            label={t.materialTypeLabel}
            options={categoryOptions}
            value={category}
            onChange={setCategory}
          />
        )}

        {showMoreFilters && (
          <View style={{ maxWidth: isCompact ? undefined : 260 }}>
            <Input
              label={t.minAvailableLabel}
              value={minQty}
              onChangeText={setMinQty}
              keyboardType="decimal-pad"
              placeholder="e.g. 200"
            />
          </View>
        )}

        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <View style={[styles.row, { gap: 8 }]}>
            <Button label={t.searchBtn} onPress={() => load(0, false)} />
            {Boolean(query || category || location || minQty) && (
              <Button secondary label={t.clearBtn} onPress={clearFilters} />
            )}
            <Pressable
              onPress={() => setShowMoreFilters((v) => !v)}
              style={{ minHeight: 38, justifyContent: 'center', paddingHorizontal: 6 }}
            >
              <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.accentText }}>
                {showMoreFilters ? t.lessFilters : t.minKgFilter}
              </Text>
            </Pressable>
          </View>
          <Text style={styles.small}>
            {total} {total === 1 ? t.lotAvailable : t.lotsAvailable}
          </Text>
        </View>
      </View>

      {!!error && <Notice error>{error}</Notice>}
      {loading && <Text style={[styles.small, { marginBottom: 12 }]}>{t.loadingLots}</Text>}

      {!loading && !lots.length && !error && (
        <EmptyState
          title={t.noLotsTitle}
          description={t.noLotsDesc}
          actionLabel={t.showAllLots}
          onAction={clearFilters}
        />
      )}

      <View
        style={{
          flexDirection: isCompact ? 'column' : 'row',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        {lots.map((lot) => {
          const estTotal =
            lot.totalValueInr ??
            (lot.pricePerKg != null ? Math.round(lot.availableKg * lot.pricePerKg) : null);
          return (
            <View
              key={lot.id}
              style={[
                styles.card,
                isCompact
                  ? { width: '100%', justifyContent: 'space-between' }
                  : { flexBasis: 310, flexGrow: 1, maxWidth: 560, justifyContent: 'space-between' },
              ]}
            >
              <View style={{ gap: 8 }}>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <View style={[styles.row, { gap: 6, flex: 1 }]}>
                    <Pill label={lot.status} />
                    {Boolean(lot.isIllustrative) && <Pill label="Sample" tone="warn" />}
                  </View>
                  <Text style={styles.small}>
                    {lot.city || 'Jaipur'} · {lot.state || 'Rajasthan'}
                  </Text>
                </View>

                <Text style={{ fontFamily: FONT.bold, fontSize: 21, color: C.ink }}>
                  {lot.material}
                </Text>

                <Text style={styles.small} numberOfLines={2}>
                  {lot.condition} · {t.minOrder} {(lot.minQuantityKg ?? 1).toLocaleString('en-IN')} kg
                  {lot.measurementBasis ? ` · ${lot.measurementBasis}` : ''}
                </Text>
              </View>

              <View style={{ gap: 10 }}>
                <View style={styles.divider} />
                <View
                  style={{
                    height: 6,
                    borderRadius: 99,
                    backgroundColor: C.soft,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      width: `${Math.min(100, Math.max(8, Math.round((lot.availableKg / Math.max(1, lot.quantityKg)) * 100)))}%`,
                      height: '100%',
                      backgroundColor: C.accentBright,
                      borderRadius: 99,
                    }}
                  />
                </View>

                <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: UI_FONT, fontWeight: '800', fontSize: 20, color: C.accentText }}>
                      {lot.pricePerKg != null ? `₹${lot.pricePerKg}/kg` : t.rateOnRequest}
                    </Text>
                    <Text style={styles.small}>
                      {lot.availableKg.toLocaleString('en-IN')} {t.kgReady}
                      {estTotal != null ? ` · ${t.estPrefix} ₹${estTotal.toLocaleString('en-IN')}` : ''}
                    </Text>
                  </View>
                  <CircleArrowButton
                    active
                    accessibilityLabel={`Open ${lot.material}`}
                    onPress={() => router.push({ pathname: '/lot', params: { id: lot.id } })}
                  />
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {hasMore && (
        <View style={{ marginTop: 18, alignItems: 'center' }}>
          <Button secondary label={t.loadMore} onPress={() => load(lots.length, true)} />
        </View>
      )}
    </Shell>
  );
}
