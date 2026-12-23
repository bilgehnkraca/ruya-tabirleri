/** @type {import('next').NextConfig} */
const nextConfig = {
  staticPageGenerationTimeout: 1000,
  experimental: {
    outputFileTracingIncludes: {
      '/sembol/[slug]': ['./content/symbols-gz/**/*'],
      '/api/search': ['./content/symbols-gz/searchable-symbols.json.gz'],
    },
    outputFileTracingExcludes: {
      '*': [
        './content/symbols/**/*',
        './mobile/**/*',
        './scratch/**/*',
        './scripts/**/*',
      ],
    },
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: `
              default-src 'self';
              script-src 'self' 'unsafe-inline' 'unsafe-eval' https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://mc.yandex.ru https://yandex.ru https://an.yandex.ru https://tpc.googlesyndication.com https://www.googletagservices.com https://adservice.google.com https://fundingchoicesmessages.google.com;
              connect-src 'self' https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://mc.yandex.ru https://yandex.ru https://an.yandex.ru https://tpc.googlesyndication.com https://www.googletagservices.com https://adservice.google.com;
              frame-src 'self' https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://yandex.ru https://an.yandex.ru;
              img-src 'self' data: https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://mc.yandex.ru https://yandex.ru https://an.yandex.ru;
              style-src 'self' 'unsafe-inline';
              font-src 'self' data:;
            `.replace(/\s{2,}/g, ' ').trim()
          },
          {
            // GEO: AI botlarına açık indeksleme izni
            key: 'X-Robots-Tag',
            value: 'index, follow, max-snippet:-1, max-image-preview:large'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(self), geolocation=(self)'
          }
        ]
      }
    ];
  },
  async rewrites() {
    return [
      {
        // Regex ile slug içindeki tireleri de yakala:
        // /ruyada-yilan-gormek → /sembol/yilan
        // /ruyada-kara-yilan-gormek → /sembol/kara-yilan
        source: '/ruyada-:slug([a-z0-9][a-z0-9-]*[a-z0-9])-gormek',
        destination: '/sembol/:slug',
      },
      {
        // Tek kelimeli slug'lar için (tire içermeyen)
        source: '/ruyada-:slug([a-z0-9]+)-gormek',
        destination: '/sembol/:slug',
      },

    ];
  }
};

export default nextConfig;
