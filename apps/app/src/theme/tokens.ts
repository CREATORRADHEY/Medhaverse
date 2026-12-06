import { Platform } from 'react-native';

export const C = {
  ink: '#1E1F21',
  muted: '#5E6064',
  subtle: '#8E8E93',
  ivory: '#FFFFFF',
  cream: '#F6EDE0',
  creamSoft: '#FAF5EC',
  creamWarm: '#EFE3D0',
  white: '#FFFFFF',
  soft: '#F5F4F1',
  stone: '#EFE8DC',
  accent: '#18A84B',
  accentBright: '#24C75C',
  accentPale: '#E5F8EC',
  accentText: '#117434',
  orange: '#C12600',
  pale: '#FBEDE8',
  line: 'rgba(30, 31, 33, 0.10)',
  lineStrong: 'rgba(30, 31, 33, 0.18)',
  darkPanel: '#1B221D',
  darkPanelSoft: 'rgba(255, 255, 255, 0.12)',
  darkPanelLine: 'rgba(255, 255, 255, 0.22)',
  okText: '#117434',
  okBg: '#E5F8EC',
  warnText: '#8A530B',
  warnBg: '#FDF3E3',
  badText: '#C12600',
  badBg: '#FBEDE8',
  neutralText: '#48484A',
  neutralBg: '#F2F2F7',
} as const;

export const FONT = {
  regular: Platform.select({
    web: 'BodoniModa_400Regular, "Bodoni Moda", Georgia, serif',
    default: 'BodoniModa_400Regular',
  }),
  medium: Platform.select({
    web: 'BodoniModa_500Medium, "Bodoni Moda", Georgia, serif',
    default: 'BodoniModa_500Medium',
  }),
  semibold: Platform.select({
    web: 'BodoniModa_600SemiBold, "Bodoni Moda", Georgia, serif',
    default: 'BodoniModa_600SemiBold',
  }),
  bold: Platform.select({
    web: 'BodoniModa_700Bold, "Bodoni Moda", Georgia, serif',
    default: 'BodoniModa_700Bold',
  }),
  extrabold: Platform.select({
    web: 'BodoniModa_800ExtraBold, "Bodoni Moda", Georgia, serif',
    default: 'BodoniModa_800ExtraBold',
  }),
  italic: Platform.select({
    web: 'BodoniModa_600SemiBold_Italic, "Bodoni Moda", Georgia, serif',
    default: 'BodoniModa_600SemiBold_Italic',
  }),
} as const;

export const UI_FONT = Platform.select({
  web: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif',
  default: undefined,
});

export type SemanticTone = 'ok' | 'warn' | 'bad' | 'neutral';

export function statusTone(status: string): SemanticTone {
  switch (status) {
    case 'verified':
    case 'published':
    case 'closed':
    case 'accepted':
    case 'resolved_accepted':
    case 'confirmed_applicable':
    case 'approved_demo':
    case 'approved_verified':
      return 'ok';
    case 'needs_changes':
    case 'disputed':
    case 'suspended':
    case 'expired':
    case 'rejected':
    case 'resolved_cancelled':
      return 'bad';
    case 'pending':
    case 'submitted':
    case 'pending_checks':
    case 'ready_for_pickup':
    case 'in_transit':
    case 'delivered':
    case 'needs_expert_review':
    case 'possibly_applicable':
    case 'uploaded':
      return 'warn';
    default:
      return 'neutral';
  }
}

export const TONE_COLORS: Record<SemanticTone, { text: string; bg: string }> = {
  ok: { text: C.okText, bg: C.okBg },
  warn: { text: C.warnText, bg: C.warnBg },
  bad: { text: C.badText, bg: C.badBg },
  neutral: { text: C.neutralText, bg: C.neutralBg },
};
