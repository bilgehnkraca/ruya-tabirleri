import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { cache } from 'react';
import { DreamSymbol } from './types';

const symbolsGzDir = path.join(process.cwd(), 'content', 'symbols-gz');
const lightGzPath = path.join(symbolsGzDir, 'symbols-light.json.gz');
const searchableGzPath = path.join(symbolsGzDir, 'searchable-symbols.json.gz');

const BUCKET_COUNT = 64;
const MAX_CACHED_BUCKETS = 12;

const bucketCache = new Map<number, Record<string, DreamSymbol>>();
let cachedLightSymbols: { title: string; slug: string }[] | null = null;
let cachedSearchableSymbols: DreamSymbol[] | null = null;
let cachedKeywordMap: Map<string, { title: string; slug: string }> | null = null;
let cachedKeywordRegex: RegExp | null = null;

function getBucketIndex(slug: string): number {
  let hash = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash % BUCKET_COUNT;
}

function loadBucket(bucketIdx: number): Record<string, DreamSymbol> | null {
  const existing = bucketCache.get(bucketIdx);
  if (existing) {
    // Refresh insertion order for lightweight LRU eviction
    bucketCache.delete(bucketIdx);
    bucketCache.set(bucketIdx, existing);
    return existing;
  }

  const filePath = path.join(symbolsGzDir, `b-${String(bucketIdx).padStart(2, '0')}.json.gz`);
  if (!fs.existsSync(filePath)) return null;

  try {
    const compressed = fs.readFileSync(filePath);
    const parsed = JSON.parse(zlib.gunzipSync(compressed).toString('utf-8')) as Record<
      string,
      DreamSymbol
    >;
    if (bucketCache.size >= MAX_CACHED_BUCKETS) {
      const oldestKey = bucketCache.keys().next().value;
      if (oldestKey !== undefined) bucketCache.delete(oldestKey);
    }
    bucketCache.set(bucketIdx, parsed);
    return parsed;
  } catch (e) {
    console.error(`Error reading gzipped bucket ${bucketIdx}:`, e);
    return null;
  }
}

export const getSymbolBySlug = cache((slug: string): DreamSymbol | undefined => {
  if (!slug) return undefined;
  const bucket = loadBucket(getBucketIndex(slug));
  return bucket?.[slug];
});

export function getAllSymbols(): DreamSymbol[] {
  return getSearchableSymbols();
}

export function getSymbolsByCategory(category: string): DreamSymbol[] {
  return getSearchableSymbols().filter((s) => s.category === category);
}

export function getAllCategories(): string[] {
  const categories = new Set(getSearchableSymbols().map((s) => s.category));
  return Array.from(categories);
}

export function getCachedSymbolsLight(): { title: string; slug: string }[] {
  if (!cachedLightSymbols) {
    if (!fs.existsSync(lightGzPath)) return [];
    try {
      const rawLight = JSON.parse(
        zlib.gunzipSync(fs.readFileSync(lightGzPath)).toString('utf-8')
      );
      cachedLightSymbols = rawLight
        .filter((s: any) => s.title && s.title.length >= 3)
        .map((s: any) => ({ title: s.title, slug: s.slug }))
        .sort((a: any, b: any) => b.title.length - a.title.length);
    } catch (e) {
      console.error('Error reading symbols-light.json.gz:', e);
      return [];
    }
  }
  return cachedLightSymbols!;
}

function buildLinkKeywords(s: { title: string; slug: string }): string[] {
  const keywords: string[] = [];

  const slugWord = s.slug
    .replace(/-/g, ' ')
    .replace(/\byi\b/g, 'yı')
    .trim();
  if (slugWord.length >= 3 && slugWord.length <= 40) {
    keywords.push(slugWord.toLowerCase());
  }

  const coreMatch = s.title.match(/^R\u00fcyada\s+(.+?)\s+G\u00f6rmek/i);
  if (coreMatch) {
    const core = coreMatch[1].trim().toLowerCase();
    if (core.length >= 3 && core.length <= 40 && !keywords.includes(core)) {
      keywords.push(core);
    }
  }

  return Array.from(new Set(keywords.filter((k) => k.length >= 3)));
}

/**
 * Matches only the symbols whose keywords actually appear in the provided texts.
 * Prevents embedding all 15,000+ symbols (~2 MB) into every client RSC payload.
 */
export function getMatchingSymbolsForTexts(
  texts: (string | undefined | null)[],
  currentSlug: string,
  maxCount = 80
): { title: string; slug: string }[] {
  const combined = texts.filter(Boolean).join('\n');
  if (!combined) return [];

  if (!cachedKeywordMap || !cachedKeywordRegex) {
    const symbols = getCachedSymbolsLight();
    const map = new Map<string, { title: string; slug: string }>();

    for (const s of symbols) {
      const kws = buildLinkKeywords(s);
      for (const kw of kws) {
        if (!map.has(kw)) {
          map.set(kw, s);
        }
      }
    }

    const escapeRegExp = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = Array.from(map.keys())
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join('|');

    cachedKeywordMap = map;
    cachedKeywordRegex = pattern
      ? new RegExp(`(?<![\\w\\u00C0-\\u024F])(${pattern})(?![\\w\\u00C0-\\u024F])`, 'gi')
      : null;
  }

  if (!cachedKeywordRegex || !cachedKeywordMap) return [];

  const matched = new Map<string, { title: string; slug: string }>();
  const regex = new RegExp(cachedKeywordRegex.source, 'gi');
  let match: RegExpExecArray | null;

  while ((match = regex.exec(combined)) !== null) {
    const key = match[0].toLowerCase();
    const symbol = cachedKeywordMap.get(key);
    if (!symbol || symbol.slug === currentSlug || matched.has(symbol.slug)) {
      continue;
    }
    matched.set(symbol.slug, symbol);
    if (matched.size >= maxCount) break;
  }

  return Array.from(matched.values()).sort((a, b) => b.title.length - a.title.length);
}

export function getSearchableSymbols(): DreamSymbol[] {
  if (!cachedSearchableSymbols) {
    if (!fs.existsSync(searchableGzPath)) return [];
    try {
      cachedSearchableSymbols = JSON.parse(
        zlib.gunzipSync(fs.readFileSync(searchableGzPath)).toString('utf-8')
      );
    } catch (e) {
      console.error('Error reading searchable-symbols.json.gz:', e);
      return [];
    }
  }
  return cachedSearchableSymbols!;
}
