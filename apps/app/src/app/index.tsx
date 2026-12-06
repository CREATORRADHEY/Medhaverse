import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Text, View } from 'react-native';
import { MaterialOrbit } from '@/components/material-orbit';
import { Button, C, Notice, Pill, Shell, styles } from '@/components/medha';

export function generateMetadata(): Metadata {
  return {
    title: 'MedhaVerse | Surplus becomes supply',
    description:
      'A Rajasthan-first B2B exchange for usable industrial surplus. List, qualify, review, and document the handoff.',
  };
}

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Describe & evidence',
    body: 'Record site origin, measured or estimated kg, condition, and supporting metadata.',
  },
  {
    step: '02',
    title: 'Human review',
    body: 'Category classification and listing readiness are checked before buyers see supply.',
  },
  {
    step: '03',
    title: 'Atomic allocation',
    body: 'Buyer inquiries reserve exact quantities without double-booking or private data leaks.',
  },
  {
    step: '04',
    title: 'Documented handoff',
    body: 'Track pickup weight, delivery, acceptance or disputes in a site-specific ledger.',
  },
];

export default function HomeScreen() {
  return (
    <Shell>
      {/* Hero */}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 28,
          paddingTop: 22,
          paddingBottom: 34,
        }}
      >
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 460, minWidth: 0, gap: 18, alignItems: 'flex-start' }}>
          <Text style={styles.eyebrow}>Rajasthan Industrial Surplus Pilot</Text>
          <View accessible accessibilityLabel="Surplus becomes supply.">
            <Text style={[styles.title, { fontSize: 56, lineHeight: 61, letterSpacing: -2.8 }]}>
              Surplus
            </Text>
            <Text style={[styles.title, { fontSize: 56, lineHeight: 61, letterSpacing: -2.8 }]}>
              becomes
            </Text>
            <Text
              style={[
                styles.title,
                { fontSize: 56, lineHeight: 61, letterSpacing: -2.8, color: C.orange },
              ]}
            >
              supply.
            </Text>
          </View>
          <Text style={[styles.subtitle, { maxWidth: 520, fontSize: 17, lineHeight: 26 }]}>
            A structured B2B exchange for industrial by-products and packaging scrap in Rajasthan.
            Coordinate discovery, review, and physical handoffs with an auditable site history.
          </Text>
          <View style={[styles.row, { marginTop: 4 }]}>
            <Button label="Explore materials" onPress={() => router.push('/market')} />
            <Button secondary label="List material" onPress={() => router.push('/create')} />
          </View>
          <Text style={styles.small}>
            Interactive pilot · Illustrative demo data only · Material and document review required
          </Text>
        </View>

        <View
          style={{
            flexGrow: 1,
            flexShrink: 1,
            flexBasis: 340,
            minWidth: 0,
            maxWidth: 440,
            alignSelf: 'center',
          }}
        >
          <MaterialOrbit />
        </View>
      </View>

      {/* Truthful Illustrative Listing Preview */}
      <View style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 34, marginTop: 8 }}>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 24,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 380, minWidth: 0, gap: 10 }}>
            <Text style={styles.eyebrow}>How the exchange works</Text>
            <Text style={[styles.heading, { fontSize: 33, lineHeight: 39 }]}>
              Clear material specs before movement.
            </Text>
            <Text style={[styles.subtitle, { maxWidth: 510 }]}>
              Every lot records its site, measurement basis, and review status. Buyers never see
              private company documents during public browsing.
            </Text>
            <Button
              secondary
              label="Read trust & regulatory boundaries"
              onPress={() => router.push('/trust')}
              style={{ alignSelf: 'flex-start', marginTop: 4 }}
            />
          </View>

          <View
            style={{
              flexGrow: 1,
              flexShrink: 1,
              flexBasis: 360,
              minWidth: 0,
              maxWidth: 500,
              backgroundColor: C.white,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: C.line,
              padding: 22,
              gap: 12,
              shadowColor: '#463D35',
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.07,
              shadowRadius: 24,
              elevation: 4,
            }}
          >
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <Pill label="Illustrative demo listing" tone="warn" />
              <Text style={styles.small}>Jaipur · Rajasthan</Text>
            </View>
            <View style={{ gap: 4 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>
                Corrugated cardboard offcuts
              </Text>
              <Text style={styles.small}>1,200 kg · ₹12/kg indicative · Dry, sorted, strapped bales</Text>
            </View>
            <View style={styles.divider} />
            <Text style={styles.body}>
              Clean packaging offcuts with measured weight basis recorded by the producer. Synthetic
              pilot example — does not represent a live shipment.
            </Text>
            <Button
              secondary
              label="View material details"
              onPress={() => router.push({ pathname: '/lot', params: { id: 'sample-lot' } })}
              style={{ alignSelf: 'flex-start' }}
            />
          </View>
        </View>
      </View>

      {/* Structured 4-step workflow strip (editorial timeline, not generic 3 feature cards) */}
      <View
        style={{
          marginTop: 38,
          backgroundColor: C.white,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: C.line,
          padding: 20,
          gap: 16,
        }}
      >
        <Text style={styles.eyebrow}>End-to-end pilot flow</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          {PROCESS_STEPS.map((item) => (
            <View key={item.step} style={{ flexGrow: 1, flexBasis: 210, minWidth: 180, gap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: C.orange }}>{item.step}</Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>{item.title}</Text>
              <Text style={styles.small}>{item.body}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Clearly separate EPR workspace section */}
      <View
        style={{
          marginTop: 34,
          paddingVertical: 26,
          borderTopWidth: 1,
          borderBottomWidth: 1,
          borderColor: C.line,
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 20,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 480, minWidth: 0, gap: 6 }}>
          <Text style={styles.eyebrow}>Separate EPR applicability workspace</Text>
          <Text style={[styles.heading, { fontSize: 25 }]}>Know what needs specialist review.</Text>
          <Text style={styles.subtitle}>
            Organise legal-entity role, material category, and reporting period for qualified human
            review. Trading scrap on MedhaVerse never establishes EPR compliance or issues
            certificates.
          </Text>
        </View>
        <Button secondary label="Open EPR intake" onPress={() => router.push('/epr')} />
      </View>

      <View style={{ marginTop: 22 }}>
        <Notice>
          Synthetic pilot environment: listings, organisations, checks, and balances shown in demo
          mode are illustrative and reset on API restart. Live deployment requires verified sign-in,
          private document storage, and category-specific regulatory review.
        </Notice>
      </View>
    </Shell>
  );
}
