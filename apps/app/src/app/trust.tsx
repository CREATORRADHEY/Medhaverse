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
  'Not every large Indian company has an identical EPR obligation; obligations depend on legal entity role, material category, thresholds, and reporting period.',
  'Listing, reserving, or trading material on MedhaVerse never satisfies EPR compliance.',
  'MedhaVerse does not issue official EPR certificates or submit government returns.',
  'Pickup or delivery of material does not prove final recycling; only evidence-backed processed_confirmed events record downstream confirmation.',
  'Uploaded document metadata in this pilot has not been verified by a government authority.',
  'No AI model approves legal authorisations, waste classifications, or EPR determinations. Unknown classifications always go to human review.',
];

export default function TrustScreen() {
  return (
    <Shell>
      <SectionHead
        eyebrow="TRUST, PROCESS & BOUNDARIES"
        title="Built to fail closed, never overclaim."
        description="MedhaVerse is an operational exchange and material history pilot for Rajasthan industrial clusters. Here is what the platform verifies — and what remains strictly with regulators and qualified specialists."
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
            Pilot vs. live production marketplace
          </Text>
          <Text style={styles.body}>
            The current build runs with clearly labelled synthetic Rajasthan pilot data (such as
            1,200 kg of clean corrugated cardboard offcuts in Jaipur at ₹12/kg indicative). Live
            commercial transactions remain gated until verified authentication, persistent PostgreSQL,
            private document storage, category-specific permit rules, and monitoring are provisioned.
          </Text>
          <View style={styles.row}>
            <Button label="Explore demo exchange" onPress={() => router.push('/market')} />
            <Button secondary label="Check pilot profile" onPress={() => router.push('/profile')} />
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
