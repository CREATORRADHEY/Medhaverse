import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { api, type DashboardResponse } from '@/lib/api';
import { useSession } from '@/lib/session';
import {
  ArrowActionLink,
  Button,
  C,
  CircleArrowButton,
  FONT,
  Shell,
  TagBadge,
  UI_FONT,
  styles,
} from '@/components/medha';

export function generateMetadata(): Metadata {
  return {
    title: 'MedhaVerse | Factory Scrap & Industrial Material Exchange',
    description:
      'List factory scrap in 1 minute or buy sorted industrial lots across Jaipur, Bhiwadi, and Jodhpur.',
  };
}

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const isCompact = width < 760;
  const { role, organisationId } = useSession();
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);

  const loadDashboard = useCallback(() => {
    const query = organisationId ? `?organisationId=${encodeURIComponent(organisationId)}` : '';
    api<DashboardResponse>(role, `/v1/dashboard${query}`)
      .then(setDashboard)
      .catch(() => setDashboard(null));
  }, [role, organisationId]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const featuredLots = dashboard?.marketSummary.featuredLots ?? [];
  const nextActions = dashboard?.nextActions ?? [];

  return (
    <Shell fullBleedHero>
      {/* SECTION 1: Clear Hero & Instant Next Action */}
      <View
        style={{
          backgroundColor: C.creamSoft,
          paddingTop: isCompact ? 32 : 52,
          paddingBottom: 34,
          paddingHorizontal: 20,
          borderBottomWidth: 1,
          borderColor: C.line,
        }}
      >
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', gap: 24 }}>
          <View style={{ alignItems: 'center', gap: 14 }}>
            <TagBadge label="Rajasthan Factory Scrap Pilot · Demo" tone="mint" />

            <Text
              style={[
                styles.title,
                { textAlign: 'center', maxWidth: 760 },
                isCompact && { fontSize: 36, lineHeight: 42, letterSpacing: -0.7 },
              ]}
            >
              Sell factory scrap.{' '}
              <Text style={{ fontFamily: FONT.italic, color: C.accentText }}>Buy sorted stock.</Text>
            </Text>

            <Text style={[styles.subtitle, { textAlign: 'center', maxWidth: 520, fontSize: 16 }]}>
              Clear ₹/kg rates and gate weights across Jaipur, Bhiwadi & Jodhpur.
            </Text>

            <View style={[styles.row, { justifyContent: 'center', gap: 14, marginTop: 4 }]}>
              <Button label="Browse scrap lots" onPress={() => router.push('/market')} />
              <Button secondary label="+ Sell your scrap" onPress={() => router.push('/create')} />
            </View>
          </View>

          {nextActions.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
              {nextActions.slice(0, 3).map((act) => (
                <Pressable
                  key={act.id}
                  onPress={() => router.push(act.href as any)}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    backgroundColor: C.white,
                    borderWidth: 1,
                    borderColor: C.lineStrong,
                    borderRadius: 16,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    minWidth: 240,
                    opacity: pressed ? 0.78 : 1,
                  })}
                >
                  <Ionicons name="flash-outline" size={18} color={C.accent} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: UI_FONT, fontSize: 13, fontWeight: '700', color: C.ink }}>
                      {act.label}
                    </Text>
                    <Text style={styles.small} numberOfLines={1}>
                      {act.detail}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: C.accentText }}>→</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </View>

      {/* SECTION 2: Live Available Lots */}
      <View style={{ backgroundColor: C.white, paddingVertical: 44, paddingHorizontal: 20 }}>
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', gap: 22 }}>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <View style={{ gap: 4 }}>
              <Text style={styles.eyebrow}>LIVE ON EXCHANGE</Text>
              <Text
                style={[
                  styles.heading,
                  isCompact && { fontSize: 26, lineHeight: 32 },
                ]}
              >
                Available Scrap Lots
              </Text>
            </View>
            <ArrowActionLink label="View all lots" onPress={() => router.push('/market')} />
          </View>

          {featuredLots.length === 0 ? (
            <View style={[styles.card, { backgroundColor: C.creamSoft }]}>
              <Text style={{ fontFamily: FONT.bold, fontSize: 20, color: C.ink }}>
                Sample lot: Corrugated cardboard · 1,200 kg · ₹12/kg
              </Text>
              <Text style={styles.small}>
                Jaipur · Dry, sorted, strapped bales · Start the API server or browse Market to book.
              </Text>
              <View style={styles.row}>
                <Button label="Browse scrap lots" onPress={() => router.push('/market')} />
              </View>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
              {featuredLots.slice(0, 3).map((lot) => (
                <View
                  key={lot.id}
                  style={[
                    styles.card,
                    {
                      flex: 1,
                      minWidth: 280,
                      maxWidth: 560,
                      justifyContent: 'space-between',
                    },
                  ]}
                >
                  <View style={{ gap: 10 }}>
                    <View style={[styles.row, { justifyContent: 'space-between' }]}>
                      <TagBadge
                        label={`${lot.city || 'Jaipur'} · ${lot.state || 'Rajasthan'}`}
                        tone="cream"
                      />
                      {lot.isIllustrative && <TagBadge label="Sample" tone="neutral" />}
                    </View>

                    <Text style={{ fontFamily: FONT.bold, fontSize: 22, color: C.ink }}>
                      {lot.material}
                    </Text>

                    <Text style={styles.small} numberOfLines={2}>
                      {lot.condition} · Min order {(lot.minQuantityKg ?? 1).toLocaleString('en-IN')} kg
                    </Text>
                  </View>

                  <View style={{ gap: 12 }}>
                    <View style={styles.divider} />
                    <View style={[styles.row, { justifyContent: 'space-between' }]}>
                      <View>
                        <Text
                          style={{
                            fontFamily: UI_FONT,
                            fontSize: 22,
                            fontWeight: '800',
                            color: C.accentText,
                          }}
                        >
                          {lot.pricePerKg != null ? `₹${lot.pricePerKg}/kg` : 'Rate on inquiry'}
                        </Text>
                        <Text style={styles.small}>
                          {lot.availableKg.toLocaleString('en-IN')} kg ready
                          {lot.totalValueInr != null
                            ? ` · Est. ₹${lot.totalValueInr.toLocaleString('en-IN')}`
                            : ''}
                        </Text>
                      </View>
                      <CircleArrowButton
                        active
                        accessibilityLabel={`Open ${lot.material}`}
                        onPress={() =>
                          router.push({ pathname: '/lot', params: { id: lot.id } })
                        }
                      />
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>

      {/* SECTION 3: Simple 3-Step Flow */}
      <View
        style={{
          backgroundColor: C.creamSoft,
          paddingVertical: 40,
          paddingHorizontal: 20,
          borderTopWidth: 1,
          borderColor: C.line,
        }}
      >
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', gap: 20 }}>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <Text style={[styles.heading, isCompact && { fontSize: 24, lineHeight: 30 }]}>
              How One Deal Works
            </Text>
            <ArrowActionLink label="Rules & Trust" onPress={() => router.push('/trust')} />
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
            {[
              {
                step: '1. Post or Browse',
                desc: 'Factory adds material, kg & rate; buyers search by city or material.',
                cta: 'Sell scrap',
                href: '/create' as const,
              },
              {
                step: '2. Lock Quantity',
                desc: 'Buyer sends weight request; seller accepts so stock is never double-booked.',
                cta: 'Open orders',
                href: '/activity' as const,
              },
              {
                step: '3. Weigh & Close',
                desc: 'Gate slip, truck dispatch, and buyer receipt update your site stock log.',
                cta: 'Stock log',
                href: '/ledger' as const,
              },
            ].map((item) => (
              <Pressable
                key={item.step}
                onPress={() => router.push(item.href)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.card,
                  { flex: 1, minWidth: 250, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Text style={{ fontFamily: FONT.bold, fontSize: 20, color: C.ink }}>
                  {item.step}
                </Text>
                <Text style={styles.small}>{item.desc}</Text>
                <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.accentText }}>
                  {item.cta} →
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.small, { textAlign: 'center', paddingTop: 4 }]}>
            Demo pilot with sample Rajasthan factory data · Platform records do not issue EPR certificates.
          </Text>
        </View>
      </View>
    </Shell>
  );
}
