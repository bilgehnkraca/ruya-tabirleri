"use client";

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';

export interface CategorySymbolItem {
  slug: string;
  title: string;
  shortDescription: string;
}

const ITEMS_PER_PAGE = 60;

export default function CategorySymbolsList({
  symbols,
}: {
  symbols: CategorySymbolItem[];
}) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const filteredSymbols = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    if (!q) return symbols;
    return symbols.filter(
      (s) =>
        s.title.toLocaleLowerCase('tr-TR').includes(q) ||
        s.shortDescription.toLocaleLowerCase('tr-TR').includes(q)
    );
  }, [symbols, query]);

  const totalPages = Math.max(1, Math.ceil(filteredSymbols.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageSymbols = filteredSymbols.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setPage(1);
  };

  return (
    <div>
      <div className="max-w-xl mx-auto mb-8 relative">
        <Search className="w-5 h-5 text-night-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder="Bu kategoride rüya ara..."
          className="w-full pl-12 pr-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-white placeholder:text-night-400 focus:outline-none focus:border-mystic-500 transition-colors"
        />
      </div>

      <p className="text-center text-sm text-night-400 mb-6">
        {query.trim()
          ? `${filteredSymbols.length} sonuç bulundu`
          : `Toplam ${symbols.length} sembolden ${(safePage - 1) * ITEMS_PER_PAGE + 1} - ${Math.min(safePage * ITEMS_PER_PAGE, symbols.length)} arası gösteriliyor`}
      </p>

      {pageSymbols.length === 0 ? (
        <div className="text-center py-12 text-night-400 bg-white/[0.02] border border-white/5 rounded-2xl">
          Bu aramayla eşleşen sembol bulunamadı.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {pageSymbols.map((symbol) => (
            <Link
              key={symbol.slug}
              href={`/sembol/${symbol.slug}`}
              className="symbol-card group flex flex-col h-full"
            >
              <h3 className="tracking-tight text-xl font-semibold text-white mb-3 group-hover:text-mystic-400 transition-colors">
                {symbol.title}
              </h3>
              <p className="text-night-300 text-sm flex-grow line-clamp-3">
                {symbol.shortDescription}
              </p>
            </Link>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 border-t border-night-700 pt-8">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2 px-4 py-2 bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] hover:border-white/20 rounded-lg text-neutral-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" /> Önceki
          </button>

          <span className="text-night-300 font-medium">
            Sayfa {safePage} / {totalPages}
          </span>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2 px-4 py-2 bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] hover:border-white/20 rounded-lg text-neutral-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Sonraki <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}
