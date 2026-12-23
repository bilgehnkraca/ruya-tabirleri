import dreamsRaw from '../assets/data/dreams.json';

export interface MobileDreamVariation {
  t: string;
  c: string;
}

export interface MobileDreamSymbol {
  slug: string;
  name: string;
  category: string;
  shortDescription: string;
  general: string;
  religious: string;
  psychological: string;
  variations: MobileDreamVariation[];
  related: string[];
}

export interface DreamCategoryMeta {
  id: string;
  label: string;
  icon: string;
}

export const DREAM_CATEGORIES: DreamCategoryMeta[] = [
  { id: 'tumu', label: 'Tümü', icon: 'th-large' },
  { id: 'hayvanlar', label: 'Hayvanlar', icon: 'paw' },
  { id: 'doga', label: 'Doğa', icon: 'leaf' },
  { id: 'nesneler', label: 'Nesneler', icon: 'gem' },
  { id: 'insanlar', label: 'İnsanlar', icon: 'users' },
  { id: 'ailem', label: 'Aile', icon: 'home' },
  { id: 'mekanlar', label: 'Mekanlar', icon: 'map-marker-alt' },
  { id: 'yiyecek', label: 'Yiyecek', icon: 'utensils' },
  { id: 'eylemler', label: 'Eylemler', icon: 'running' },
  { id: 'yolculuk', label: 'Yolculuk', icon: 'route' },
  { id: 'soyut-kavramlar', label: 'Manevi & Duygu', icon: 'moon' },
  { id: 'beden', label: 'Beden', icon: 'heartbeat' },
  { id: 'genel', label: 'Genel', icon: 'star' },
];

export const POPULAR_DREAM_SLUGS = [
  'yilan',
  'su',
  'altin',
  'bebek',
  'dis-dusmesi',
  'ucmak',
  'ev',
  'para',
];

const CATEGORY_MAP = new Map<string, DreamCategoryMeta>(
  DREAM_CATEGORIES.map((c) => [c.id, c])
);

const ALL_DREAMS: MobileDreamSymbol[] = dreamsRaw as MobileDreamSymbol[];
const DREAMS_BY_SLUG = new Map<string, MobileDreamSymbol>(
  ALL_DREAMS.map((d) => [d.slug, d])
);

export function normalizeTr(input: string): string {
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const INDEXED_DREAMS = ALL_DREAMS.map((dream) => ({
  dream,
  normName: normalizeTr(dream.name),
  normSlug: normalizeTr(dream.slug.replace(/-/g, ' ')),
  normDesc: normalizeTr(dream.shortDescription),
}));

export function getAllMobileDreams(): MobileDreamSymbol[] {
  return ALL_DREAMS;
}

export function getDreamBySlug(slug: string): MobileDreamSymbol | undefined {
  return DREAMS_BY_SLUG.get(slug);
}

export function getCategoryMeta(categoryId: string): DreamCategoryMeta {
  return CATEGORY_MAP.get(categoryId) ?? { id: categoryId, label: categoryId, icon: 'star' };
}

export function getPopularDreams(): MobileDreamSymbol[] {
  return POPULAR_DREAM_SLUGS.map((slug) => DREAMS_BY_SLUG.get(slug)).filter(
    (item): item is MobileDreamSymbol => Boolean(item)
  );
}

export function searchMobileDreams(
  query: string,
  category: string,
  favoriteSlugs?: Set<string>
): MobileDreamSymbol[] {
  const normQuery = normalizeTr(query);
  const tokens = normQuery ? normQuery.split(' ').filter(Boolean) : [];

  const matches: { dream: MobileDreamSymbol; score: number }[] = [];

  for (const entry of INDEXED_DREAMS) {
    const { dream, normName, normSlug, normDesc } = entry;

    if (favoriteSlugs && !favoriteSlugs.has(dream.slug)) {
      continue;
    }

    if (category && category !== 'tumu' && dream.category !== category) {
      continue;
    }

    if (tokens.length === 0) {
      matches.push({ dream, score: 0 });
      continue;
    }

    let score = 0;
    if (normName === normQuery || normSlug === normQuery) {
      score += 100;
    } else if (normName.startsWith(normQuery)) {
      score += 60;
    } else if (normName.includes(normQuery)) {
      score += 40;
    }

    let matchedAll = true;
    for (const token of tokens) {
      if (normName.includes(token)) {
        score += 20;
      } else if (normSlug.includes(token)) {
        score += 15;
      } else if (normDesc.includes(token)) {
        score += 5;
      } else {
        matchedAll = false;
        break;
      }
    }

    if (matchedAll) {
      matches.push({ dream, score });
    }
  }

  if (tokens.length > 0) {
    matches.sort((a, b) => b.score - a.score || a.dream.name.length - b.dream.name.length);
  }

  return matches.map((m) => m.dream);
}
