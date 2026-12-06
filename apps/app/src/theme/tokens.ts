import { Platform } from 'react-native';

export const C = {
  ink: '#1D1D1F',
  muted: '#6E6E73',
  subtle: '#8E8E93',
  ivory: '#FBFBFD',
  white: '#FFFFFF',
  soft: '#F5F5F7',
  stone: '#F1EEE9',
  orange: '#C12600',
  pale: '#FBEDE8',
  line: '#E5E5EA',
  lineStrong: '#D2D2D7',
  okText: '#1B5E3F',
  okBg: '#E8F3ED',
  warnText: '#8A4B08',
  warnBg: '#FDF3E3',
  badText: '#C12600',
  badBg: '#FBEDE8',
  neutralText: '#48484A',
  neutralBg: '#F2F2F7',
} as const;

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

export const focusOutline = Platform.select({
  web: { outlineStyle: 'solid' as const, outlineWidth: 0 },
  default: {},
});
