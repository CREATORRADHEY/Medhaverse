import { useState } from 'react';
import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { HeroCapsule, MaterialOrbit } from '@/components/material-orbit';
import {
  ArrowActionLink,
  Button,
  C,
  CircleArrowButton,
  FONT,
  Notice,
  Shell,
  TagBadge,
  styles,
} from '@/components/medha';

export function generateMetadata(): Metadata {
  return {
    title: 'MedhaVerse | Surplus becomes supply',
    description:
      'A Rajasthan-first B2B exchange for usable industrial surplus. List, qualify, review, and document the handoff.',
  };
}

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const isCompact = width < 720;

  const [estUnit, setEstUnit] = useState<'kg' | 'tonnes'>('kg');
  const [estQty, setEstQty] = useState('1200');
  const [eprPreviewRole, setEprPreviewRole] = useState<'review' | 'possible' | 'rule'>('review');

  const quickAmounts = estUnit === 'kg' ? ['200', '500', '1200', '2500'] : ['0.5', '1.2', '2.5', '5'];

  return (
    <Shell fullBleedHero>
      {/* BAND 1: Centered Editorial Hero (Reference Frame 16) */}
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
            <TagBadge label="Rajasthan Industrial Surplus Pilot" tone="mint" />

            <View
              accessible
              accessibilityLabel="Surplus becomes supply."
              style={{ alignItems: 'center', gap: 6 }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: isCompact ? 10 : 18,
                }}
              >
                <Text
                  style={[
                    styles.title,
                    isCompact && { fontSize: 40, lineHeight: 46, letterSpacing: -1.8 },
                  ]}
                >
                  Surplus
                </Text>
                <HeroCapsule />
                <Text
                  style={[
                    styles.title,
                    isCompact && { fontSize: 40, lineHeight: 46, letterSpacing: -1.8 },
                  ]}
                >
                  becomes
                </Text>
              </View>
              <Text
                style={[
                  styles.title,
                  { fontFamily: FONT.italic },
                  isCompact && { fontSize: 40, lineHeight: 46, letterSpacing: -1.0 },
                ]}
              >
                supply.
              </Text>
            </View>

            <Text style={[styles.subtitle, { textAlign: 'center', maxWidth: 560 }]}>
              A Rajasthan-first B2B exchange to list usable industrial materials, verify eligibility,
              reserve quantities atomically, and track physical handoffs.
            </Text>

            <View style={[styles.row, { justifyContent: 'center', gap: 18, marginTop: 4 }]}>
              <Button label="Explore materials" onPress={() => router.push('/market')} />
              <ArrowActionLink label="List material" onPress={() => router.push('/create')} />
            </View>
          </View>

          {/* Bottom Hero Strip (Honest pilot cluster labels, no fake partners) */}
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
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/profile')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}
            >
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: C.lineStrong,
                  backgroundColor: C.white,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="shield-checkmark-outline" size={16} color={C.ink} />
              </View>
              <Text style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.8, color: C.ink }}>
                SYNTHETIC PILOT
              </Text>
            </Pressable>

            <View style={[styles.row, { gap: 22 }]}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: C.ink, letterSpacing: 0.4 }}>
                Sitapura · Jaipur
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '700', color: C.muted, letterSpacing: 0.4 }}>
                RIICO · Bhiwadi
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '700', color: C.muted, letterSpacing: 0.4 }}>
                Boranada · Jodhpur
              </Text>
            </View>

            <ArrowActionLink label="Trust & rules" onPress={() => router.push('/trust')} />
          </View>
        </View>
      </View>

      {/* BAND 2: Centered Heading + 3 Distinct Action Cards (Reference Frames 1-2) */}
      <View style={{ backgroundColor: C.white, paddingVertical: 54, paddingHorizontal: 20 }}>
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', gap: 30 }}>
          <View style={{ alignItems: 'center', gap: 12 }}>
            <TagBadge label="What We Do" tone="mint" />
            <Text
              style={[
                styles.heading,
                { textAlign: 'center', fontSize: isCompact ? 28 : 38, lineHeight: isCompact ? 34 : 44 },
              ]}
            >
              Structured Supply And{'\n'}Auditable Handoffs
            </Text>
            <ArrowActionLink label="Open workspace" onPress={() => router.push('/workspace')} />
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
            {/* Card 1: List Material */}
            <View
              style={[
                styles.card,
                {
                  flexBasis: 300,
                  flexGrow: 1,
                  minHeight: 270,
                  justifyContent: 'space-between',
                },
              ]}
            >
              <View style={{ gap: 14 }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 999,
                    backgroundColor: C.soft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="add-circle-outline" size={20} color={C.ink} />
                </View>
                <Text style={{ fontFamily: FONT.bold, fontSize: 22, color: C.ink }}>
                  4-Step Lot Capture
                </Text>
                <Text style={styles.subtitle}>
                  Record material category, origin, measured or estimated kg, and evidence metadata
                  before submitting for human review.
                </Text>
              </View>
              <View style={[styles.row, { justifyContent: 'space-between', marginTop: 10 }]}>
                <Text style={styles.small}># Offline Drafts  # kg Normalised</Text>
                <CircleArrowButton
                  accessibilityLabel="Open 4-step material capture"
                  onPress={() => router.push('/create')}
                />
              </View>
            </View>

            {/* Card 2: Highlighted Warm Cream Card (Reference Frame 2 middle card) */}
            <View
              style={[
                styles.card,
                {
                  flexBasis: 300,
                  flexGrow: 1,
                  minHeight: 270,
                  justifyContent: 'space-between',
                  backgroundColor: C.creamSoft,
                  borderColor: C.creamWarm,
                },
              ]}
            >
              <View style={{ gap: 14 }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 999,
                    backgroundColor: C.white,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="search-outline" size={20} color={C.ink} />
                </View>
                <Text style={{ fontFamily: FONT.bold, fontSize: 22, color: C.ink }}>
                  Discover Eligible Supply
                </Text>
                <Text style={styles.subtitle}>
                  Search reviewed Rajasthan lots by stream, city, condition, and quantity. Private
                  company documents stay hidden during discovery.
                </Text>
              </View>
              <View style={[styles.row, { justifyContent: 'space-between', marginTop: 10 }]}>
                <Text style={styles.small}># Match Reasons  # Atomic Reserve</Text>
                <CircleArrowButton
                  active
                  accessibilityLabel="Explore materials"
                  onPress={() => router.push('/market')}
                />
              </View>
            </View>

            {/* Card 3: Site Ledger */}
            <View
              style={[
                styles.card,
                {
                  flexBasis: 300,
                  flexGrow: 1,
                  minHeight: 270,
                  justifyContent: 'space-between',
                },
              ]}
            >
              <View style={{ gap: 14 }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 999,
                    backgroundColor: C.soft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="document-text-outline" size={20} color={C.ink} />
                </View>
                <Text style={{ fontFamily: FONT.bold, fontSize: 22, color: C.ink }}>
                  Site Material Ledger
                </Text>
                <Text style={styles.subtitle}>
                  Track generation, allocation, pickup weight, delivery, and evidence-backed
                  confirmation without double-counting reposts.
                </Text>
              </View>
              <View style={[styles.row, { justifyContent: 'space-between', marginTop: 10 }]}>
                <Text style={styles.small}># Site Scoped  # Append Only</Text>
                <CircleArrowButton
                  accessibilityLabel="Open site material ledger"
                  onPress={() => router.push('/ledger')}
                />
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* BAND 3: Curved Transition & Synthetic Lot Spotlight (Reference Frames 3-5) */}
      <View style={{ backgroundColor: C.white, paddingTop: 24 }}>
        <View style={{ alignItems: 'center', paddingHorizontal: 20, paddingBottom: 42, gap: 14 }}>
          <TagBadge label="Illustrative Pilot Lot" tone="neutral" />
          <Text
            style={[
              styles.heading,
              { textAlign: 'center', fontSize: isCompact ? 26 : 34, lineHeight: isCompact ? 32 : 40 },
            ]}
          >
            Clean Corrugated{'\n'}Cardboard Offcuts
          </Text>
          <Text
            style={{
              fontFamily: FONT.extrabold,
              fontSize: isCompact ? 56 : 84,
              lineHeight: isCompact ? 64 : 94,
              letterSpacing: -1.5,
              color: C.accentBright,
            }}
          >
            1,200 kg
          </Text>
          <Text style={[styles.body, { fontWeight: '700', textAlign: 'center' }]}>
            Indicative ₹12/kg · Sitapura Unit, Jaipur · Synthetic Demo Data
          </Text>
        </View>

        {/* Curved Cream Wave Transition */}
        <View
          style={{
            height: 46,
            backgroundColor: C.cream,
            borderTopLeftRadius: 600,
            borderTopRightRadius: 600,
          }}
        />
      </View>

      {/* BAND 4: Centered Floating White Card on Warm Cream (Reference Frame 6) */}
      <View style={{ backgroundColor: C.cream, paddingVertical: 40, paddingHorizontal: 20 }}>
        <View
          style={{
            width: '100%',
            maxWidth: 480,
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
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink, textAlign: 'center' }}>
            Quick inquiry estimator
          </Text>

          {/* Segmented Unit Switch */}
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
                  fontSize: 12,
                  fontWeight: estUnit === 'tonnes' ? '800' : '500',
                  color: estUnit === 'tonnes' ? C.ink : C.muted,
                }}
              >
                Metric tonnes
              </Text>
            </Pressable>
          </View>

          {/* Quantity Pill Input */}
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
              style={{ flex: 1, fontSize: 16, fontWeight: '700', color: C.ink }}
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
              <Text style={{ fontSize: 11, fontWeight: '800', color: C.ink }}>
                {estUnit.toUpperCase()}
              </Text>
            </View>
          </View>

          {/* Quick Select Pill Chips */}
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
              borderRadius: 999,
              paddingHorizontal: 18,
              paddingVertical: 13,
            }}
          >
            <Text style={styles.small}>
              Illustrative rate: ₹12/kg · Corrugated cardboard (Jaipur)
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              label="View lot"
              onPress={() => router.push({ pathname: '/lot', params: { id: 'sample-lot' } })}
              style={{ flex: 1 }}
            />
            <Button
              tint
              label="List similar"
              onPress={() => router.push('/create')}
              style={{ flex: 1 }}
            />
          </View>
        </View>

        <View style={{ alignItems: 'center', marginTop: 22 }}>
          <ArrowActionLink
            label="Documentation gate rules"
            onPress={() => router.push('/trust')}
          />
        </View>
      </View>

      {/* BAND 5: Featured Pilot Stream Cards with Progress Meter (Reference Frame 8) */}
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
              Active Material Lots &{'\n'}Exchange Pipelines
            </Text>
            <ArrowActionLink label="See all materials" onPress={() => router.push('/market')} />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 16, paddingVertical: 4 }}
          >
            {/* Card 1: Featured Jaipur Sample Lot (Frame 8 style with progress bar) */}
            <View
              style={{
                width: isCompact ? 290 : 350,
                backgroundColor: C.white,
                borderRadius: 26,
                borderWidth: 1,
                borderColor: C.line,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: 150,
                  backgroundColor: '#252B26',
                  padding: 18,
                  justifyContent: 'space-between',
                }}
              >
                <TagBadge label="Illustrative Demo Lot" tone="cream" />
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Button
                    label="Inspect lot"
                    onPress={() => router.push({ pathname: '/lot', params: { id: 'sample-lot' } })}
                    style={{ minHeight: 40, paddingHorizontal: 16 }}
                  />
                  <CircleArrowButton
                    accessibilityLabel="Open corrugated cardboard lot"
                    onPress={() => router.push({ pathname: '/lot', params: { id: 'sample-lot' } })}
                  />
                </View>
              </View>
              <View style={{ padding: 20, gap: 10 }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>
                  Corrugated cardboard, Jaipur
                </Text>
                <Text style={styles.small}>Dry, sorted, strapped bales · ₹12/kg indicative</Text>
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
                      width: '100%',
                      height: '100%',
                      backgroundColor: C.accentBright,
                      borderRadius: 99,
                    }}
                  />
                </View>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: C.ink }}>1,200 kg</Text>
                  <Text style={styles.small}>100% available</Text>
                </View>
              </View>
            </View>

            {/* Card 2: Exchanges & Handoffs */}
            <View
              style={{
                width: isCompact ? 290 : 350,
                backgroundColor: C.white,
                borderRadius: 26,
                borderWidth: 1,
                borderColor: C.line,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: 150,
                  backgroundColor: C.creamWarm,
                  padding: 18,
                  justifyContent: 'space-between',
                }}
              >
                <TagBadge label="Exchange Pipeline" tone="mint" />
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Button
                    secondary
                    label="Open exchanges"
                    onPress={() => router.push('/activity')}
                    style={{ minHeight: 40, paddingHorizontal: 16 }}
                  />
                  <CircleArrowButton
                    active
                    accessibilityLabel="Open exchanges and orders"
                    onPress={() => router.push('/activity')}
                  />
                </View>
              </View>
              <View style={{ padding: 20, gap: 10 }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>
                  Inquiries, Pickups & Disputes
                </Text>
                <Text style={styles.small}>
                  Atomic reservation, illustrative demo checks, partial pickup & weight disputes
                </Text>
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
                      width: '65%',
                      height: '100%',
                      backgroundColor: C.ink,
                      borderRadius: 99,
                    }}
                  />
                </View>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: C.ink }}>Server-guarded</Text>
                  <Text style={styles.small}>Idempotent</Text>
                </View>
              </View>
            </View>

            {/* Card 3: Reviewer Queue */}
            <View
              style={{
                width: isCompact ? 290 : 350,
                backgroundColor: C.white,
                borderRadius: 26,
                borderWidth: 1,
                borderColor: C.line,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: 150,
                  backgroundColor: C.soft,
                  padding: 18,
                  justifyContent: 'space-between',
                }}
              >
                <TagBadge label="Internal Queue" tone="neutral" />
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Button
                    secondary
                    label="Review queue"
                    onPress={() => router.push('/review')}
                    style={{ minHeight: 40, paddingHorizontal: 16 }}
                  />
                  <CircleArrowButton
                    accessibilityLabel="Open internal review queue"
                    onPress={() => router.push('/review')}
                  />
                </View>
              </View>
              <View style={{ padding: 20, gap: 10 }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>
                  Classification & Gate Review
                </Text>
                <Text style={styles.small}>
                  Separate trust boundary requiring actor, UTC timestamp, and written reason
                </Text>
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
                      width: '80%',
                      height: '100%',
                      backgroundColor: C.accent,
                      borderRadius: 99,
                    }}
                  />
                </View>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: C.ink }}>Human-in-loop</Text>
                  <Text style={styles.small}>Fail-closed</Text>
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>

      {/* BAND 6: Dark Atmospheric Frosted-Glass EPR Intake Panel (Reference Frame 10) */}
      <View style={{ backgroundColor: C.white, paddingVertical: 46, paddingHorizontal: 20 }}>
        <View
          style={{
            width: '100%',
            maxWidth: 1180,
            alignSelf: 'center',
            backgroundColor: C.darkPanel,
            borderRadius: 30,
            padding: isCompact ? 22 : 38,
            gap: 28,
          }}
        >
          <View style={{ alignItems: 'center', gap: 12 }}>
            <View
              style={{
                backgroundColor: C.darkPanelSoft,
                borderRadius: 8,
                paddingHorizontal: 12,
                paddingVertical: 6,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: C.white }}>
                Separate EPR Workspace
              </Text>
            </View>
            <Text
              style={[
                styles.heading,
                {
                  color: C.white,
                  textAlign: 'center',
                  fontSize: isCompact ? 26 : 36,
                  lineHeight: isCompact ? 32 : 42,
                },
              ]}
            >
              We Keep Regulatory Intake{'\n'}Bounded And Review-Led
            </Text>
          </View>

          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 26,
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1, minWidth: 270, maxWidth: 440, gap: 14 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.white }}>
                Applicability intake structure
              </Text>

              <View
                style={{
                  backgroundColor: C.darkPanelSoft,
                  borderWidth: 1,
                  borderColor: C.darkPanelLine,
                  borderRadius: 999,
                  paddingHorizontal: 18,
                  paddingVertical: 13,
                }}
              >
                <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>
                  Legal entity role
                </Text>
                <Text style={{ fontSize: 15, fontWeight: '700', color: C.white }}>
                  Brand Owner / Converter / Importer
                </Text>
              </View>

              <View
                style={{
                  backgroundColor: C.darkPanelSoft,
                  borderWidth: 1,
                  borderColor: C.darkPanelLine,
                  borderRadius: 999,
                  paddingHorizontal: 18,
                  paddingVertical: 13,
                }}
              >
                <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>
                  Reporting period
                </Text>
                <Text style={{ fontSize: 15, fontWeight: '700', color: C.white }}>FY 2026-27</Text>
              </View>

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
                    ['review', 'Needs Review'],
                    ['possible', 'Possibly'],
                    ['rule', 'Rule Source'],
                  ] as const
                ).map(([key, label]) => {
                  const active = eprPreviewRole === key;
                  return (
                    <Pressable
                      key={key}
                      accessibilityRole="button"
                      onPress={() => setEprPreviewRole(key)}
                      style={{
                        flex: 1,
                        minHeight: 38,
                        borderRadius: 999,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: active ? 'rgba(255,255,255,0.22)' : 'transparent',
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: C.white }}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={[styles.row, { gap: 14, marginTop: 4 }]}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/epr')}
                  style={{
                    backgroundColor: C.white,
                    borderRadius: 999,
                    minHeight: 46,
                    paddingHorizontal: 22,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: C.ink, letterSpacing: 0.7 }}>
                    OPEN EPR INTAKE
                  </Text>
                </Pressable>
                <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.78)', flex: 1 }}>
                  No automated certificates or scrap-weight calculations.
                </Text>
              </View>
            </View>

            <View style={{ flex: 1, minWidth: 260, gap: 12 }}>
              <Text style={{ fontSize: 15, lineHeight: 23, color: 'rgba(255,255,255,0.86)' }}>
                {eprPreviewRole === 'review'
                  ? 'Every new intake defaults to needs_expert_review or possibly_applicable until reviewed by a qualified specialist.'
                  : eprPreviewRole === 'possible'
                    ? 'Applicability depends on entity role, material category, thresholds, and period — never on scrap weight alone.'
                    : 'Confirmed applicability can only be recorded alongside an explicit statutory rule source, reviewer identity, and review date.'}
              </Text>
              <Text style={{ fontSize: 13, lineHeight: 20, color: 'rgba(255,255,255,0.68)' }}>
                Official filings and EPR certificates remain strictly within the applicable
                government portal.
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* BAND 7: Circular Orbit CTA Band (Reference Frame 14) */}
      <View style={{ backgroundColor: C.white, paddingVertical: 44, paddingHorizontal: 20 }}>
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
            <TagBadge label="Take Action" tone="mint" />
            <Text
              style={[
                styles.heading,
                { fontSize: isCompact ? 30 : 40, lineHeight: isCompact ? 36 : 46 },
              ]}
            >
              Join The Rajasthan{'\n'}Surplus Exchange Pilot
            </Text>
            <Text style={styles.subtitle}>
              Test the complete Producer, Site Operator, Buyer, Compliance, and Reviewer flows
              locally with transparent state guards and synthetic demo data.
            </Text>
            <View style={[styles.row, { gap: 16, marginTop: 4 }]}>
              <Button label="List material" onPress={() => router.push('/create')} />
              <ArrowActionLink label="Explore lots" onPress={() => router.push('/market')} />
            </View>
          </View>

          <View style={{ flex: 1, minWidth: 280, maxWidth: 420, alignSelf: 'center' }}>
            <MaterialOrbit />
          </View>
        </View>

        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', marginTop: 28 }}>
          <Notice>
            Synthetic pilot environment: all demo listings, entities, and checks reset on API
            restart and do not represent a live authorised marketplace.
          </Notice>
        </View>
      </View>
    </Shell>
  );
}
