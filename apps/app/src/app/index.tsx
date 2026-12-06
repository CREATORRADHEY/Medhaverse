import { useState } from 'react';
import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { MaterialOrbit } from '@/components/material-orbit';
import {
  ArrowActionLink,
  Button,
  C,
  CircleArrowButton,
  FONT,
  Notice,
  Shell,
  TagBadge,
  UI_FONT,
  styles,
} from '@/components/medha';

export function generateMetadata(): Metadata {
  return {
    title: 'MedhaVerse | Sell Factory Scrap & Buy Verified Industrial Material',
    description:
      'A Rajasthan B2B exchange where factory owners list surplus scrap and recyclers buy sorted material with clear weights and handoff logs.',
  };
}

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const isCompact = width < 760;

  const [estUnit, setEstUnit] = useState<'kg' | 'tonnes'>('kg');
  const [estQty, setEstQty] = useState('1200');
  const [eprTopic, setEprTopic] = useState<'role' | 'stream' | 'review'>('role');

  const quickAmounts = estUnit === 'kg' ? ['200', '500', '1200', '2500'] : ['0.5', '1.2', '2.5', '5'];
  const parsedQty = Number(estQty);
  const estKg = Number.isFinite(parsedQty) && parsedQty > 0 ? (estUnit === 'tonnes' ? parsedQty * 1000 : parsedQty) : 0;
  const estInr = Math.round(estKg * 12);

  return (
    <Shell fullBleedHero>
      {/* BAND 1: Clear Value Proposition Hero */}
      <View
        style={{
          backgroundColor: C.creamSoft,
          paddingTop: isCompact ? 34 : 56,
          paddingBottom: 28,
          paddingHorizontal: 20,
          borderBottomWidth: 1,
          borderColor: C.line,
        }}
      >
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', gap: 28 }}>
          <View style={{ alignItems: 'center', gap: 18 }}>
            <TagBadge label="Rajasthan Industrial Scrap Pilot · Demo Data" tone="mint" />

            <View
              accessible
              accessibilityLabel="Surplus becomes supply."
              style={{ alignItems: 'center' }}
            >
              <Text
                style={[
                  styles.title,
                  { textAlign: 'center' },
                  isCompact && { fontSize: 40, lineHeight: 46, letterSpacing: -0.8 },
                ]}
              >
                Surplus becomes{' '}
                <Text style={{ fontFamily: FONT.italic, color: C.accentText }}>supply.</Text>
              </Text>
            </View>

            <Text style={[styles.subtitle, { textAlign: 'center', maxWidth: 600, fontSize: 16 }]}>
              For factory owners and scrap buyers across Jaipur, Bhiwadi, and Jodhpur. List
              offcuts from your floor, agree on price and weight, and keep a clean dispatch record.
            </Text>

            <View style={[styles.row, { justifyContent: 'center', gap: 18, marginTop: 4 }]}>
              <Button label="Browse scrap lots" onPress={() => router.push('/market')} />
              <ArrowActionLink label="Sell factory scrap" onPress={() => router.push('/create')} />
            </View>
          </View>

          <View
            style={{
              borderTopWidth: 1,
              borderColor: C.line,
              paddingTop: 18,
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: C.lineStrong,
                  backgroundColor: C.white,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="shield-checkmark-outline" size={16} color={C.accentText} />
              </View>
              <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.ink }}>
                Reviewed listings · Weighed at gate
              </Text>
            </View>

            <View style={[styles.row, { gap: 20 }]}>
              <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.ink }}>
                Sitapura · Jaipur
              </Text>
              <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '600', color: C.muted }}>
                RIICO · Bhiwadi
              </Text>
              <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '600', color: C.muted }}>
                Boranada · Jodhpur
              </Text>
            </View>

            <ArrowActionLink label="Pilot rules & trust" onPress={() => router.push('/trust')} />
          </View>
        </View>
      </View>

      {/* BAND 2: Two Clear Paths — Factory Owners vs. Scrap Buyers */}
      <View style={{ backgroundColor: C.white, paddingVertical: 52, paddingHorizontal: 20 }}>
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', gap: 28 }}>
          <View style={{ alignItems: 'center', gap: 10 }}>
            <TagBadge label="Pick Your Side" tone="mint" />
            <Text
              style={[
                styles.heading,
                { textAlign: 'center', fontSize: isCompact ? 28 : 38, lineHeight: isCompact ? 34 : 45 },
              ]}
            >
              Built For Both Sides{'\n'}Of The Factory Gate
            </Text>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
            {/* Seller Card */}
            <View
              style={[
                styles.card,
                {
                  flex: 1,
                  minWidth: 290,
                  justifyContent: 'space-between',
                  padding: 28,
                },
              ]}
            >
              <View style={{ gap: 14 }}>
                <TagBadge label="For Factory Owners & Plant Heads" tone="neutral" />
                <Text style={{ fontFamily: FONT.bold, fontSize: 26, lineHeight: 32, color: C.ink }}>
                  Turn regular scrap into steady revenue
                </Text>
                <Text style={styles.subtitle}>
                  Stop guessing weights in paper registers or chasing informal brokers.
                </Text>
                <View style={{ gap: 10, paddingTop: 4 }}>
                  <Text style={styles.body}>
                    1. Post material type, condition, and kg in 4 quick steps.
                  </Text>
                  <Text style={styles.body}>
                    2. Review buyer offers and lock in exact pickup quantities.
                  </Text>
                  <Text style={styles.body}>
                    3. Log weighbridge slips, truck dispatch, and buyer acceptance.
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.row,
                  { justifyContent: 'space-between', borderTopWidth: 1, borderColor: C.line, paddingTop: 16 },
                ]}
              >
                <Button label="List your scrap" onPress={() => router.push('/create')} />
                <CircleArrowButton
                  accessibilityLabel="Open 4-step scrap listing"
                  onPress={() => router.push('/create')}
                />
              </View>
            </View>

            {/* Buyer Card */}
            <View
              style={[
                styles.card,
                {
                  flex: 1,
                  minWidth: 290,
                  justifyContent: 'space-between',
                  backgroundColor: C.creamSoft,
                  borderColor: C.creamWarm,
                  padding: 28,
                },
              ]}
            >
              <View style={{ gap: 14 }}>
                <TagBadge label="For Scrap Buyers & Recyclers" tone="mint" />
                <Text style={{ fontFamily: FONT.bold, fontSize: 26, lineHeight: 32, color: C.ink }}>
                  Source clean, sorted factory lots
                </Text>
                <Text style={styles.subtitle}>
                  Know moisture, baling condition, and city before sending a truck.
                </Text>
                <View style={{ gap: 10, paddingTop: 4 }}>
                  <Text style={styles.body}>
                    1. Filter lots by material, city, dry/sorted condition, and minimum kg.
                  </Text>
                  <Text style={styles.body}>
                    2. Send a quantity inquiry directly to verified industrial units.
                  </Text>
                  <Text style={styles.body}>
                    3. Inspect delivered weight and accept or flag any weight mismatch.
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.row,
                  { justifyContent: 'space-between', borderTopWidth: 1, borderColor: C.line, paddingTop: 16 },
                ]}
              >
                <Button label="Browse scrap lots" onPress={() => router.push('/market')} />
                <CircleArrowButton
                  active
                  accessibilityLabel="Browse available scrap lots"
                  onPress={() => router.push('/market')}
                />
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* BAND 3: Curved Arch & Sample Lot Spotlight */}
      <View style={{ backgroundColor: C.white, paddingTop: 16 }}>
        <View style={{ alignItems: 'center', paddingHorizontal: 20, paddingBottom: 38, gap: 12 }}>
          <TagBadge label="Sample Listing · Illustrative Demo Data" tone="neutral" />
          <Text
            style={[
              styles.heading,
              { textAlign: 'center', fontSize: isCompact ? 26 : 34, lineHeight: isCompact ? 32 : 40 },
            ]}
          >
            Clean Corrugated Cardboard Offcuts
          </Text>
          <Text
            style={{
              fontFamily: FONT.extrabold,
              fontSize: isCompact ? 46 : 72,
              lineHeight: isCompact ? 54 : 82,
              letterSpacing: -1.2,
              color: C.accent,
              textAlign: 'center',
            }}
          >
            1,200 kg · ₹12/kg
          </Text>
          <Text style={[styles.body, { fontWeight: '600', textAlign: 'center' }]}>
            Sitapura Industrial Area, Jaipur · Dry, sorted, strapped bales · Min order 200 kg
          </Text>
        </View>

        <View
          style={{
            height: 44,
            backgroundColor: C.cream,
            borderTopLeftRadius: 600,
            borderTopRightRadius: 600,
          }}
        />
      </View>

      {/* BAND 4: Floating Offer Estimator on Warm Cream */}
      <View style={{ backgroundColor: C.cream, paddingVertical: 38, paddingHorizontal: 20 }}>
        <View
          style={{
            width: '100%',
            maxWidth: 500,
            alignSelf: 'center',
            backgroundColor: C.white,
            borderRadius: 28,
            padding: 26,
            gap: 16,
            borderWidth: 1,
            borderColor: C.line,
            shadowColor: C.ink,
            shadowOffset: { width: 0, height: 14 },
            shadowOpacity: 0.08,
            shadowRadius: 26,
            elevation: 6,
          }}
        >
          <Text style={{ fontFamily: FONT.bold, fontSize: 22, color: C.ink, textAlign: 'center' }}>
            Estimate an order on this sample lot
          </Text>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
            }}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => setEstUnit('kg')}
              style={{ minHeight: 36, justifyContent: 'center' }}
            >
              <Text
                style={{
                  fontFamily: UI_FONT,
                  fontSize: 12,
                  fontWeight: estUnit === 'kg' ? '800' : '500',
                  color: estUnit === 'kg' ? C.ink : C.muted,
                }}
              >
                Kilograms (kg)
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="switch"
              accessibilityLabel="Toggle between kg and tonnes"
              accessibilityState={{ checked: estUnit === 'tonnes' }}
              onPress={() => setEstUnit((u) => (u === 'kg' ? 'tonnes' : 'kg'))}
              style={{
                width: 48,
                height: 26,
                borderRadius: 999,
                backgroundColor: C.accentBright,
                padding: 3,
                justifyContent: 'center',
                alignItems: estUnit === 'tonnes' ? 'flex-end' : 'flex-start',
              }}
            >
              <View style={{ width: 20, height: 20, borderRadius: 999, backgroundColor: C.white }} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setEstUnit('tonnes')}
              style={{ minHeight: 36, justifyContent: 'center' }}
            >
              <Text
                style={{
                  fontFamily: UI_FONT,
                  fontSize: 12,
                  fontWeight: estUnit === 'tonnes' ? '800' : '500',
                  color: estUnit === 'tonnes' ? C.ink : C.muted,
                }}
              >
                Metric tonnes
              </Text>
            </Pressable>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: C.soft,
              borderRadius: 999,
              paddingHorizontal: 18,
              minHeight: 50,
              justifyContent: 'space-between',
            }}
          >
            <TextInput
              accessibilityLabel="Estimated inquiry quantity"
              value={estQty}
              onChangeText={setEstQty}
              keyboardType="decimal-pad"
              style={{ flex: 1, fontFamily: UI_FONT, fontSize: 16, fontWeight: '700', color: C.ink }}
            />
            <View
              style={{
                backgroundColor: C.white,
                borderRadius: 999,
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderWidth: 1,
                borderColor: C.line,
              }}
            >
              <Text style={{ fontFamily: UI_FONT, fontSize: 11, fontWeight: '800', color: C.ink }}>
                {estUnit.toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={[styles.row, { justifyContent: 'space-between', gap: 8 }]}>
            {quickAmounts.map((val) => {
              const selected = estQty === val;
              return (
                <Pressable
                  key={val}
                  accessibilityRole="button"
                  onPress={() => setEstQty(val)}
                  style={{
                    flex: 1,
                    minWidth: 72,
                    minHeight: 40,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: selected ? C.accent : C.line,
                    backgroundColor: selected ? C.accentPale : C.white,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: UI_FONT,
                      fontSize: 12,
                      fontWeight: '700',
                      color: selected ? C.accentText : C.ink,
                    }}
                  >
                    {val} {estUnit}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View
            style={{
              backgroundColor: C.soft,
              borderRadius: 16,
              paddingHorizontal: 16,
              paddingVertical: 12,
              gap: 3,
            }}
          >
            <Text style={{ fontFamily: UI_FONT, fontSize: 14, fontWeight: '700', color: C.ink }}>
              Indicative value: ₹{estInr.toLocaleString('en-IN')} ({estKg.toLocaleString('en-IN')} kg × ₹12/kg)
            </Text>
            <Text style={styles.small}>
              Illustrative estimate only · Excludes transport, GST, and gate weighbridge check
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              label="Open sample lot"
              onPress={() => router.push({ pathname: '/lot', params: { id: 'sample-lot' } })}
              style={{ flex: 1 }}
            />
            <Button
              tint
              label="Browse all"
              onPress={() => router.push('/market')}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>

      {/* BAND 5: Full-Width 3-Column Operational Tools */}
      <View
        style={{
          backgroundColor: C.creamSoft,
          paddingVertical: 48,
          paddingHorizontal: 20,
          borderTopWidth: 1,
          borderColor: C.line,
        }}
      >
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', gap: 26 }}>
          <View style={{ alignItems: 'center', gap: 10 }}>
            <Text
              style={[
                styles.heading,
                { textAlign: 'center', fontSize: isCompact ? 26 : 36, lineHeight: isCompact ? 32 : 42 },
              ]}
            >
              Everything Needed To Run{'\n'}One Clean Exchange
            </Text>
            <ArrowActionLink label="See live lots" onPress={() => router.push('/market')} />
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
            {/* Card 1: Featured Lot */}
            <View
              style={{
                flex: 1,
                minWidth: 280,
                backgroundColor: C.white,
                borderRadius: 24,
                borderWidth: 1,
                borderColor: C.line,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: 132,
                  backgroundColor: '#222823',
                  padding: 18,
                  justifyContent: 'space-between',
                }}
              >
                <TagBadge label="Sample Lot · Jaipur" tone="cream" />
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Button
                    label="View lot"
                    onPress={() => router.push({ pathname: '/lot', params: { id: 'sample-lot' } })}
                    style={{ minHeight: 40, paddingHorizontal: 16 }}
                  />
                  <CircleArrowButton
                    accessibilityLabel="Open corrugated cardboard sample lot"
                    onPress={() => router.push({ pathname: '/lot', params: { id: 'sample-lot' } })}
                  />
                </View>
              </View>
              <View style={{ padding: 20, gap: 10 }}>
                <Text style={{ fontFamily: FONT.bold, fontSize: 20, color: C.ink }}>
                  Corrugated Cardboard
                </Text>
                <Text style={styles.small}>
                  Dry, strapped bales · ₹12/kg indicative · Sitapura Unit
                </Text>
                <View style={{ height: 6, borderRadius: 99, backgroundColor: C.soft, overflow: 'hidden' }}>
                  <View style={{ width: '100%', height: '100%', backgroundColor: C.accentBright }} />
                </View>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Text style={{ fontFamily: UI_FONT, fontSize: 13, fontWeight: '700', color: C.ink }}>
                    1,200 kg available
                  </Text>
                  <Text style={styles.small}>Min 200 kg</Text>
                </View>
              </View>
            </View>

            {/* Card 2: Orders & Pickups */}
            <View
              style={{
                flex: 1,
                minWidth: 280,
                backgroundColor: C.white,
                borderRadius: 24,
                borderWidth: 1,
                borderColor: C.line,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: 132,
                  backgroundColor: C.creamWarm,
                  padding: 18,
                  justifyContent: 'space-between',
                }}
              >
                <TagBadge label="Orders & Gate Checks" tone="mint" />
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Button
                    secondary
                    label="Open orders"
                    onPress={() => router.push('/activity')}
                    style={{ minHeight: 40, paddingHorizontal: 16 }}
                  />
                  <CircleArrowButton
                    active
                    accessibilityLabel="Open orders and pickups"
                    onPress={() => router.push('/activity')}
                  />
                </View>
              </View>
              <View style={{ padding: 20, gap: 10 }}>
                <Text style={{ fontFamily: FONT.bold, fontSize: 20, color: C.ink }}>
                  Pickups, Challans & Disputes
                </Text>
                <Text style={styles.small}>
                  Accept buyer inquiries, log partial truck weights, and confirm final delivery.
                </Text>
                <View style={[styles.row, { justifyContent: 'space-between', marginTop: 6 }]}>
                  <Text style={{ fontFamily: UI_FONT, fontSize: 13, fontWeight: '700', color: C.ink }}>
                    No double-booking
                  </Text>
                  <Text style={styles.small}>Full order timeline</Text>
                </View>
              </View>
            </View>

            {/* Card 3: Site Stock Log */}
            <View
              style={{
                flex: 1,
                minWidth: 280,
                backgroundColor: C.white,
                borderRadius: 24,
                borderWidth: 1,
                borderColor: C.line,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: 132,
                  backgroundColor: C.soft,
                  padding: 18,
                  justifyContent: 'space-between',
                }}
              >
                <TagBadge label="Factory Stock Log" tone="neutral" />
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Button
                    secondary
                    label="Open stock log"
                    onPress={() => router.push('/ledger')}
                    style={{ minHeight: 40, paddingHorizontal: 16 }}
                  />
                  <CircleArrowButton
                    accessibilityLabel="Open factory stock log"
                    onPress={() => router.push('/ledger')}
                  />
                </View>
              </View>
              <View style={{ padding: 20, gap: 10 }}>
                <Text style={{ fontFamily: FONT.bold, fontSize: 20, color: C.ink }}>
                  Site-Wise Material History
                </Text>
                <Text style={styles.small}>
                  Separate scrap generated, dispatched, and buyer-accepted for every factory unit.
                </Text>
                <View style={[styles.row, { justifyContent: 'space-between', marginTop: 6 }]}>
                  <Text style={{ fontFamily: UI_FONT, fontSize: 13, fontWeight: '700', color: C.ink }}>
                    Site-scoped
                  </Text>
                  <Text style={styles.small}>Clear weight basis</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* BAND 6: Plain-English EPR Intake Strip */}
      <View style={{ backgroundColor: C.white, paddingVertical: 44, paddingHorizontal: 20 }}>
        <View
          style={{
            width: '100%',
            maxWidth: 1180,
            alignSelf: 'center',
            backgroundColor: C.darkPanel,
            borderRadius: 28,
            padding: isCompact ? 22 : 36,
            gap: 24,
          }}
        >
          <View style={{ alignItems: 'center', gap: 10 }}>
            <View
              style={{
                backgroundColor: C.darkPanelSoft,
                borderRadius: 8,
                paddingHorizontal: 12,
                paddingVertical: 6,
              }}
            >
              <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.white }}>
                Separate Compliance Workspace
              </Text>
            </View>
            <Text
              style={[
                styles.heading,
                {
                  color: C.white,
                  textAlign: 'center',
                  fontSize: isCompact ? 26 : 36,
                  lineHeight: isCompact ? 32 : 43,
                },
              ]}
            >
              Not Sure Whether EPR Rules{'\n'}Apply To Your Factory?
            </Text>
          </View>

          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 24,
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1, minWidth: 270, maxWidth: 460, gap: 12 }}>
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: C.darkPanelSoft,
                  borderWidth: 1,
                  borderColor: C.darkPanelLine,
                  borderRadius: 999,
                  padding: 4,
                  gap: 4,
                }}
              >
                {(
                  [
                    ['role', 'Company Role'],
                    ['stream', 'Material Type'],
                    ['review', 'Specialist Check'],
                  ] as const
                ).map(([key, label]) => {
                  const active = eprTopic === key;
                  return (
                    <Pressable
                      key={key}
                      accessibilityRole="button"
                      onPress={() => setEprTopic(key)}
                      style={{
                        flex: 1,
                        minHeight: 38,
                        borderRadius: 999,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: active ? 'rgba(255,255,255,0.22)' : 'transparent',
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: UI_FONT,
                          fontSize: 12,
                          fontWeight: '700',
                          color: C.white,
                        }}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/epr')}
                style={{
                  backgroundColor: C.white,
                  borderRadius: 999,
                  minHeight: 46,
                  paddingHorizontal: 22,
                  alignSelf: 'flex-start',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    fontFamily: UI_FONT,
                    fontSize: 12,
                    fontWeight: '800',
                    color: C.ink,
                    letterSpacing: 0.7,
                  }}
                >
                  OPEN EPR INTAKE
                </Text>
              </Pressable>
            </View>

            <View style={{ flex: 1, minWidth: 260, gap: 10 }}>
              <Text style={{ fontFamily: UI_FONT, fontSize: 15, lineHeight: 23, color: 'rgba(255,255,255,0.88)' }}>
                {eprTopic === 'role'
                  ? 'EPR obligations depend on whether your company is a Brand Owner, Producer, Importer, or Packaging Converter — not simply how much factory scrap you generate.'
                  : eprTopic === 'stream'
                    ? 'Record the exact packaging or material stream and financial year (for example FY 2026-27) along with any portal registration reference.'
                    : 'Selling scrap on MedhaVerse never issues EPR certificates. Every intake is held for qualified human review and confirmed only against a cited statutory rule.'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* BAND 7: Try the 3-Role Pilot */}
      <View style={{ backgroundColor: C.white, paddingVertical: 42, paddingHorizontal: 20 }}>
        <View
          style={{
            width: '100%',
            maxWidth: 1180,
            alignSelf: 'center',
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 32,
          }}
        >
          <View style={{ flex: 1, minWidth: 280, gap: 16, alignItems: 'flex-start' }}>
            <TagBadge label="Try The Pilot Flow" tone="mint" />
            <Text
              style={[
                styles.heading,
                { fontSize: isCompact ? 30 : 40, lineHeight: isCompact ? 36 : 47 },
              ]}
            >
              Walk Through A Complete{'\n'}Factory-To-Buyer Trade
            </Text>
            <Text style={styles.subtitle}>
              Use the top Pilot Role bar to switch between Factory Owner, Scrap Buyer, and Reviewer
              — list a lot, approve it, place an order, record pickup, and confirm delivery.
            </Text>
            <View style={[styles.row, { gap: 16, marginTop: 4 }]}>
              <Button label="List scrap now" onPress={() => router.push('/create')} />
              <ArrowActionLink label="Switch pilot role" onPress={() => router.push('/profile')} />
            </View>
          </View>

          <View style={{ flex: 1, minWidth: 280, maxWidth: 390, alignSelf: 'center' }}>
            <MaterialOrbit />
          </View>
        </View>

        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', marginTop: 26 }}>
          <Notice>
            Pilot environment notice: sample listings, companies, and checks shown in demo mode are
            synthetic and reset on API restart. Live production trades require verified sign-in,
            document verification, and specialist review.
          </Notice>
        </View>
      </View>
    </Shell>
  );
}
