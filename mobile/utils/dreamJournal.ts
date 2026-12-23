import AsyncStorage from '@react-native-async-storage/async-storage';

export type DreamMood = 'huzurlu' | 'gizemli' | 'mutlu' | 'endise' | 'uyarici';

export interface DreamMoodMeta {
  id: DreamMood;
  label: string;
  icon: string;
  color: string;
  bg: string;
}

export const MOOD_META: Record<DreamMood, DreamMoodMeta> = {
  huzurlu: {
    id: 'huzurlu',
    label: 'Huzurlu',
    icon: 'spa',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.16)',
  },
  gizemli: {
    id: 'gizemli',
    label: 'Gizemli',
    icon: 'moon',
    color: '#a78bfa',
    bg: 'rgba(167, 139, 250, 0.16)',
  },
  mutlu: {
    id: 'mutlu',
    label: 'Mutlu',
    icon: 'sun',
    color: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.16)',
  },
  endise: {
    id: 'endise',
    label: 'Endişeli',
    icon: 'cloud-rain',
    color: '#60a5fa',
    bg: 'rgba(96, 165, 250, 0.16)',
  },
  uyarici: {
    id: 'uyarici',
    label: 'Uyarıcı',
    icon: 'exclamation-circle',
    color: '#f87171',
    bg: 'rgba(248, 113, 113, 0.16)',
  },
};

export interface DreamJournalEntry {
  id: string;
  title: string;
  content: string;
  mood: DreamMood;
  symbols: string[];
  createdAt: string;
}

const JOURNAL_KEY = '@sirdas_dream_journal_v1';
const FAVORITES_KEY = '@sirdas_favorite_dreams_v1';

export async function getJournalEntries(): Promise<DreamJournalEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export async function addJournalEntry(
  input: Omit<DreamJournalEntry, 'id' | 'createdAt'>
): Promise<DreamJournalEntry[]> {
  const current = await getJournalEntries();
  const nextEntry: DreamJournalEntry = {
    ...input,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  const updated = [nextEntry, ...current];
  await AsyncStorage.setItem(JOURNAL_KEY, JSON.stringify(updated));
  return updated;
}

export async function deleteJournalEntry(id: string): Promise<DreamJournalEntry[]> {
  const current = await getJournalEntries();
  const updated = current.filter((item) => item.id !== id);
  await AsyncStorage.setItem(JOURNAL_KEY, JSON.stringify(updated));
  return updated;
}

export async function getFavoriteDreamSlugs(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function toggleFavoriteDreamSlug(slug: string): Promise<string[]> {
  const current = await getFavoriteDreamSlugs();
  const exists = current.includes(slug);
  const updated = exists ? current.filter((s) => s !== slug) : [slug, ...current];
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
  return updated;
}
