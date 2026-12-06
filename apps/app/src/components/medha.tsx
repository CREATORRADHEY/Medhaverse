import React, { useRef } from 'react';
import { Link, router, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '@/lib/i18n';
import { useSession, type Role } from '@/lib/session';
import { C, FONT, statusTone, TONE_COLORS, UI_FONT } from '@/theme/tokens';

export { C, FONT, UI_FONT };

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.ivory },
  content: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  eyebrow: {
    color: C.accentText,
    fontFamily: UI_FONT,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.0,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: FONT.extrabold,
    fontSize: 52,
    lineHeight: 58,
    letterSpacing: -1.0,
    color: C.ink,
  },
  heading: {
    fontFamily: FONT.bold,
    fontSize: 32,
    lineHeight: 39,
    letterSpacing: -0.5,
    color: C.ink,
  },
  subtitle: { fontFamily: UI_FONT, fontSize: 15, lineHeight: 22, color: C.muted },
  body: { fontFamily: UI_FONT, fontSize: 15, lineHeight: 22, color: C.ink },
  small: { fontFamily: UI_FONT, fontSize: 13, lineHeight: 19, color: C.muted },
  card: {
    backgroundColor: C.white,
    borderColor: C.line,
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    gap: 10,
  },
  field: {
    minHeight: 46,
    backgroundColor: C.soft,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: C.ink,
    fontFamily: UI_FONT,
    fontSize: 15,
  },
  label: {
    fontFamily: UI_FONT,
    fontSize: 13,
    fontWeight: '700',
    color: C.ink,
    marginBottom: 4,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' },
  divider: { height: 1, backgroundColor: C.line, marginVertical: 8 },
});

export function BrandMark({ size = 26 }: { size?: number }) {
  const unit = size / 28;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 14 * unit,
          height: 6 * unit,
          borderRadius: 999,
          borderWidth: 2 * unit,
          borderColor: C.ink,
          marginBottom: 2 * unit,
        }}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 * unit }}>
        <View
          style={{
            width: 5 * unit,
            height: 11 * unit,
            borderRadius: 999,
            borderWidth: 1.8 * unit,
            borderColor: C.ink,
          }}
        />
        <View
          style={{
            width: 10 * unit,
            height: 13 * unit,
            borderRadius: 999,
            backgroundColor: C.ink,
          }}
        />
        <View
          style={{
            width: 5 * unit,
            height: 11 * unit,
            borderRadius: 999,
            borderWidth: 1.8 * unit,
            borderColor: C.ink,
          }}
        />
      </View>
    </View>
  );
}

export function TagBadge({
  label,
  tone = 'mint',
}: {
  label: string;
  tone?: 'mint' | 'neutral' | 'cream' | 'bad';
}) {
  const bg =
    tone === 'mint'
      ? C.accentPale
      : tone === 'cream'
        ? C.cream
        : tone === 'bad'
          ? C.badBg
          : C.soft;
  const text =
    tone === 'mint' ? C.accentText : tone === 'bad' ? C.badText : C.ink;
  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 6,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: text }}>
        {label}
      </Text>
    </View>
  );
}

export function CircleArrowButton({
  onPress,
  direction = 'ne',
  active = false,
  accessibilityLabel = 'Open',
}: {
  onPress: () => void;
  direction?: 'ne' | 'right' | 'left' | 'down' | 'up';
  active?: boolean;
  accessibilityLabel?: string;
}) {
  const symbol =
    direction === 'ne'
      ? '↗'
      : direction === 'right'
        ? '→'
        : direction === 'left'
          ? '←'
          : direction === 'down'
            ? '↓'
            : '↑';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? C.accentBright : C.white,
        borderWidth: active ? 0 : 1,
        borderColor: C.lineStrong,
        opacity: pressed ? 0.72 : 1,
      })}
    >
      <Text style={{ fontSize: 16, fontWeight: '700', color: active ? C.white : C.ink }}>
        {symbol}
      </Text>
    </Pressable>
  );
}

