import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage, getApiBaseUrl } from '@/lib/api';
import { useSession, type Role } from '@/lib/session';
import { Button, C, Notice, Pill, SectionHead, Shell, styles } from '@/components/medha';

const ROLE_CARDS: { role: Role; title: string; scope: string }[] = [
  { role: 'producer', title: 'Producer Owner', scope: 'Full access to own company, sites, invites, lots, inquiries, orders & ledger.' },
  { role: 'operator', title: 'Site Operator', scope: 'Scoped strictly to assigned site (Sitapura Unit, Jaipur); blocked at Bhiwadi.' },
  { role: 'buyer', title: 'Buyer Procurement', scope: 'Discover eligible lots, submit inquiries, accept or dispute deliveries.' },
  { role: 'compliance', title: 'Compliance Manager', scope: 'Manage EPR applicability intake and inspect site ledger records.' },
  { role: 'reviewer', title: 'MedhaVerse Reviewer', scope: 'Separate trust boundary: review orgs, lots, demo order checks, disputes & EPR.' },
];

export default function ProfileScreen() {
  const { role, setRole, me, activeOrganisation, apiOnline, refreshMe } = useSession();
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const resetDemo = async () => {
    setBusy(true);
    setMsg('');
    setError('');
    try {
      await api(role, '/v1/demo/reset', { method: 'POST' });
      await refreshMe();
      setMsg('Local pilot data reset to clean synthetic Rajasthan seed state.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell>
      <SectionHead
        eyebrow="PILOT IDENTITY & PRODUCTION GATES"
        title="Demo role simulation vs production sign-in."
        description="This local build uses an explicit demo role header for pilot testing. Production deployment requires verified Supabase JWT authentication and never accepts client-selected role headers."
      />

      {!!msg && <Notice tone="ok">{msg}</Notice>}
      {!!error && <Notice error>{error}</Notice>}

      <View style={{ gap: 18 }}>
        {/* Active Session */}
        <View style={styles.card}>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <Text style={{ fontSize: 19, fontWeight: '800', color: C.ink }}>
              Current pilot identity
            </Text>
            <Pill label={apiOnline ? 'API Connected' : 'API Offline'} tone={apiOnline ? 'ok' : 'bad'} />
          </View>
          <Text style={styles.body}>
            Actor: {me?.displayName || `demo-${role}`} · Role: {role}
          </Text>
          <Text style={styles.small}>
            API endpoint: {getApiBaseUrl()}
            {activeOrganisation ? ` · Active org: ${activeOrganisation.name} (${activeOrganisation.status})` : ''}
          </Text>
          <View style={styles.row}>
            <Button secondary label="Refresh session" onPress={refreshMe} />
            <Button secondary label="Reset demo data" disabled={busy} onPress={resetDemo} />
          </View>
        </View>

        {/* Role Switch Cards */}
        <View style={styles.card}>
          <Text style={{ fontSize: 19, fontWeight: '800', color: C.ink }}>
            Switch simulated pilot role
          </Text>
          {ROLE_CARDS.map((item) => {
            const selected = role === item.role;
            return (
              <View
                key={item.role}
                style={{
                  padding: 14,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: selected ? C.orange : C.line,
                  backgroundColor: selected ? C.pale : C.white,
                  gap: 6,
                }}
              >
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Text style={{ fontWeight: '800', color: C.ink }}>{item.title}</Text>
                  <Button
                    secondary={!selected}
                    label={selected ? 'Active' : 'Use role'}
                    onPress={() => setRole(item.role)}
                  />
                </View>
                <Text style={styles.small}>{item.scope}</Text>
              </View>
            );
          })}
        </View>

        {/* Quick Links for Mobile Tabs */}
        <View style={styles.card}>
          <Text style={{ fontSize: 19, fontWeight: '800', color: C.ink }}>
            Workspaces & governance
          </Text>
          <View style={styles.row}>
            <Button secondary label="Site Ledger" onPress={() => router.push('/ledger')} />
            <Button secondary label="EPR Intake" onPress={() => router.push('/epr')} />
            <Button secondary label="Organisation & Sites" onPress={() => router.push('/organisation')} />
            <Button secondary label="Review Queue" onPress={() => router.push('/review')} />
            <Button secondary label="Trust & Regulatory" onPress={() => router.push('/trust')} />
          </View>
        </View>

        {/* Production Sign-In Gate Notice */}
        <View style={styles.card}>
          <Text style={{ fontSize: 19, fontWeight: '800', color: C.ink }}>
            Production sign-in & blocked gates
          </Text>
          <Text style={styles.small}>
            In production (`NODE_ENV=production` / `DEMO_MODE=false`), `x-demo-actor` is rejected
            with 401. Real transactions are blocked until Supabase Auth (`SUPABASE_URL`), persistent
            PostgreSQL (`DATABASE_URL`), private document storage (`EVIDENCE_STORAGE_BUCKET`),
            category-specific permit rules, and qualified reviewer provisioning are configured.
          </Text>
        </View>
      </View>
    </Shell>
  );
}
