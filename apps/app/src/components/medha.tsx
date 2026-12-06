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
import { useSession, type Role } from '@/lib/session';
import { C, FONT, statusTone, TONE_COLORS, UI_FONT } from '@/theme/tokens';

export { C, FONT, UI_FONT };

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.ivory },
  content: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 48,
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
    fontSize: 56,
    lineHeight: 62,
    letterSpacing: -1.1,
    color: C.ink,
  },
  heading: {
    fontFamily: FONT.bold,
    fontSize: 34,
    lineHeight: 41,
    letterSpacing: -0.6,
    color: C.ink,
  },
  subtitle: { fontFamily: UI_FONT, fontSize: 15, lineHeight: 23, color: C.muted },
  body: { fontFamily: UI_FONT, fontSize: 15, lineHeight: 23, color: C.ink },
  small: { fontFamily: UI_FONT, fontSize: 13, lineHeight: 19, color: C.muted },
  card: {
    backgroundColor: C.white,
    borderColor: C.line,
    borderWidth: 1,
    borderRadius: 24,
    padding: 24,
    gap: 12,
  },
  field: {
    minHeight: 48,
    backgroundColor: C.soft,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 11,
    color: C.ink,
    fontFamily: UI_FONT,
    fontSize: 15,
  },
  label: {
    fontFamily: UI_FONT,
    fontSize: 13,
    fontWeight: '700',
    color: C.ink,
    marginBottom: 6,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center' },
  divider: { height: 1, backgroundColor: C.line, marginVertical: 10 },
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
          minHeight: 46,
          paddingHorizontal: 22,
          paddingVertical: 11,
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
          letterSpacing: 0.7,
          textTransform: 'uppercase',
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

export function Pill({
  label,
  tone,
}: {
  label: string;
  tone?: 'green' | 'orange' | 'neutral' | 'ok' | 'warn' | 'bad';
}) {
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
        paddingHorizontal: 11,
        paddingVertical: 5,
        alignSelf: 'flex-start',
      }}
    >
      <Text
        style={{
          fontFamily: UI_FONT,
          color: colors.text,
          fontSize: 11,
          fontWeight: '700',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        }}
      >
        {label.replaceAll('_', ' ')}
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
  return (
    <View style={{ gap: 8, marginBottom: 24, alignItems: centered ? 'center' : 'flex-start' }}>
      {!!eyebrow && <TagBadge label={eyebrow} tone="mint" />}
      <Text style={[styles.heading, centered && { textAlign: 'center' }]}>{title}</Text>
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

const DEMO_ROLES: { role: Role; short: string; label: string }[] = [
  { role: 'producer', short: 'Factory Owner', label: 'Factory Owner' },
  { role: 'operator', short: 'Operator', label: 'Site Operator' },
  { role: 'buyer', short: 'Scrap Buyer', label: 'Scrap Buyer' },
  { role: 'compliance', short: 'EPR / Compliance', label: 'EPR / Compliance' },
  { role: 'reviewer', short: 'Reviewer', label: 'Reviewer' },
];

const DESKTOP_LINKS = [
  { label: 'BUY SCRAP', href: '/market' },
  { label: 'MY LOTS', href: '/workspace' },
  { label: 'ORDERS', href: '/activity' },
  { label: 'STOCK LOG', href: '/ledger' },
  { label: 'EPR', href: '/epr' },
] as const;

const MOBILE_TABS = [
  { label: 'Home', href: '/', icon: 'home-outline' as const, activeIcon: 'home' as const },
  { label: 'My Lots', href: '/workspace', icon: 'layers-outline' as const, activeIcon: 'layers' as const },
  { label: 'Buy Scrap', href: '/market', icon: 'search-outline' as const, activeIcon: 'search' as const },
  { label: 'Orders', href: '/activity', icon: 'swap-horizontal-outline' as const, activeIcon: 'swap-horizontal' as const },
  { label: 'Profile', href: '/profile', icon: 'person-outline' as const, activeIcon: 'person' as const },
] as const;

export function Shell({
  children,
  fullBleedHero = false,
}: {
  children: React.ReactNode;
  fullBleedHero?: boolean;
}) {
  const { role, setRole, activeOrganisation, organisations, setOrganisationId, apiOnline } =
    useSession();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const isDesktop = Platform.OS === 'web' && width > 840;

  return (
    <View style={[styles.page, { paddingTop: Platform.OS === 'web' ? 0 : insets.top }]}>
      {/* Top Navbar */}
      <View style={{ backgroundColor: C.white, borderBottomWidth: 1, borderColor: C.line }}>
        <View
          style={{
            width: '100%',
            maxWidth: 1180,
            alignSelf: 'center',
            paddingHorizontal: 20,
            paddingVertical: 12,
          }}
        >
          <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
            <Link href="/" asChild>
              <Pressable
                accessibilityRole="link"
                style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 }}
              >
                <BrandMark size={26} />
                <Text
                  style={{
                    fontFamily: FONT.bold,
                    fontSize: 17,
                    color: C.ink,
                    letterSpacing: 0.6,
                  }}
                >
                  MedhaVerse
                </Text>
              </Pressable>
            </Link>

            {isDesktop && (
              <View style={[styles.row, { gap: 24 }]}>
                {DESKTOP_LINKS.map((x) => {
                  const active = pathname === x.href;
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
                            fontSize: 12,
                            fontWeight: active ? '800' : '600',
                            letterSpacing: 0.7,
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
                          fontSize: 12,
                          fontWeight: '800',
                          letterSpacing: 0.7,
                        }}
                      >
                        REVIEW QUEUE
                      </Text>
                    </Pressable>
                  </Link>
                )}
              </View>
            )}

            <View style={[styles.row, { gap: 10, flexWrap: 'nowrap' }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Pilot role and company settings"
                onPress={() => router.push('/profile')}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: pathname === '/profile' ? C.accent : C.lineStrong,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: pathname === '/profile' ? C.accentPale : C.white,
                }}
              >
                <Ionicons name="person-outline" size={18} color={C.ink} />
              </Pressable>
              <Pressable
                onPress={() => router.push('/create')}
                accessibilityRole="button"
                accessibilityLabel="Sell factory scrap"
                style={({ pressed }) => ({
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: C.lineStrong,
                  paddingHorizontal: 18,
                  minHeight: 44,
                  justifyContent: 'center',
                  backgroundColor: C.white,
                  opacity: pressed ? 0.72 : 1,
                })}
              >
                <Text
                  style={{
                    fontFamily: UI_FONT,
                    color: C.ink,
                    fontWeight: '700',
                    fontSize: 12,
                    letterSpacing: 0.7,
                  }}
                >
                  SELL SCRAP
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Slim, single-bar Pilot Role Switcher */}
        <View
          style={{
            backgroundColor: C.soft,
            borderBottomWidth: 1,
            borderColor: C.line,
            paddingHorizontal: 20,
            paddingVertical: 8,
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
                PILOT ROLE:
              </Text>
              {DEMO_ROLES.map((item) => {
                const active = role === item.role;
                return (
                  <Pressable
                    key={item.role}
                    onPress={() => setRole(item.role)}
                    accessibilityRole="button"
                    accessibilityLabel={`Switch demo role to ${item.label}`}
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
                      {isDesktop ? item.label : item.short}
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

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 99,
                  backgroundColor: apiOnline ? C.accent : C.orange,
                }}
              />
              <Text style={{ fontFamily: UI_FONT, fontSize: 12, color: C.muted }}>
                {apiOnline === false ? 'API offline' : 'Demo mode'}
              </Text>
            </View>
          </View>
        </View>

        {fullBleedHero ? (
          <View style={{ flex: 1 }}>{children}</View>
        ) : (
          <View style={[styles.content, { paddingTop: 28, flex: 1 }]}>{children}</View>
        )}

        {/* Warm Cream Editorial Footer */}
        <View
          style={{
            backgroundColor: C.cream,
            borderTopWidth: 1,
            borderColor: C.line,
            paddingTop: 40,
            paddingBottom: 32,
            paddingHorizontal: 20,
          }}
        >
          <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', gap: 30 }}>
            <View style={{ alignItems: 'center' }}>
              <Button label="List factory scrap" onPress={() => router.push('/create')} />
            </View>

            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 28,
              }}
            >
              <View style={{ flexBasis: 280, flexGrow: 1, gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <BrandMark size={28} />
                  <Text style={{ fontFamily: FONT.bold, fontSize: 18, color: C.ink }}>
                    MedhaVerse
                  </Text>
                </View>
                <Text style={styles.small}>
                  Rajasthan B2B industrial scrap & surplus exchange pilot. Sample listings and demo
                  checks are illustrative only.
                </Text>
              </View>

              <View style={{ minWidth: 160, gap: 8 }}>
                <Text style={styles.small}>Quick Links</Text>
                {(
                  [
                    ['HOME', '/'],
                    ['BUY SCRAP', '/market'],
                    ['MY LOTS', '/workspace'],
                    ['ORDERS', '/activity'],
                    ['STOCK LOG', '/ledger'],
                    ['EPR INTAKE', '/epr'],
                  ] as const
                ).map(([label, href]) => (
                  <Pressable
                    key={href}
                    accessibilityRole="link"
                    onPress={() => router.push(href)}
                    style={{ minHeight: 28, justifyContent: 'center' }}
                  >
                    <Text
                      style={{
                        fontFamily: UI_FONT,
                        fontSize: 12,
                        fontWeight: '700',
                        letterSpacing: 0.6,
                        color: C.ink,
                      }}
                    >
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={{ minWidth: 200, gap: 10 }}>
                <Text style={styles.small}>Company & Rules</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/trust')}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}
                >
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: C.lineStrong,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="shield-checkmark-outline" size={16} color={C.ink} />
                  </View>
                  <Text
                    style={{
                      fontFamily: UI_FONT,
                      fontSize: 12,
                      fontWeight: '700',
                      color: C.ink,
                    }}
                  >
                    TRUST & BOUNDARIES
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/organisation')}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}
                >
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: C.lineStrong,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="business-outline" size={16} color={C.ink} />
                  </View>
                  <Text
                    style={{
                      fontFamily: UI_FONT,
                      fontSize: 12,
                      fontWeight: '700',
                      color: C.ink,
                    }}
                  >
                    COMPANY & SITES
                  </Text>
                </Pressable>
              </View>
            </View>

            <View
              style={[
                styles.row,
                {
                  justifyContent: 'space-between',
                  borderTopWidth: 1,
                  borderColor: C.line,
                  paddingTop: 18,
                },
              ]}
            >
              <Text style={styles.small}>MedhaVerse Rajasthan Pilot · Illustrative Demo</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}
              >
                <Text
                  style={{
                    fontFamily: UI_FONT,
                    fontSize: 12,
                    fontWeight: '700',
                    letterSpacing: 0.6,
                    color: C.ink,
                  }}
                >
                  BACK TO TOP
                </Text>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: C.lineStrong,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>↑</Text>
                </View>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Mobile Bottom Tab Bar */}
      {!isDesktop && (
        <View
          style={{
            backgroundColor: C.white,
            borderTopWidth: 1,
            borderColor: C.line,
            paddingBottom: Math.max(insets.bottom, 6),
            paddingTop: 6,
            paddingHorizontal: 6,
            flexDirection: 'row',
            justifyContent: 'space-around',
            alignItems: 'center',
          }}
        >
          {MOBILE_TABS.map((tab) => {
            const active =
              pathname === tab.href ||
              (tab.href === '/workspace' && (pathname === '/create' || pathname === '/ledger')) ||
              (tab.href === '/market' && pathname === '/lot') ||
              (tab.href === '/profile' &&
                (pathname === '/review' ||
                  pathname === '/epr' ||
                  pathname === '/organisation' ||
                  pathname === '/trust'));
            return (
              <Pressable
                key={tab.href}
                onPress={() => router.push(tab.href)}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: active }}
                style={{
                  minHeight: 48,
                  minWidth: 56,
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