export function ArrowActionLink({
  label,
  onPress,
  active = false,
}: {
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: 44,
        opacity: pressed ? 0.72 : 1,
      })}
    >
      <Text
        style={{
          fontFamily: UI_FONT,
          fontSize: 12,
          fontWeight: '700',
          letterSpacing: 0.7,
          color: C.ink,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </Text>
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 999,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: active ? C.accentBright : C.white,
          borderWidth: active ? 0 : 1,
          borderColor: C.lineStrong,
        }}
      >
        <Text style={{ fontSize: 15, fontWeight: '700', color: active ? C.white : C.ink }}>↗</Text>
      </View>
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  secondary = false,
  accent = false,
  tint = false,
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  accent?: boolean;
  tint?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const bg = tint ? C.accentPale : secondary ? C.white : accent ? C.accentBright : C.accent;
  const textColor = tint ? C.accentText : secondary ? C.ink : C.white;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 44,
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderRadius: 999,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bg,
          borderWidth: secondary ? 1 : 0,
          borderColor: C.lineStrong,
          opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
        },
        style,
      ]}
    >
      <Text
        style={{
          fontFamily: UI_FONT,
          color: textColor,
          fontWeight: '700',
          fontSize: 12,
          letterSpacing: 0.4,
          textTransform: 'uppercase',
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Input({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType,
  helperText,
}: {
  label: string;
  value: string;
  onChangeText: (x: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad' | 'email-address';
  helperText?: string;
}) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#78787D"
        multiline={multiline}
        keyboardType={keyboardType}
        style={[
          styles.field,
          multiline && {
            minHeight: 102,
            height: 112,
            borderRadius: 16,
            textAlignVertical: 'top',
            paddingTop: 14,
          },
        ]}
      />
      {!!helperText && <Text style={[styles.small, { marginTop: 4 }]}>{helperText}</Text>}
    </View>
  );
}

export function ChipSelect<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.row, { gap: 8 }]}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(opt.value)}
              style={({ pressed }) => ({
                minHeight: 44,
                paddingHorizontal: 16,
                paddingVertical: 9,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: active ? C.ink : C.lineStrong,
                backgroundColor: active ? C.ink : C.white,
                justifyContent: 'center',
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <Text
                style={{
                  fontFamily: UI_FONT,
                  fontSize: 13,
                  fontWeight: '700',
                  color: active ? C.white : C.ink,
                }}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function formatStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    published: 'Live',
    submitted: 'In Review',
    draft: 'Draft',
    reserved: 'Booked',
    needs_changes: 'Needs Changes',
    pending_checks: 'Awaiting Checks',
    ready_for_pickup: 'Ready for Pickup',
    in_transit: 'In Transit',
    delivered: 'Delivered',
    closed: 'Completed',
    disputed: 'Issue Flagged',
    cancelled: 'Cancelled',
    pending: 'Pending',
    accepted: 'Accepted',
    declined: 'Declined',
    verified: 'Verified',
    unverified: 'Unverified',
    suspended: 'Suspended',
    uploaded: 'Uploaded',
    expired: 'Expired',
    rejected: 'Rejected',
    needs_expert_review: 'Needs Review',
    possibly_applicable: 'Possibly Applicable',
    confirmed_applicable: 'Confirmed Applicable',
    not_applicable: 'Not Applicable',
  };
  return labels[status] ?? status.replaceAll('_', ' ');
}

export function Pill({
  label,
  tone,
}: {
  label: string;
  tone?: 'green' | 'orange' | 'neutral' | 'ok' | 'warn' | 'bad';
}) {
  const { translateStatus } = useI18n();
  const resolved =
    tone === 'green' || tone === 'ok'
      ? 'ok'
      : tone === 'orange' || tone === 'bad'
        ? 'bad'
        : tone === 'warn'
          ? 'warn'
          : tone === 'neutral'
            ? 'neutral'
            : statusTone(label);
  const colors = TONE_COLORS[resolved];
  return (
    <View
      style={{
        backgroundColor: colors.bg,
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 4,
        alignSelf: 'flex-start',
      }}
    >
      <Text
        style={{
          fontFamily: UI_FONT,
          color: colors.text,
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.3,
        }}
      >
        {translateStatus(label)}
      </Text>
    </View>
  );
}

export function Notice({
  children,
  error = false,
  tone,
}: {
  children: React.ReactNode;
  error?: boolean;
  tone?: 'info' | 'error' | 'ok' | 'warn';
}) {
  const mode = error ? 'error' : tone ?? 'info';
  const bg =
    mode === 'error'
      ? C.badBg
      : mode === 'ok'
        ? C.okBg
        : mode === 'warn'
          ? C.warnBg
          : C.creamSoft;
  const color =
    mode === 'error'
      ? C.badText
      : mode === 'ok'
        ? C.okText
        : mode === 'warn'
          ? C.warnText
          : C.muted;
  return (
    <View
      accessibilityRole="text"
      style={{
        padding: 15,
        borderRadius: 16,
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: mode === 'error' ? '#F3CFC4' : C.line,
      }}
    >
      <Text style={[styles.small, { color }]}>{children}</Text>
    </View>
  );
}

export function SectionHead({
  eyebrow,
  title,
  description,
  centered = false,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  centered?: boolean;
}) {
  const { width } = useWindowDimensions();
  const isCompact = width < 700;
  return (
    <View style={{ gap: 6, marginBottom: isCompact ? 16 : 22, alignItems: centered ? 'center' : 'flex-start' }}>
      {!!eyebrow && <TagBadge label={eyebrow} tone="mint" />}
      <Text
        style={[
          styles.heading,
          isCompact && { fontSize: 25, lineHeight: 31 },
          centered && { textAlign: 'center' },
        ]}
      >
        {title}
      </Text>
      {!!description && (
        <Text style={[styles.subtitle, centered && { textAlign: 'center', maxWidth: 620 }]}>
          {description}
        </Text>
      )}
    </View>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={[styles.card, { alignItems: 'flex-start', backgroundColor: C.white }]}>
      <Text style={{ fontFamily: FONT.bold, fontSize: 20, color: C.ink }}>{title}</Text>
      <Text style={styles.small}>{description}</Text>
      {!!actionLabel && !!onAction && <Button secondary label={actionLabel} onPress={onAction} />}
    </View>
  );
}

export function Shell({
  children,
  fullBleedHero = false,
}: {
  children: React.ReactNode;
  fullBleedHero?: boolean;
}) {
  const { role, setRole, activeOrganisation, organisations, setOrganisationId, apiOnline } =
    useSession();
  const { lang, toggleLang, t } = useI18n();
  const [roleBarOpen, setRoleBarOpen] = React.useState(false);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const isDesktop = Platform.OS === 'web' && width > 840;
  const isCompact = width < 520;

  const rolesList: { role: Role; short: string; label: string }[] = [
    { role: 'producer', short: t.roleProducerShort, label: t.roleProducer },
    { role: 'operator', short: t.roleOperatorShort, label: t.roleOperator },
    { role: 'buyer', short: t.roleBuyerShort, label: t.roleBuyer },
    { role: 'compliance', short: t.roleComplianceShort, label: t.roleCompliance },
    { role: 'reviewer', short: t.roleReviewerShort, label: t.roleReviewer },
  ];
  const activeRoleMeta = rolesList.find((r) => r.role === role) ?? rolesList[0];

  const desktopLinks = [
    { label: t.navBuy, href: '/market' as const },
    { label: t.navLots, href: '/workspace' as const },
    { label: t.navOrders, href: '/activity' as const },
  ];

  const mobileTabs = [
    { label: t.tabHome, href: '/' as const, icon: 'home-outline' as const, activeIcon: 'home' as const },
    { label: t.tabBuy, href: '/market' as const, icon: 'search-outline' as const, activeIcon: 'search' as const },
    { label: t.tabLots, href: '/workspace' as const, icon: 'layers-outline' as const, activeIcon: 'layers' as const },
    { label: t.tabOrders, href: '/activity' as const, icon: 'swap-horizontal-outline' as const, activeIcon: 'swap-horizontal' as const },
  ];

  return (
    <View style={[styles.page, { paddingTop: Platform.OS === 'web' ? 0 : insets.top }]}>
      {/* Top Navbar */}
      <View style={{ backgroundColor: C.white, borderBottomWidth: 1, borderColor: C.line }}>
        <View
          style={{
            width: '100%',
            maxWidth: 1180,
            alignSelf: 'center',
            paddingHorizontal: isCompact ? 12 : 20,
            paddingVertical: isCompact ? 10 : 12,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Link href="/" asChild>
              <Pressable
                accessibilityRole="link"
                style={{
                  minHeight: 40,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: isCompact ? 7 : 10,
                  flexShrink: 1,
                }}
              >
                <BrandMark size={isCompact ? 22 : 26} />
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: FONT.bold,
                    fontSize: isCompact ? 16 : 18,
                    color: C.ink,
                    letterSpacing: 0.3,
                  }}
                >
                  {t.brand}
                </Text>
              </Pressable>
            </Link>

            {isDesktop && (
              <View style={[styles.row, { gap: 26 }]}>
                {desktopLinks.map((x) => {
                  const active =
                    pathname === x.href ||
                    (x.href === '/market' && pathname === '/lot') ||
                    (x.href === '/workspace' &&
                      (pathname === '/ledger' || pathname === '/epr' || pathname === '/organisation'));
                  return (
                    <Link key={x.href} href={x.href} asChild>
                      <Pressable
                        accessibilityRole="link"
                        style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}
                      >
                        <Text
                          style={{
                            fontFamily: UI_FONT,
                            color: active ? C.accentText : C.ink,
                            fontSize: 13,
                            fontWeight: active ? '800' : '600',
                            letterSpacing: 0.4,
                          }}
                        >
                          {x.label}
                        </Text>
                      </Pressable>
                    </Link>
                  );
                })}
                {role === 'reviewer' && (
                  <Link href="/review" asChild>
                    <Pressable
                      accessibilityRole="link"
                      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}
                    >
                      <Text
                        style={{
                          fontFamily: UI_FONT,
                          color: pathname === '/review' ? C.accentText : C.ink,
                          fontSize: 13,
                          fontWeight: '800',
                          letterSpacing: 0.4,
                        }}
                      >
                        {t.navReview}
                      </Text>
                    </Pressable>
                  </Link>
                )}
              </View>
            )}

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: isCompact ? 6 : 8 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Switch language between English and Hindi"
                onPress={toggleLang}
                style={{
                  minHeight: isCompact ? 36 : 40,
                  paddingHorizontal: isCompact ? 9 : 11,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: C.lineStrong,
                  justifyContent: 'center',
                  backgroundColor: C.white,
                }}
              >
                <Text style={{ fontFamily: UI_FONT, fontSize: 11, fontWeight: '800', color: C.ink }}>
                  {lang === 'en' ? 'हिं' : 'EN'}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Switch demo role or open account"
                onPress={() => setRoleBarOpen((v) => !v)}
                style={{
                  minHeight: isCompact ? 36 : 40,
                  paddingHorizontal: isCompact ? 9 : 12,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: roleBarOpen ? C.accent : C.lineStrong,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: roleBarOpen ? C.accentPale : C.soft,
                }}
              >
                <View
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 99,
                    backgroundColor: apiOnline === false ? C.orange : C.accent,
                  }}
                />
                <Text
                  numberOfLines={1}
                  style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.ink }}
                >
                  {isDesktop ? activeRoleMeta.label : activeRoleMeta.short}
                </Text>
                <Ionicons
                  name={roleBarOpen ? 'chevron-up' : 'chevron-down'}
                  size={13}
                  color={C.muted}
                />
              </Pressable>

              <Pressable
                onPress={() => router.push('/create')}
                accessibilityRole="button"
                accessibilityLabel={t.sellCta}
                style={({ pressed }) => ({
                  borderRadius: 999,
                  paddingHorizontal: isCompact ? 11 : 15,
                  minHeight: isCompact ? 36 : 40,
                  justifyContent: 'center',
                  backgroundColor: C.accent,
                  opacity: pressed ? 0.78 : 1,
                })}
              >
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: UI_FONT,
                    color: C.white,
                    fontWeight: '700',
                    fontSize: 12,
                    letterSpacing: 0.3,
                  }}
                >
                  {t.sellCta}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      {/* Collapsible Demo Role Drawer */}
      {roleBarOpen && (
        <View
          style={{
            backgroundColor: C.creamSoft,
            borderBottomWidth: 1,
            borderColor: C.line,
            paddingHorizontal: isCompact ? 12 : 20,
            paddingVertical: 10,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 1180,
              alignSelf: 'center',
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, alignItems: 'center' }}
            >
              <Text
                style={{
                  fontFamily: UI_FONT,
                  fontSize: 11,
                  fontWeight: '700',
                  color: C.muted,
                  marginRight: 4,
                }}
              >
                {t.actingAs}
              </Text>
              {rolesList.map((item) => {
                const active = role === item.role;
                return (
                  <Pressable
                    key={item.role}
                    onPress={() => {
                      setRole(item.role);
                      setRoleBarOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    accessibilityState={{ selected: active }}
                    style={{
                      minHeight: 34,
                      paddingHorizontal: 12,
                      justifyContent: 'center',
                      borderRadius: 999,
                      backgroundColor: active ? C.ink : C.white,
                      borderWidth: 1,
                      borderColor: active ? C.ink : C.line,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: UI_FONT,
                        fontSize: 12,
                        fontWeight: '700',
                        color: active ? C.white : C.ink,
                      }}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}

              {organisations.length > 1 &&
                organisations.map((org) => {
                  const selected = activeOrganisation?.id === org.id;
                  return (
                    <Pressable
                      key={org.id}
                      onPress={() => setOrganisationId(org.id)}
                      accessibilityRole="button"
                      style={{
                        minHeight: 34,
                        paddingHorizontal: 12,
                        justifyContent: 'center',
                        borderRadius: 999,
                        backgroundColor: selected ? C.accentPale : C.white,
                        borderWidth: 1,
                        borderColor: selected ? C.accent : C.line,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: UI_FONT,
                          fontSize: 12,
                          fontWeight: '700',
                          color: selected ? C.accentText : C.muted,
                        }}
                      >
                        {org.name.replace(' (Demo)', '')}
                      </Text>
                    </Pressable>
                  );
                })}
            </ScrollView>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setRoleBarOpen(false);
                router.push('/profile');
              }}
              style={{
                minHeight: 34,
                paddingHorizontal: 12,
                borderRadius: 999,
                backgroundColor: C.white,
                borderWidth: 1,
                borderColor: C.lineStrong,
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.ink }}>
                {t.accountReset}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        {fullBleedHero ? (
          <View style={{ flex: 1 }}>{children}</View>
        ) : (
          <View
            style={[
              styles.content,
              {
                paddingHorizontal: isCompact ? 14 : 20,
                paddingTop: isCompact ? 18 : 26,
                flex: 1,
              },
            ]}
          >
            {children}
          </View>
        )}

        {/* Minimal Warm Cream Footer */}
        <View
          style={{
            backgroundColor: C.cream,
            borderTopWidth: 1,
            borderColor: C.line,
            paddingVertical: isCompact ? 16 : 22,
            paddingHorizontal: isCompact ? 14 : 20,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 1180,
              alignSelf: 'center',
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <BrandMark size={20} />
              <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.ink }}>
                {t.footerBrand}
              </Text>
            </View>

            <View style={[styles.row, { gap: isCompact ? 12 : 18 }]}>
              {(
                [
                  [t.navBuy, '/market'],
                  [t.navLots, '/workspace'],
                  [t.navOrders, '/activity'],
                  [t.footerStockLog, '/ledger'],
                  [t.footerEpr, '/epr'],
                  [t.footerRules, '/trust'],
                ] as const
              ).map(([label, href]) => (
                <Pressable
                  key={href}
                  accessibilityRole="link"
                  onPress={() => router.push(href)}
                  style={{ minHeight: 30, justifyContent: 'center' }}
                >
                  <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.muted }}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 }}
            >
              <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.ink }}>
                {t.top}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Mobile Bottom Tab Bar (4 clean tabs) */}
      {!isDesktop && (
        <View
          style={{
            backgroundColor: C.white,
            borderTopWidth: 1,
            borderColor: C.line,
            paddingBottom: Math.max(insets.bottom, 6),
            paddingTop: 6,
            paddingHorizontal: 4,
            flexDirection: 'row',
            justifyContent: 'space-around',
            alignItems: 'center',
          }}
        >
          {mobileTabs.map((tab) => {
            const active =
              pathname === tab.href ||
              (tab.href === '/workspace' &&
                (pathname === '/create' || pathname === '/ledger' || pathname === '/epr' || pathname === '/organisation')) ||
              (tab.href === '/market' && pathname === '/lot');
            return (
              <Pressable
                key={tab.href}
                onPress={() => router.push(tab.href)}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: active }}
                style={{
                  minHeight: 46,
                  minWidth: 64,
                  paddingHorizontal: 8,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                }}
              >
                <Ionicons
                  name={active ? tab.activeIcon : tab.icon}
                  size={20}
                  color={active ? C.accent : C.muted}
                />
                <Text
                  style={{
                    fontFamily: UI_FONT,
                    fontSize: 11,
                    fontWeight: active ? '700' : '500',
                    color: active ? C.accentText : C.muted,
                  }}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
