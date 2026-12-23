import fs from 'fs';
import path from 'path';
import { cache } from 'react';
import { DreamSymbol } from './types';

const symbolsBaseDir = path.join(process.cwd(), 'content', 'symbols');
const indexFilePath = path.join(symbolsBaseDir, 'slug-index.json');
const lightFilePath = path.join(symbolsBaseDir, 'symbols-light.json');
const searchableFilePath = path.join(symbolsBaseDir, 'searchable-symbols.json');

let cachedSlugMap: Record<string, string> | null = null;
let cachedLightSymbols: { title: string; slug: string }[] | null = null;
let cachedSearchableSymbols: DreamSymbol[] | null = null;
let cachedKeywordMap: Map<string, { title: string; slug: string }> | null = null;
let cachedKeywordRegex: RegExp | null = null;

export const getSymbolBySlug = cache((slug: string): DreamSymbol | undefined => {
  if (!cachedSlugMap) {
    if (fs.existsSync(indexFilePath)) {
      cachedSlugMap = JSON.parse(fs.readFileSync(indexFilePath, 'utf-8'));
    } else {
      return undefined;
    }
  }

  const relativePath = cachedSlugMap?.[slug];
  if (!relativePath) return undefined;

  const fullPath = path.join(symbolsBaseDir, relativePath);
  try {
    const fileContent = fs.readFileSync(fullPath, 'utf-8');
    const parsed = JSON.parse(fileContent);
    if (Array.isArray(parsed)) {
      return parsed.find((s: DreamSymbol) => s.slug === slug);
    }
    if (parsed.slug === slug) return parsed;
  } catch (e) {
    console.error(`Error reading symbol ${slug} from ${fullPath}:`, e);
  }
  return undefined;
});

export function getAllSymbols(): DreamSymbol[] {
  // Returns searchable symbols which contain title, slug, category, shortDescription, 
  // and truncated content (generalMeaning, religiousMeaning, psychologicalMeaning).
  // This is safe to use for listings, sitemaps, and search, but NOT for full page renders.
  return getSearchableSymbols();
}

export function getSymbolsByCategory(category: string): DreamSymbol[] {
  const allSearchable = getSearchableSymbols();
  return allSearchable.filter((s) => s.category === category);
}

export function getAllCategories(): string[] {
  const allSearchable = getSearchableSymbols();
  const categories = new Set(allSearchable.map(s => s.category));
  return Array.from(categories);
}

export function getCachedSymbolsLight(): { title: string; slug: string }[] {
  if (!cachedLightSymbols) {
    if (fs.existsSync(lightFilePath)) {
      const rawLight = JSON.parse(fs.readFileSync(lightFilePath, 'utf-8'));
      // Link to all symbols. Title length doesn't matter since RichTextWithLinks extracts the core keyword.
      cachedLightSymbols = rawLight
        .filter((s: any) => s.title && s.title.length >= 3)
        .map((s: any) => ({ title: s.title, slug: s.slug }))
        .sort((a: any, b: any) => b.title.length - a.title.length);
    } else {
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
    if (fs.existsSync(searchableFilePath)) {
      cachedSearchableSymbols = JSON.parse(fs.readFileSync(searchableFilePath, 'utf-8'));
    } else {
      return [];
    }
  }
  return cachedSearchableSymbols!;
}
