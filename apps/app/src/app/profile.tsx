import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage, getApiBaseUrl } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession, type Role } from '@/lib/session';
import { Button, C, ChipSelect, Notice, Pill, SectionHead, Shell, styles } from '@/components/medha';

export default function ProfileScreen() {
  const { role, setRole, me, activeOrganisation, apiOnline, refreshMe } = useSession();
  const { lang, setLang, t } = useI18n();
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const roleCards: { role: Role; title: string; scope: string }[] = [
    { role: 'producer', title: t.roleProducer, scope: 'Post scrap, manage sites, reply to buyers, and view stock logs.' },
    { role: 'operator', title: t.roleOperator, scope: 'Assigned unit only (Sitapura Unit, Jaipur); blocked at Bhiwadi.' },
    { role: 'buyer', title: t.roleBuyer, scope: 'Search lots, request stock, and confirm deliveries.' },
    { role: 'compliance', title: t.roleCompliance, scope: 'Manage EPR checks and inspect factory stock logs.' },
    { role: 'reviewer', title: t.roleReviewer, scope: 'Approve companies, scrap lots, gate checks, and disputes.' },
  ];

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
        eyebrow={t.profileEyebrow}
        title={t.profileTitle}
        description={t.profileDesc}
      />

      {!!msg && <Notice tone="ok">{msg}</Notice>}
      {!!error && <Notice error>{error}</Notice>}

      <View style={{ gap: 14 }}>
        <View style={styles.card}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>
            {t.languageHeading}
          </Text>
          <ChipSelect
            options={[
              { value: 'en', label: 'English' },
              { value: 'hi', label: 'हिन्दी (Hindi)' },
            ]}
            value={lang}
            onChange={setLang}
          />
        </View>

        <View style={styles.card}>
          <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink, flex: 1 }}>
              Current pilot identity
            </Text>
            <Pill label={apiOnline ? t.apiConnected : t.apiOffline} tone={apiOnline ? 'ok' : 'bad'} />
          </View>
          <Text style={styles.body}>
            Actor: {me?.displayName || `demo-${role}`} · Role: {role}
          </Text>
          <Text style={styles.small}>
            API: {getApiBaseUrl()}
            {activeOrganisation ? ` · ${activeOrganisation.name} (${activeOrganisation.status})` : ''}
          </Text>
          <View style={styles.row}>
            <Button secondary label={t.refreshBtn} onPress={refreshMe} />
            <Button secondary label={t.resetDemoBtn} disabled={busy} onPress={resetDemo} />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>
            Switch simulated pilot role
          </Text>
          {roleCards.map((item) => {
            const selected = role === item.role;
            return (
              <View
                key={item.role}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: selected ? C.accent : C.line,
                  backgroundColor: selected ? C.accentPale : C.white,
                  gap: 6,
                }}
              >
                <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
                  <Text style={{ fontWeight: '800', color: C.ink, flex: 1 }}>{item.title}</Text>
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

        <View style={styles.card}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>
            More pages
          </Text>
          <View style={styles.row}>
            <Button secondary label={t.stockLogBtn} onPress={() => router.push('/ledger')} />
            <Button secondary label={t.eprIntakeBtn} onPress={() => router.push('/epr')} />
            <Button secondary label={t.companySitesBtn} onPress={() => router.push('/organisation')} />
            <Button secondary label={t.navReview} onPress={() => router.push('/review')} />
            <Button secondary label={t.rulesTrust} onPress={() => router.push('/trust')} />
          </View>
        </View>
      </View>
    </Shell>
  );
}
