import { getSymbolsByCategory, getAllCategories } from '@/lib/data';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import Link from 'next/link';
import { Compass } from 'lucide-react';
import { sanitizeTitle } from '@/lib/titleSanitizer';
import CategorySymbolsList from '@/components/CategorySymbolsList';

interface Props {
  params: { category: string };
}

export const dynamic = 'force-static';
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const categories = getAllCategories();
  if (!categories.includes(params.category)) return { title: 'Kategori Bulunamadı' };

  const categoryName = params.category.replace('-', ' ');
  const url = `https://www.ruyasozlugunuz.com/kategoriler/${params.category}`;
  const title = `${categoryName} Kategorisindeki Rüya Tabirleri | Rüya Tabirleri Sözlüğü`;
  const description = `${categoryName} ile ilgili tüm rüya sembolleri ve detaylı yorumları.`;

  return {
    title: `${categoryName} Kategorisindeki Rüya Tabirleri`,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      siteName: 'Rüya Tabirleri Sözlüğü',
      images: [
        {
          url: 'https://www.ruyasozlugunuz.com/og-image.jpg',
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['https://www.ruyasozlugunuz.com/og-image.jpg'],
    },
  };
}

export async function generateStaticParams() {
  const categories = getAllCategories();
  return categories.map((category) => ({ category }));
}

export default function CategoryPage({ params }: Props) {
  const allSymbols = getSymbolsByCategory(params.category);
  if (allSymbols.length === 0) notFound();
  const categoryName = params.category.replace('-', ' ');

  const compactSymbols = allSymbols.map((symbol) => ({
    slug: symbol.slug,
    title: sanitizeTitle(symbol.title),
    shortDescription: (symbol.shortDescription || '').slice(0, 130),
  }));

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Anasayfa', item: 'https://www.ruyasozlugunuz.com' },
      { '@type': 'ListItem', position: 2, name: 'Kategoriler', item: 'https://www.ruyasozlugunuz.com/kategoriler' },
      { '@type': 'ListItem', position: 3, name: categoryName, item: `https://www.ruyasozlugunuz.com/kategoriler/${params.category}` },
    ],
  };

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${categoryName} Kategorisindeki Rüya Tabirleri`,
    description: `${categoryName} ile ilgili tüm rüya sembolleri ve detaylı yorumları.`,
    url: `https://www.ruyasozlugunuz.com/kategoriler/${params.category}`,
    numberOfItems: compactSymbols.length,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: compactSymbols.slice(0, 100).map((symbol, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `https://www.ruyasozlugunuz.com/sembol/${symbol.slug}`,
        name: symbol.title,
      })),
    },
  };

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }} />

      <nav className="text-sm text-night-400 mb-8 flex items-center gap-2">
        <Link href="/" className="hover:text-mystic-400 transition-colors">Anasayfa</Link>
        <span>/</span>
        <span className="text-night-200 capitalize">{categoryName}</span>
      </nav>

      <header className="mb-10 flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-full bg-white/[0.03] backdrop-blur-xl border border-white/[0.08]/50 flex items-center justify-center mb-6">
          <Compass className="text-mystic-400 w-8 h-8" />
        </div>
        <h1 className="text-4xl tracking-tight font-bold text-white mb-4 capitalize">{categoryName} Sembolleri</h1>
        <p className="text-night-300">Bu kategoride toplam {compactSymbols.length} adet rüya tabiri bulunmaktadır.</p>
      </header>

      <CategorySymbolsList symbols={compactSymbols} />
    </div>
  );
}
