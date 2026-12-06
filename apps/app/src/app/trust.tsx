import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Text, View } from 'react-native';
import { Button, C, Notice, SectionHead, Shell, styles } from '@/components/medha';

export function generateMetadata(): Metadata {
  return {
    title: 'Trust & Regulatory Boundaries | MedhaVerse',
    description: 'How MedhaVerse separates industrial surplus exchange from statutory EPR compliance.',
  };
}

const BOUNDARIES = [
  'Not every Indian company has the same EPR obligation; rules depend on entity role, material type, volume thresholds, and financial year.',
  'Buying or selling scrap on MedhaVerse does not automatically complete EPR compliance.',
  'MedhaVerse does not issue official EPR certificates or file government portal returns.',
  'Truck pickup or delivery does not prove final recycling without verified processing proof.',
  'Uploaded slips in this pilot are for demonstration and have not been government-verified.',
  'Unclear or unclassified scrap categories always go to a human reviewer.',
];

export default function TrustScreen() {
  return (
    <Shell>
      <SectionHead
        eyebrow="RULES & TRUST"
        title="Clear rules for scrap trade & EPR."
        description="What MedhaVerse helps with — and what stays strictly with regulators and qualified compliance specialists."
      />

      <View style={{ gap: 18 }}>
        <View style={styles.card}>
          <Text style={{ fontSize: 19, fontWeight: '800', color: C.ink }}>
            Non-negotiable regulatory boundaries
          </Text>
          {BOUNDARIES.map((text, idx) => (
            <View key={idx} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <Text style={{ fontWeight: '800', color: C.orange }}>{idx + 1}.</Text>
              <Text style={[styles.body, { flex: 1 }]}>{text}</Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={{ fontSize: 19, fontWeight: '800', color: C.ink }}>
            Demo pilot vs live marketplace
          </Text>
          <Text style={styles.body}>
            This pilot uses sample Rajasthan data (such as 1,200 kg cardboard offcuts in Jaipur at
            ₹12/kg). Live commercial trade remains gated until verified login, database storage,
            document verification, and compliance checks are turned on.
          </Text>
          <View style={styles.row}>
            <Button label="Browse scrap lots" onPress={() => router.push('/market')} />
            <Button secondary label="Switch role / account" onPress={() => router.push('/profile')} />
          </View>
        </View>

        <Notice>
          Qualified local specialists must review category-specific rules and movement documents
          before any real industrial waste or by-product shipment.
        </Notice>
      </View>
    </Shell>
  );
}
