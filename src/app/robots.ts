import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      // Main search engines — full access for SEO & AI Overviews
      { userAgent: 'Googlebot', allow: '/', disallow: ['/api/', '/_next/'] },
      { userAgent: 'Bingbot', allow: '/', disallow: ['/api/', '/_next/'] },
      { userAgent: 'YandexBot', allow: '/', disallow: ['/api/', '/_next/'] },
      { userAgent: 'Applebot', allow: '/', disallow: ['/api/', '/_next/'] },
      // Aggressive AI scrapers that consume origin bandwidth without search referrals
      { userAgent: 'GPTBot', disallow: '/' },
      { userAgent: 'ChatGPT-User', disallow: '/' },
      { userAgent: 'Google-Extended', disallow: '/' },
      { userAgent: 'ClaudeBot', disallow: '/' },
      { userAgent: 'anthropic-ai', disallow: '/' },
      { userAgent: 'PerplexityBot', disallow: '/' },
      { userAgent: 'Applebot-Extended', disallow: '/' },
      { userAgent: 'cohere-ai', disallow: '/' },
      { userAgent: 'CCBot', disallow: '/' },
      { userAgent: 'Bytespider', disallow: '/' },
    ],
    sitemap: 'https://www.ruyasozlugunuz.com/sitemap.xml',
  };
}
