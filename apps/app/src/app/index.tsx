import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { api, type DashboardResponse } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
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
  const isCompact = width < 700;
  const { role, organisationId } = useSession();
  const { t } = useI18n();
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
          paddingTop: isCompact ? 22 : 48,
          paddingBottom: isCompact ? 24 : 34,
          paddingHorizontal: isCompact ? 14 : 20,
          borderBottomWidth: 1,
          borderColor: C.line,
        }}
      >
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', gap: isCompact ? 16 : 24 }}>
          <View style={{ alignItems: 'center', gap: isCompact ? 10 : 14 }}>
            <TagBadge label={t.heroBadge} tone="mint" />

            <Text
              style={[
                styles.title,
                { textAlign: 'center', maxWidth: 760 },
                isCompact && { fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
              ]}
            >
              {t.heroTitle1}{' '}
              <Text style={{ fontFamily: FONT.italic, color: C.accentText }}>{t.heroTitle2}</Text>
            </Text>

            <Text
              style={[
                styles.subtitle,
                { textAlign: 'center', maxWidth: 520, fontSize: isCompact ? 14 : 16 },
              ]}
            >
              {t.heroSub}
            </Text>

            <View
              style={[
                styles.row,
                { justifyContent: 'center', gap: 10, marginTop: 4, width: isCompact ? '100%' : undefined },
              ]}
            >
              <Button
                label={t.browseLotsBtn}
                onPress={() => router.push('/market')}
                style={isCompact ? { flex: 1 } : undefined}
              />
              <Button
                secondary
                label={t.sellScrapBtn}
                onPress={() => router.push('/create')}
                style={isCompact ? { flex: 1 } : undefined}
              />
            </View>
          </View>

          {nextActions.length > 0 && (
            <View
              style={{
                flexDirection: isCompact ? 'column' : 'row',
                flexWrap: 'wrap',
                gap: 10,
                justifyContent: 'center',
              }}
            >
              {nextActions.slice(0, 3).map((act) => (
                <Pressable
                  key={act.id}
                  onPress={() => router.push(act.href as any)}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    backgroundColor: C.white,
                    borderWidth: 1,
                    borderColor: C.lineStrong,
                    borderRadius: 14,
                    paddingHorizontal: 14,
                    paddingVertical: 11,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    width: isCompact ? '100%' : undefined,
                    minWidth: isCompact ? undefined : 240,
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
      <View
        style={{
          backgroundColor: C.white,
          paddingVertical: isCompact ? 26 : 42,
          paddingHorizontal: isCompact ? 14 : 20,
        }}
      >
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', gap: isCompact ? 16 : 22 }}>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <View style={{ gap: 2, flex: 1 }}>
              <Text style={styles.eyebrow}>{t.liveEyebrow}</Text>
              <Text style={[styles.heading, isCompact && { fontSize: 24, lineHeight: 30 }]}>
                {t.liveHeading}
              </Text>
            </View>
            <ArrowActionLink label={t.viewAllLots} onPress={() => router.push('/market')} />
          </View>

          {featuredLots.length === 0 ? (
            <View style={[styles.card, { backgroundColor: C.creamSoft }]}>
              <Text style={{ fontFamily: FONT.bold, fontSize: 19, color: C.ink }}>
                {t.sampleFallbackTitle}
              </Text>
              <Text style={styles.small}>{t.sampleFallbackSub}</Text>
              <View style={styles.row}>
                <Button label={t.browseLotsBtn} onPress={() => router.push('/market')} />
              </View>
            </View>
          ) : (
            <View
              style={{
                flexDirection: isCompact ? 'column' : 'row',
                flexWrap: 'wrap',
                gap: isCompact ? 12 : 16,
              }}
            >
              {featuredLots.slice(0, 3).map((lot) => (
                <View
                  key={lot.id}
                  style={[
                    styles.card,
                    isCompact
                      ? { width: '100%', justifyContent: 'space-between' }
                      : { flex: 1, minWidth: 280, maxWidth: 560, justifyContent: 'space-between' },
                  ]}
                >
                  <View style={{ gap: 8 }}>
                    <View style={[styles.row, { justifyContent: 'space-between' }]}>
                      <TagBadge
                        label={`${lot.city || 'Jaipur'} · ${lot.state || 'Rajasthan'}`}
                        tone="cream"
                      />
                      {Boolean(lot.isIllustrative) && <TagBadge label="Sample" tone="neutral" />}
                    </View>

                    <Text style={{ fontFamily: FONT.bold, fontSize: 21, color: C.ink }}>
                      {lot.material}
                    </Text>

                    <Text style={styles.small} numberOfLines={2}>
                      {lot.condition} · {t.minOrder} {(lot.minQuantityKg ?? 1).toLocaleString('en-IN')} kg
                    </Text>
                  </View>

                  <View style={{ gap: 10 }}>
                    <View style={styles.divider} />
                    <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontFamily: UI_FONT,
                            fontSize: 21,
                            fontWeight: '800',
                            color: C.accentText,
                          }}
                        >
                          {lot.pricePerKg != null ? `₹${lot.pricePerKg}/kg` : t.rateOnInquiry}
                        </Text>
                        <Text style={styles.small}>
                          {lot.availableKg.toLocaleString('en-IN')} {t.kgReady}
                          {lot.totalValueInr != null
                            ? ` · ${t.estPrefix} ₹${lot.totalValueInr.toLocaleString('en-IN')}`
                            : ''}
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
              ))}
            </View>
          )}
        </View>
      </View>

      {/* SECTION 3: Simple 3-Step Flow */}
      <View
        style={{
          backgroundColor: C.creamSoft,
          paddingVertical: isCompact ? 26 : 40,
          paddingHorizontal: isCompact ? 14 : 20,
          borderTopWidth: 1,
          borderColor: C.line,
        }}
      >
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', gap: isCompact ? 14 : 20 }}>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <Text style={[styles.heading, { flex: 1 }, isCompact && { fontSize: 22, lineHeight: 28 }]}>
              {t.howTitle}
            </Text>
            <ArrowActionLink label={t.rulesTrust} onPress={() => router.push('/trust')} />
          </View>

          <View
            style={{
              flexDirection: isCompact ? 'column' : 'row',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            {[
              { step: t.step1Title, desc: t.step1Desc, cta: t.step1Cta, href: '/create' as const },
              { step: t.step2Title, desc: t.step2Desc, cta: t.step2Cta, href: '/activity' as const },
              { step: t.step3Title, desc: t.step3Desc, cta: t.step3Cta, href: '/ledger' as const },
            ].map((item) => (
              <Pressable
                key={item.step}
                onPress={() => router.push(item.href)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.card,
                  isCompact
                    ? { width: '100%', opacity: pressed ? 0.85 : 1 }
                    : { flex: 1, minWidth: 250, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Text style={{ fontFamily: FONT.bold, fontSize: 19, color: C.ink }}>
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
            {t.homeFootnote}
          </Text>
        </View>
      </View>
    </Shell>
  );
}
