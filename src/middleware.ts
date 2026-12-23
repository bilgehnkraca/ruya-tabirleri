import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { validSlugs } from './lib/valid-slugs';

// Gerçek kategori listesi (content/symbols ile senkron)
const VALID_CATEGORIES = new Set([
  'nesneler',
  'doga',
  'mekanlar',
  'hayvanlar',
  'insanlar',
  'genel',
  'yolculuk',
  'ailem',
  'yiyecek',
  'eylemler',
  'soyut-kavramlar',
  'beden',
]);

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Sadece /sembol/ rotasını koru
  if (pathname.startsWith('/sembol/')) {
    const slug = pathname.replace('/sembol/', '');
    // Eğer slug geçerli değilse, Next.js'e hiç ulaşmadan 404 dön! (ISR Cache zehirlenmesini önler)
    if (!validSlugs.has(slug)) {
      return new NextResponse('Sayfa bulunamadı', { status: 404 });
    }
  }

  // Kategori koruması
  if (pathname.startsWith('/kategoriler/')) {
    const category = pathname.replace('/kategoriler/', '');
    if (category && !VALID_CATEGORIES.has(category)) {
      return new NextResponse('Kategori bulunamadı', { status: 404 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/sembol/:path*', '/kategoriler/:path*'],
};
