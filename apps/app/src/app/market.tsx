import { useCallback, useEffect, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Text, View } from 'react-native';
import { api, errorMessage, type Category, type Lot } from '@/lib/api';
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
    title: 'Explore materials | MedhaVerse',
    description: 'Search and filter reviewed industrial surplus lots in the Rajasthan pilot.',
  };
}

export default function Market() {
  const { role } = useSession();
  const [lots, setLots] = useState<Lot[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [condition, setCondition] = useState('');
  const [minQty, setMinQty] = useState('');
  const [availability, setAvailability] = useState('');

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
        const params = new URLSearchParams();
        if (query.trim()) params.set('material', query.trim());
        if (category) params.set('category', category);
        if (location.trim()) params.set('location', location.trim());
        if (condition.trim()) params.set('condition', condition.trim());
        if (availability.trim()) params.set('availability', availability.trim());
        if (minQty.trim() && Number(minQty) > 0) params.set('minQuantityKg', String(Number(minQty)));
        params.set('limit', '12');
        params.set('offset', String(offset));

        const r = await api<{ items: Lot[]; total: number; hasMore: boolean }>(
          role,
          `/v1/lots?${params.toString()}`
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
    [role, query, category, location, condition, availability, minQty]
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
    setCondition('');
    setMinQty('');
    setAvailability('');
  };

  const categoryOptions = [
    { value: '', label: 'All streams' },
    ...categories.map((c) => ({ value: c.slug, label: c.label.split('&')[0].trim() })),
  ];

  return (
    <Shell>
      <SectionHead
        eyebrow="BUY SCRAP & SURPLUS"
        title="Find verified factory material."
        description="Filter by material, city, dry/sorted condition, and available kg. Private company documents stay hidden until an order moves forward."
      />

      <View style={[styles.card, { marginBottom: 20, gap: 14 }]}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <View style={{ flex: 2, minWidth: 200 }}>
            <Input
              label="Material or keyword"
              value={query}
              onChangeText={setQuery}
              placeholder="e.g. cardboard, steel, HDPE"
            />
          </View>
          <View style={{ flex: 1, minWidth: 160 }}>
            <Input
              label="Location (city or state)"
              value={location}
              onChangeText={setLocation}
              placeholder="e.g. Jaipur"
            />
          </View>
          <View style={{ flex: 1, minWidth: 140 }}>
            <Input
              label="Min available (kg)"
              value={minQty}
              onChangeText={setMinQty}
              keyboardType="decimal-pad"
              placeholder="e.g. 200"
            />
          </View>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <View style={{ flex: 1, minWidth: 180 }}>
            <Input
              label="Condition"
              value={condition}
              onChangeText={setCondition}
              placeholder="e.g. Dry, baled"
            />
          </View>
          <View style={{ flex: 1, minWidth: 180 }}>
            <Input
              label="Availability"
              value={availability}
              onChangeText={setAvailability}
              placeholder="e.g. Mon–Sat, immediate"
            />
          </View>
        </View>

        {categories.length > 0 && (
          <ChipSelect
            label="Category filter"
            options={categoryOptions}
            value={category}
            onChange={setCategory}
          />
        )}

        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <View style={styles.row}>
            <Button label="Apply filters" onPress={() => load(0, false)} />
            <Button secondary label="Reset" onPress={clearFilters} />
          </View>
          <Text style={styles.small}>
            {total} eligible {total === 1 ? 'listing' : 'listings'} found
          </Text>
        </View>
      </View>

      {!!error && <Notice error>{error}</Notice>}
      {loading && <Text style={[styles.small, { marginBottom: 12 }]}>Loading materials…</Text>}

      {!loading && !lots.length && !error && (
        <EmptyState
          title="No matching eligible material"
          description="No published lots match those filters right now. Clear filters or switch to Producer to list and submit a new lot."
          actionLabel="Clear filters"
          onAction={clearFilters}
        />
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {lots.map((lot) => (
          <View
            key={lot.id}
            style={[styles.card, { flexBasis: 310, flexGrow: 1, maxWidth: 560, justifyContent: 'space-between' }]}
          >
            <View style={{ gap: 10 }}>
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <View style={[styles.row, { gap: 6 }]}>
                  <Pill label={lot.status} />
                  {lot.isIllustrative && <Pill label="Demo" tone="warn" />}
                </View>
                <Text style={styles.small}>
                  {lot.city || 'Jaipur'} · {lot.state || 'Rajasthan'}
                </Text>
              </View>

              <Text style={{ fontFamily: FONT.bold, fontSize: 22, color: C.ink }}>{lot.material}</Text>
              <Text style={styles.subtitle} numberOfLines={3}>
                {lot.description}
              </Text>

              {!!lot.matchReasons?.length && (
                <View style={[styles.row, { gap: 6 }]}>
                  {lot.matchReasons.map((reason) => (
                    <View
                      key={reason}
                      style={{
                        backgroundColor: C.soft,
                        borderRadius: 8,
                        paddingHorizontal: 9,
                        paddingVertical: 4,
                      }}
                    >
                      <Text style={{ fontFamily: UI_FONT, fontSize: 11, fontWeight: '600', color: C.muted }}>{reason}</Text>
                    </View>
                  ))}
                </View>
              )}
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
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <Text style={{ fontWeight: '700', color: C.ink }}>
                  {lot.availableKg.toLocaleString('en-IN')} / {lot.quantityKg.toLocaleString('en-IN')} kg
                </Text>
                <Text style={styles.small}>
                  {lot.pricePerKg === null ? 'Price on inquiry' : `₹${lot.pricePerKg}/kg indicative`}
                </Text>
              </View>
              <View style={[styles.row, { justifyContent: 'space-between', marginTop: 4 }]}>
                <Text style={styles.small}>
                  {lot.condition} · Min {(lot.minQuantityKg ?? 1).toLocaleString('en-IN')} kg
                </Text>
                <CircleArrowButton
                  active
                  accessibilityLabel={`View ${lot.material}`}
                  onPress={() => router.push({ pathname: '/lot', params: { id: lot.id } })}
                />
              </View>
            </View>
          </View>
        ))}
      </View>

      {hasMore && (
        <View style={{ marginTop: 18, alignItems: 'center' }}>
          <Button secondary label="Load more lots" onPress={() => load(lots.length, true)} />
        </View>
      )}
    </Shell>
  );
}
