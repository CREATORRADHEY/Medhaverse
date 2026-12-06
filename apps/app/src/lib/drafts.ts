import AsyncStorage from '@react-native-async-storage/async-storage';

export type LocalLotDraft = {
  localId: string;
  organisationId: string;
  siteId: string;
  categorySlug: string;
  material: string;
  origin: string;
  description: string;
  measurementBasis: 'measured' | 'estimated';
  quantity: string;
  unit: 'kg' | 'tonnes';
  minQuantityKg: string;
  pricePerKg: string;
  condition: string;
  availabilityWindow: string;
  evidenceTitle: string;
  evidenceDocType: string;
  evidenceFileName: string;
  evidenceMimeType: string;
  evidenceExpiresAt: string;
  updatedAt: string;
};

const STORAGE_KEY = 'medhaverse-local-lot-drafts-v1';

export async function loadLocalDrafts(): Promise<LocalLotDraft[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalLotDraft[]) : [];
  } catch {
    return [];
  }
}

export async function saveLocalDraft(draft: LocalLotDraft): Promise<LocalLotDraft[]> {
  const existing = await loadLocalDrafts();
  const next = [draft, ...existing.filter((d) => d.localId !== draft.localId)].slice(0, 15);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues; caller retains in-memory state.
  }
  return next;
}

export async function removeLocalDraft(localId: string): Promise<LocalLotDraft[]> {
  const existing = await loadLocalDrafts();
  const next = existing.filter((d) => d.localId !== localId);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues.
  }
  return next;
}
