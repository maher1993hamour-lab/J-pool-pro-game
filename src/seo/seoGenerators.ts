import {
  DEFAULT_OG_IMAGE,
  getFormattedEntryTitle,
  SEO_BY_PATH,
  SEO_LASTMOD,
  SEO_PAGES,
  SITE_ALTERNATE_NAMES,
  SITE_NAME,
  SITE_ORIGIN,
  type SeoPageEntry,
} from './seoCatalog.ts';
import {CARD_GAMES_COUNT, formatGamesCount, games} from '../data/gamesRegistry.ts';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function getCanonicalUrl(pagePath: string): string {
  if (!pagePath || pagePath === '/') return `${SITE_ORIGIN}/`;
  const normalized = pagePath.startsWith('/') ? pagePath : `/${pagePath}`;
  return `${SITE_ORIGIN}${normalized}`;
}

export function getAbsoluteImageUrl(imagePath: string | undefined): string {
  const target = imagePath && imagePath.trim() ? imagePath.trim() : DEFAULT_OG_IMAGE;
  if (target.startsWith('http://') || target.startsWith('https://')) return target;
  return `${SITE_ORIGIN}${target.startsWith('/') ? target : `/${target}`}`;
}

export function buildJsonLdGraph(entry: SeoPageEntry, lang: 'ar' | 'en' = 'ar'): Record<string, unknown> {
  const isAr = lang === 'ar';
  const canonicalUrl = getCanonicalUrl(entry.path);
  const title = isAr ? entry.titleAr : entry.titleEn;
  const name = isAr ? entry.nameAr : entry.nameEn;
  const description = isAr ? entry.descriptionAr : entry.descriptionEn;
  const imageUrl = getAbsoluteImageUrl(entry.ogImage);

  const graph: Array<Record<string, unknown>> = [];

  if (entry.path === '/') {
    graph.push({
      '@type': 'Organization',
      '@id': `${SITE_ORIGIN}/#organization`,
      name: SITE_NAME,
      alternateName: SITE_ALTERNATE_NAMES,
      url: `${SITE_ORIGIN}/`,
      logo: `${SITE_ORIGIN}/pwa-512x512.png`,
    });
    graph.push({
      '@type': 'WebSite',
      '@id': `${SITE_ORIGIN}/#website`,
      name: SITE_NAME,
      alternateName: SITE_ALTERNATE_NAMES,
      url: `${SITE_ORIGIN}/`,
      description,
      inLanguage: ['ar', 'en'],
      publisher: {'@id': `${SITE_ORIGIN}/#organization`},
    });
  } else if (entry.section === 'hub') {
    graph.push({
      '@type': 'CollectionPage',
      name,
      url: canonicalUrl,
      description,
      inLanguage: ['ar', 'en'],
      isPartOf: {'@id': `${SITE_ORIGIN}/#website`},
      hasPart: entry.relatedPaths.map((relPath) => {
        const rel = SEO_BY_PATH.get(relPath);
        return {
          '@type': 'WebPage',
          name: rel ? (isAr ? rel.nameAr : rel.nameEn) : relPath,
          url: getCanonicalUrl(relPath),
        };
      }),
    });
  } else if (entry.section === 'game') {
    graph.push({
      '@type': 'VideoGame',
      name,
      url: canonicalUrl,
      description,
      image: imageUrl,
      genre: isAr ? entry.genreAr || 'ألعاب متصفح' : entry.genreEn || 'Browser Game',
      playMode: entry.gameZone === 'strategy_zone' || entry.gameZone === 'card_games'
        ? ['SinglePlayer', 'MultiPlayer']
        : 'SinglePlayer',
      gamePlatform: ['Web Browser', 'Mobile Browser', 'Desktop Browser'],
      applicationCategory: 'Game',
      operatingSystem: 'All',
      inLanguage: ['ar', 'en'],
      author: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: `${SITE_ORIGIN}/`,
      },
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: `${SITE_ORIGIN}/`,
      },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
      },
    });
  } else if (entry.section === 'language') {
    graph.push({
      '@type': 'Course',
      name,
      url: canonicalUrl,
      description,
      inLanguage: ['ar', 'en'],
      educationalLevel: 'CEFR A1-C1',
      provider: {
        '@type': 'Organization',
        name: SITE_NAME,
        sameAs: `${SITE_ORIGIN}/`,
      },
      offers: {
        '@type': 'Offer',
        category: 'Free',
        price: '0',
        priceCurrency: 'USD',
      },
    });
  } else {
    graph.push({
      '@type': 'SoftwareApplication',
      name,
      url: canonicalUrl,
      description,
      image: imageUrl,
      applicationCategory: entry.section === 'dream' ? 'ProductivityApplication' : 'UtilitiesApplication',
      operatingSystem: 'All',
      inLanguage: ['ar', 'en'],
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    });
  }

  // BreadcrumbList for all non-home pages
  if (entry.path !== '/') {
    const items: Array<Record<string, unknown>> = [
      {
        '@type': 'ListItem',
        position: 1,
        name: SITE_NAME,
        item: `${SITE_ORIGIN}/`,
      },
    ];
    if (entry.section === 'game') {
      const gameHubPath =
        entry.gameZone === 'strategy_zone'
          ? '/arena'
          : entry.gameZone === 'card_games'
            ? '/cards'
            : '/games';
      const gameHubName =
        entry.gameZone === 'card_games'
          ? isAr
            ? 'ألعاب الورق'
            : 'Card Games'
          : isAr
            ? 'الألعاب'
            : 'Games';
      items.push({
        '@type': 'ListItem',
        position: 2,
        name: gameHubName,
        item: getCanonicalUrl(gameHubPath),
      });
      items.push({
        '@type': 'ListItem',
        position: 3,
        name,
        item: canonicalUrl,
      });
    } else if (entry.section === 'language') {
      items.push({
        '@type': 'ListItem',
        position: 2,
        name: isAr ? 'أكاديمية اللغات' : 'Language Academy',
        item: getCanonicalUrl('/languages'),
      });
      items.push({
        '@type': 'ListItem',
        position: 3,
        name,
        item: canonicalUrl,
      });
    } else {
      items.push({
        '@type': 'ListItem',
        position: 2,
        name,
        item: canonicalUrl,
      });
    }
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: items,
    });
  }

  const faqs = isAr ? entry.faqAr : entry.faqEn;
  if (faqs && faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a,
        },
      })),
    });
  }

  // Note: title retained on top WebPage node only implicitly via HTML; graph keeps schema valid
  void title;
  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function buildSitemapXml(entries: SeoPageEntry[] = SEO_PAGES): string {
  const urls = entries
    .map((entry) => {
      const loc = escapeXml(getCanonicalUrl(entry.path));
      return [
        '  <url>',
        `    <loc>${loc}</loc>`,
        `    <lastmod>${SEO_LASTMOD}</lastmod>`,
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function buildRobotsTxt(): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildStaticRootHtml(entry: SeoPageEntry, allEntries: SeoPageEntry[] = SEO_PAGES): string {
  const relatedLinks = entry.relatedPaths
    .map((p) => allEntries.find((item) => item.path === p))
    .filter((item): item is SeoPageEntry => Boolean(item));

  const howTo = entry.howToPlayAr ?? [];
  const faqs = entry.faqAr ?? [];

  const allGames = allEntries.filter((item) => item.section === 'game');
  const gamesLinks = allGames
    .map((g) => `<li><a href="${escapeHtml(g.path)}">${escapeHtml(g.nameAr)} — ${escapeHtml(g.nameEn)}</a></li>`)
    .join('');

  const langLinks = allEntries
    .filter((item) => item.section === 'language')
    .map((l) => `<li><a href="${escapeHtml(l.path)}">${escapeHtml(l.nameAr)}</a></li>`)
    .join('');

  const navSection =
    entry.path === '/'
      ? `<nav class="juzoor-ssr-card" aria-label="الألعاب المجانية"><h2>الألعاب المجانية (${formatGamesCount(games.length, 'ar')})</h2><ul class="juzoor-ssr-grid">${gamesLinks}</ul></nav>` +
        `<nav class="juzoor-ssr-card" aria-label="تعلم اللغات"><h2>أكاديمية اللغات المجانية</h2><ul class="juzoor-ssr-grid">${langLinks}</ul></nav>` +
        `<section class="juzoor-ssr-card"><p><a href="/cards">ألعاب الورق — سوليتير، طرنيب، تركس، بلاك جاك، بوكر، قلوب، هاند</a> · <a href="/dreams">حقق حلمك — مخطط الأهداف والعادات اليومية</a></p></section>`
      : `<nav class="juzoor-ssr-card" aria-label="روابط ذات صلة"><h2>صفحات ذات صلة</h2><ul class="juzoor-ssr-grid">${relatedLinks
          .map((r) => `<li><a href="${escapeHtml(r.path)}">${escapeHtml(r.nameAr)} (${escapeHtml(r.nameEn)})</a></li>`)
          .join('')}</ul></nav>`;

  const platformIntro =
    entry.path === '/'
      ? [
          '  <section class="juzoor-ssr-card">',
          '    <h2>عن منصة JuzoorPlay</h2>',
          '    <p>صُممت منصة JuzoorPlay لتجمع بين الترفيه السريع والفائدة العملية مجاناً في مكان واحد. بدلاً من البحث بين عشرات المواقع أو تثبيت تطبيقات ثقيلة على هاتفك، يمكنك تشغيل ألعاب متصفح مجانية بدون تحميل مباشرة من الهاتف أو التابلت أو الكمبيوتر.</p>',
          '    <p>إلى جانب الألعاب السريعة والساحة الكبرى أونلاين وقسم ألعاب الورق الشامل (سوليتير، طرنيب بـ 5 نسخ عربية، تركس السورية، هاند، القلوب، الثمانيات المجنونة، بلاك جاك، وبوكر)، تتيح لك المنصة التعلّم المجاني في أكاديمية اللغات وتنظيم أهدافك اليومية عبر بوابة حقق حلمك.</p>',
          '  </section>',
          '  <section class="juzoor-ssr-card">',
          '    <h2>أقسام المنصة الرئيسية</h2>',
          '    <ul class="juzoor-ssr-list">',
          `      <li><strong><a href="/cards">ألعاب الورق (Card Games)</a>:</strong> ${formatGamesCount(CARD_GAMES_COUNT, 'ar')} ورق كاملة بالذكاء الاصطناعي واللعب الجماعي أونلاين: سوليتير، طرنيب (التقليدي، السوري 41، المصري، الأردني، السعودي)، تركس السورية، هاند، القلوب، الثمانيات المجنونة، بلاك جاك، وبوكر بنقاط مجانية.</li>`,
          '      <li><strong><a href="/games">الألعاب المجانية بدون تحميل</a>:</strong> ألعاب أكشن ثلاثية الأبعاد، سباقات دريفت، ألعاب أركيد نيون، ألعاب ذكاء وتنشيط الذاكرة، وتحديات ترول مرحة مصممة لتعمل بسلاسة على الهاتف والكمبيوتر.</li>',
          '      <li><strong><a href="/arena">الساحة الكبرى أونلاين</a>:</strong> مباريات مباشرة مع الأصدقاء عبر غرف خاصة أو ضد خصوم الكمبيوتر المحليين في الشطرنج والبلياردو 8-Ball ولودو والرماية والبرج الحلزوني 3D.</li>',
          '      <li><strong><a href="/languages">أكاديمية اللغات المجانية</a>:</strong> مسارات تعليمية منظمة من المستوى A1 حتى C1 في الألمانية والإنجليزية والفرنسية والإسبانية والتركية مع نطق صوتي وألعاب مراجعة.</li>',
          '      <li><strong><a href="/dreams">حقق حلمك</a>:</strong> مخطط أهداف ومشاريع مجاني يساعدك على تقسيم خطتك إلى مراحل وخطوات يومية مع تتبع الاستمرارية ويوميات التقدم.</li>',
          '    </ul>',
          '  </section>',
        ].join('\n')
      : '';

  return [
    '<div class="juzoor-ssr-shell">',
    '  <header class="juzoor-ssr-topbar">',
    `    <a class="juzoor-ssr-brand" href="/">${escapeHtml(SITE_NAME)}</a>`,
    '    <nav class="juzoor-ssr-topnav" aria-label="التنقل الرئيسي">',
    '      <a href="/cards">ألعاب الورق</a>',
    '      <a href="/games">الألعاب</a>',
    '      <a href="/arena">الساحة الكبرى</a>',
    '      <a href="/languages">أكاديمية اللغات</a>',
    '      <a href="/dreams">حقق حلمك</a>',
    '    </nav>',
    '  </header>',
    '  <section class="juzoor-ssr-hero">',
    `    <h1>${escapeHtml(entry.nameAr)} — ${escapeHtml(entry.nameEn)}</h1>`,
    `    <p>${escapeHtml(entry.descriptionAr)}</p>`,
    `    <p class="juzoor-ssr-en" lang="en" dir="ltr">${escapeHtml(entry.descriptionEn)}</p>`,
    '  </section>',
    platformIntro,
    howTo.length > 0
      ? `  <section class="juzoor-ssr-card"><h2>طريقة اللعب</h2><ol class="juzoor-ssr-list">${howTo.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol></section>`
      : '',
    `  <section class="juzoor-ssr-card"><h2>المميزات الرئيسية</h2><ul class="juzoor-ssr-list">${entry.featuresAr
      .map((feat) => `<li>${escapeHtml(feat)}</li>`)
      .join('')}</ul></section>`,
    faqs.length > 0
      ? `  <section class="juzoor-ssr-card"><h2>أسئلة شائعة</h2>${faqs
          .map((item) => `<article><h3>${escapeHtml(item.q)}</h3><p>${escapeHtml(item.a)}</p></article>`)
          .join('')}</section>`
      : '',
    `  ${navSection}`,
    '  <footer class="juzoor-ssr-footer"><p><a href="/">الرئيسية</a> <a href="/cards">ألعاب الورق</a> <a href="/games">الألعاب</a> <a href="/arena">الساحة الكبرى</a> <a href="/languages">أكاديمية اللغات</a> <a href="/dreams">حقق حلمك</a> · <a href="/?legal=privacy">سياسة الخصوصية</a> · <a href="/?legal=terms">شروط الاستخدام</a> · <a href="/?legal=about">من نحن</a> · <a href="/?legal=contact">اتصل بنا (support@juzoorplay.com)</a></p></footer>',
    '</div>',
  ]
    .filter(Boolean)
    .join('\n');
}

export function injectSeoIntoHtml(
  baseHtml: string,
  entry: SeoPageEntry,
  allEntries: SeoPageEntry[] = SEO_PAGES
): string {
  const canonicalUrl = getCanonicalUrl(entry.path);
  const ogImage = getAbsoluteImageUrl(entry.ogImage);
  const jsonLd = JSON.stringify(buildJsonLdGraph(entry, 'ar'));

  const pageTitle = getFormattedEntryTitle(entry, 'ar');

  let html = baseHtml;
  // Set Arabic RTL semantic document defaults for pre-rendered SEO crawlability
  html = html.replace(
    /<html[^>]*>/i,
    '<html lang="ar" dir="rtl" class="dark">'
  );
  // Replace title
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(pageTitle)}</title>`);
  // Replace canonical
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  );
  // Replace description
  html = html.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(entry.descriptionAr)}" />`
  );
  // Replace keywords
  html = html.replace(
    /<meta\s+name="keywords"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="keywords" content="${escapeHtml(entry.keywords)}" />`
  );
  // Replace Open Graph
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(pageTitle)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(entry.descriptionAr)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:site_name"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`
  );
  html = html.replace(
    /<meta\s+name="apple-mobile-web-app-title"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="apple-mobile-web-app-title" content="${escapeHtml(SITE_NAME)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`
  );
  // Replace Twitter
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(pageTitle)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(entry.descriptionAr)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`
  );
  // Replace JSON-LD block
  html = html.replace(
    /<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/i,
    `<script type="application/ld+json" id="juzoor-seo-jsonld">${jsonLd}</script>`
  );
  // Inject crawlable semantic fallback inside #root so Googlebot gets full content immediately
  const staticRoot = buildStaticRootHtml(entry, allEntries);
  html = html.replace(
    /<div\s+id="root"\s*><\/div>/i,
    `<div id="root">${staticRoot}</div>`
  );

  return html;
}
