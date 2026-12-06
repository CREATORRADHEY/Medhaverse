import React from 'react';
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
import { C, statusTone, TONE_COLORS } from '@/theme/tokens';

export { C };

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.ivory },
  content: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 72,
  },
  eyebrow: {
    color: C.orange,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: { fontSize: 52, lineHeight: 57, fontWeight: '800', letterSpacing: -2.4, color: C.ink },
  heading: { fontSize: 29, lineHeight: 35, fontWeight: '800', letterSpacing: -1.0, color: C.ink },
  subtitle: { fontSize: 16, lineHeight: 24, color: C.muted },
  body: { fontSize: 15, lineHeight: 22, color: C.ink },
  small: { fontSize: 13, lineHeight: 19, color: C.muted },
  card: {
    backgroundColor: C.white,
    borderColor: C.line,
    borderWidth: 1,
    borderRadius: 18,
    padding: 20,
    gap: 12,
  },
  field: {
    minHeight: 48,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: 11,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: C.ink,
    fontSize: 15,
  },
  label: { fontSize: 14, fontWeight: '700', color: C.ink, marginBottom: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center' },
  divider: { height: 1, backgroundColor: C.line, marginVertical: 10 },
});

export function Button({
  label,
  onPress,
  secondary = false,
  accent = false,
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  accent?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const bg = secondary ? C.white : accent ? C.orange : C.ink;
  const textColor = secondary ? C.ink : C.white;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 46,
          paddingHorizontal: 18,
          paddingVertical: 10,
          borderRadius: 12,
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
      <Text style={{ color: textColor, fontWeight: '700', fontSize: 14 }}>{label}</Text>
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
          multiline && { minHeight: 98, height: 108, textAlignVertical: 'top', paddingTop: 12 },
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
                paddingHorizontal: 14,
                paddingVertical: 9,
                borderRadius: 11,
                borderWidth: 1,
                borderColor: active ? C.ink : C.lineStrong,
                backgroundColor: active ? C.ink : C.white,
                justifyContent: 'center',
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: active ? C.white : C.ink }}>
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
        borderRadius: 100,
        paddingHorizontal: 11,
        paddingVertical: 5,
        alignSelf: 'flex-start',
      }}
    >
      <Text
        style={{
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
  const bg = mode === 'error' ? C.badBg : mode === 'ok' ? C.okBg : mode === 'warn' ? C.warnBg : C.soft;
  const color =
    mode === 'error' ? C.badText : mode === 'ok' ? C.okText : mode === 'warn' ? C.warnText : C.muted;
  return (
    <View
      accessibilityRole="text"
      style={{
        padding: 14,
        borderRadius: 12,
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
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <View style={{ gap: 6, marginBottom: 22 }}>
      {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
      <Text style={styles.heading}>{title}</Text>
      {!!description && <Text style={styles.subtitle}>{description}</Text>}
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
      <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>{title}</Text>
      <Text style={styles.small}>{description}</Text>
      {!!actionLabel && !!onAction && <Button secondary label={actionLabel} onPress={onAction} />}
    </View>
  );
}

const DEMO_ROLES: { role: Role; short: string; label: string }[] = [
  { role: 'producer', short: 'Producer', label: 'Producer Owner' },
  { role: 'operator', short: 'Operator', label: 'Site Operator' },
  { role: 'buyer', short: 'Buyer', label: 'Buyer' },
  { role: 'compliance', short: 'Compliance', label: 'Compliance' },
  { role: 'reviewer', short: 'Reviewer', label: 'Reviewer' },
];

const DESKTOP_LINKS = [
  { label: 'Explore', href: '/market' },
  { label: 'Materials', href: '/workspace' },
  { label: 'Exchanges', href: '/activity' },
  { label: 'Ledger', href: '/ledger' },
  { label: 'EPR', href: '/epr' },
  { label: 'Org', href: '/organisation' },
  { label: 'Trust', href: '/trust' },
] as const;

const MOBILE_TABS = [
  { label: 'Home', href: '/', icon: 'home-outline' as const, activeIcon: 'home' as const },
  { label: 'Materials', href: '/workspace', icon: 'layers-outline' as const, activeIcon: 'layers' as const },
  { label: 'Discover', href: '/market', icon: 'search-outline' as const, activeIcon: 'search' as const },
  { label: 'Exchanges', href: '/activity', icon: 'swap-horizontal-outline' as const, activeIcon: 'swap-horizontal' as const },
  { label: 'Profile', href: '/profile', icon: 'person-outline' as const, activeIcon: 'person' as const },
] as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const { role, setRole, activeOrganisation, organisations, setOrganisationId, apiOnline } = useSession();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const isDesktop = Platform.OS === 'web' && width > 820;

  return (
    <View style={[styles.page, { paddingTop: Platform.OS === 'web' ? 0 : insets.top }]}>
      {/* Top Header */}
      <View style={{ backgroundColor: C.white, borderBottomWidth: 1, borderColor: C.line }}>
        <View
          style={{
            width: '100%',
            maxWidth: 1180,
            alignSelf: 'center',
            paddingHorizontal: 20,
            paddingVertical: 12,
            gap: 10,
          }}
        >
          <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
            <Link href="/" asChild>
              <Pressable accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ fontSize: 21, fontWeight: '800', color: C.ink, letterSpacing: -0.9 }}>
                  MedhaVerse<Text style={{ color: C.orange }}>.</Text>
                </Text>
              </Pressable>
            </Link>

            {isDesktop && (
              <View style={[styles.row, { gap: 18 }]}>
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
                            color: active ? C.orange : C.ink,
                            fontSize: 14,
                            fontWeight: active ? '700' : '600',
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
                          color: pathname === '/review' ? C.orange : C.ink,
                          fontSize: 14,
                          fontWeight: '700',
                        }}
                      >
                        Review queue
                      </Text>
                    </Pressable>
                  </Link>
                )}
              </View>
            )}

            <View style={[styles.row, { gap: 8, flexWrap: 'nowrap' }]}>
              {isDesktop && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/profile')}
                  style={{
                    minHeight: 44,
                    paddingHorizontal: 12,
                    borderRadius: 11,
                    borderWidth: 1,
                    borderColor: C.lineStrong,
                    justifyContent: 'center',
                    backgroundColor: pathname === '/profile' ? C.soft : C.white,
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '600', color: C.ink }}>Pilot & Sign-in</Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => router.push('/create')}
                accessibilityRole="button"
                accessibilityLabel="List material"
                style={({ pressed }) => ({
                  backgroundColor: C.ink,
                  borderRadius: 11,
                  paddingHorizontal: 15,
                  minHeight: 44,
                  justifyContent: 'center',
                  opacity: pressed ? 0.78 : 1,
                })}
              >
                <Text style={{ color: C.white, fontWeight: '700', fontSize: 13 }}>List material</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      {/* Scrollable Body */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: isDesktop ? 40 : 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.content, { paddingTop: 18 }]}>
          {/* Clearly labelled Demo Role Switch Strip */}
          <View
            style={{
              marginBottom: 18,
              padding: 12,
              borderRadius: 14,
              backgroundColor: C.soft,
              borderWidth: 1,
              borderColor: C.line,
              gap: 10,
            }}
          >
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <View style={[styles.row, { gap: 8 }]}>
                <Pill label="Demo Simulation" tone="warn" />
                <Text style={styles.small}>
                  Not production auth ·{' '}
                  {apiOnline === false
                    ? 'API offline'
                    : apiOnline === true
                      ? 'API connected'
                      : 'Checking API'}
                </Text>
              </View>
              {!!activeOrganisation && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/organisation')}
                  style={{ minHeight: 34, justifyContent: 'center' }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: C.ink }}>
                    {activeOrganisation.name} ({activeOrganisation.status})
                  </Text>
                </Pressable>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, alignItems: 'center' }}
            >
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
                      minHeight: 40,
                      paddingHorizontal: 13,
                      justifyContent: 'center',
                      borderRadius: 10,
                      backgroundColor: active ? C.white : 'transparent',
                      borderWidth: 1,
                      borderColor: active ? C.lineStrong : 'transparent',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: active ? '700' : '500',
                        color: active ? C.ink : C.muted,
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
                        minHeight: 40,
                        paddingHorizontal: 12,
                        justifyContent: 'center',
                        borderRadius: 10,
                        backgroundColor: selected ? C.pale : C.white,
                        borderWidth: 1,
                        borderColor: selected ? C.orange : C.line,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: selected ? C.orange : C.muted,
                        }}
                      >
                        Org: {org.name.replace(' (Demo)', '')}
                      </Text>
                    </Pressable>
                  );
                })}
            </ScrollView>
          </View>

          {children}
        </View>
      </ScrollView>

      {/* Mobile / Narrow Bottom Tab Navigation */}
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
                (pathname === '/review' || pathname === '/epr' || pathname === '/organisation' || pathname === '/trust'));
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
                  color={active ? C.orange : C.muted}
                />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: active ? '700' : '500',
                    color: active ? C.orange : C.muted,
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
