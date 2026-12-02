// Builds the site's pages into public/ from src/: one page per language and page, each linked to
// its translations (hreflang, canonical, Open Graph locale, a language switcher), and
// public/sitemap.xml listing every indexable page with its translations.
//
//   node scripts/build.mjs          write public/
//   node scripts/build.mjs --check  fail if public/ isn't what src/ builds (run by `pnpm lint`)
//
// Uses Node built-ins and Prettier (so the output matches `prettier --check`).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { format, resolveConfig } from 'prettier';
import { FOOTER, LOCALES, ORIGIN, PAGES } from '../src/site.mjs';

const check = process.argv.includes('--check');
const DEFAULT = LOCALES[0];
const layout = await readFile('src/layout.html', 'utf8');
const prettierConfig = (await resolveConfig('public/index.html')) ?? {};

const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The path a page has in a language: /, /privacy, /tr, /tr/privacy. */
function pathOf(locale, page) {
  const prefix = locale.code === DEFAULT.code ? '' : `/${locale.code}`;
  if (page === 'index') return prefix || '/';
  return `${prefix}/${page}`;
}

/** Where the page's file goes under public/. */
function fileOf(locale, page) {
  const dir = locale.code === DEFAULT.code ? 'public' : join('public', locale.code);
  return join(dir, `${page}.html`);
}

function parse(source, where) {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source);
  if (!match) throw new Error(`${where}: no front matter`);
  const meta = {};
  for (const line of match[1].split('\n')) {
    const at = line.indexOf(':');
    if (at < 0) throw new Error(`${where}: bad front matter line “${line}”`);
    meta[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  for (const key of ['title', 'description', 'main']) {
    if (!meta[key]) throw new Error(`${where}: front matter needs ${key}`);
  }
  return { meta, content: match[2].trimEnd() };
}

/** Links to pages of the site point at the same language's page. */
function localiseLinks(content, locale) {
  if (locale.code === DEFAULT.code) return content;
  return content.replace(/href="\/([a-z0-9-]*)(#[^"]*)?"/g, (whole, page, hash = '') => {
    const name = page === '' ? 'index' : page;
    if (!PAGES.includes(name)) return whole;
    return `href="${pathOf(locale, name)}${hash}"`;
  });
}

function jsonLd(locale, page, meta) {
  if (meta.noindex === 'true') return '';
  const url = `${ORIGIN}${pathOf(locale, page)}`;
  const homeUrl = `${ORIGIN}${pathOf(locale, 'index')}`;
  const isTr = locale.code === 'tr';

  const graph = [
    {
      '@type': 'Organization',
      '@id': `${ORIGIN}/#organization`,
      name: '2earl',
      url: `${ORIGIN}/`,
      logo: `${ORIGIN}/favicon.svg`,
      email: 'information@2earl.com',
      founder: { '@type': 'Person', name: 'Ferhat Duendar' },
      sameAs: ['https://github.com/2earl'],
      knowsAbout: [
        'Artificial Intelligence',
        'Identity and Access Management',
        'OAuth 2.1',
        'OpenID Connect',
        'SAML 2.0',
        'Security Token Service',
        'Model Context Protocol',
      ],
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          email: 'information@2earl.com',
          availableLanguage: ['English', 'Turkish', 'German'],
        },
        {
          '@type': 'ContactPoint',
          contactType: 'legal',
          email: 'legal@2earl.com',
          availableLanguage: ['English', 'German'],
        },
      ],
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Westfälische Straße 21',
        postalCode: '10709',
        addressLocality: 'Berlin',
        addressCountry: 'DE',
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${ORIGIN}/#website`,
      url: `${ORIGIN}/`,
      name: '2earl',
      // One description for the site on every page; the page's own is on its WebPage node.
      description: locale.words.ogAlt,
      inLanguage: LOCALES.map((l) => l.code),
      publisher: { '@id': `${ORIGIN}/#organization` },
    },
    {
      '@type':
        page === 'contact' ? 'ContactPage' : page === 'careers' ? 'CollectionPage' : 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: meta.title,
      description: meta.description,
      inLanguage: locale.code,
      isPartOf: { '@id': `${ORIGIN}/#website` },
      about: { '@id': `${ORIGIN}/#organization` },
      ...(meta.updated ? { dateModified: meta.updated } : {}),
    },
  ];

  if (page !== 'index') {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: '2earl',
          item: homeUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: locale.words[page] ?? meta.title.split('·')[0].trim(),
          item: url,
        },
      ],
    });
  }

  if (page === 'index') {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: isTr
        ? [
            {
              '@type': 'Question',
              name: '“Önce tanışalım” yaklaşımı ne anlama geliyor?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Güvenin her fikirden önce geldiğine inanıyoruz. İletişim formumuzda fikrinizi veya sunumunuzu istemiyoruz; önce insan olarak tanışmak istiyoruz.',
              },
            },
            {
              '@type': 'Question',
              name: 'Veriler nerede saklanıyor ve nasıl korunuyor?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Tüm hesap verileri Cloudflare’in AB bölgesinde saklanır ve GDPR kapsamında işlenir. Parola tutulmaz; token’lar özetlenmiş olarak saklanır.',
              },
            },
            {
              '@type': 'Question',
              name: 'Kurumlar kendi SSO ve IAM sistemlerini bağlayabilir mi?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Evet. 2earl kurumları SAML 2.0, OIDC, SCIM 2.0 dizin eşitlemesi, ayrıntılı RBAC/IAM politikaları, hizmet hesapları ve RFC 8693 STS destekler.',
              },
            },
          ]
        : [
            {
              '@type': 'Question',
              name: 'What does “Meet us first” mean?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'We believe trust comes before any pitch. Our contact form asks you not to share your idea upfront — we want to meet you as a person first.',
              },
            },
            {
              '@type': 'Question',
              name: 'Where is data stored and how is it protected?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'All account data is stored in Cloudflare’s EU jurisdiction and handled under the GDPR. Zero passwords are stored and tokens are hashed at rest.',
              },
            },
            {
              '@type': 'Question',
              name: 'Can organizations connect their own SSO and IAM?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Yes. 2earl organizations support SAML 2.0, OIDC, SCIM 2.0 directory sync, fine-grained RBAC/IAM policies, service accounts, and RFC 8693 STS.',
              },
            },
          ],
    });
  }

  if (page === 'services') {
    graph.push({
      '@type': 'ItemList',
      name: '2earl Services',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          item: {
            '@type': 'SoftwareApplication',
            name: '2earl Account, IdP & STS',
            applicationCategory: 'SecurityApplication',
            operatingSystem: 'Web',
            url: 'https://login.2earl.com',
          },
        },
        {
          '@type': 'ListItem',
          position: 2,
          item: {
            '@type': 'SoftwareApplication',
            name: '2earl MCP Gateway',
            applicationCategory: 'DeveloperApplication',
            operatingSystem: 'Web',
            url: 'https://mcp.2earl.com',
          },
        },
        {
          '@type': 'ListItem',
          position: 3,
          item: {
            '@type': 'SoftwareApplication',
            name: 'Prompt Share',
            applicationCategory: 'ProductivityApplication',
            operatingSystem: 'Web',
            url: 'https://promptshare.cc',
          },
        },
        {
          '@type': 'ListItem',
          position: 4,
          item: {
            '@type': 'SoftwareApplication',
            name: 'Emanet',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            url: 'https://emanet.dev',
          },
        },
        {
          '@type': 'ListItem',
          position: 5,
          item: {
            '@type': 'SoftwareApplication',
            name: '2earl KYC',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            url: 'https://kyc.2earl.com',
          },
        },
        {
          '@type': 'ListItem',
          position: 6,
          item: {
            '@type': 'SoftwareApplication',
            name: '2earl CLI',
            applicationCategory: 'DeveloperApplication',
            operatingSystem: 'macOS, Linux, Windows',
            url: 'https://github.com/2earl/cli',
          },
        },
      ],
    });
  }

  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
}

function seo(locale, page, meta) {
  if (meta.noindex === 'true') return '<meta name="robots" content="noindex" />';
  const url = `${ORIGIN}${pathOf(locale, page)}`;
  const lines = [
    '<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />',
    `<link rel="canonical" href="${url}" />`,
    ...LOCALES.map(
      (l) => `<link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${pathOf(l, page)}" />`,
    ),
    `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${pathOf(DEFAULT, page)}" />`,
    `<link rel="alternate" type="text/plain" href="${ORIGIN}/llms.txt" title="LLMs.txt" />`,
    '<meta property="og:site_name" content="2earl" />',
    '<meta property="og:type" content="website" />',
    `<meta property="og:title" content="${escape(meta.title)}" />`,
    `<meta property="og:description" content="${escape(meta.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${locale.ogLocale}" />`,
    ...LOCALES.filter((l) => l !== locale).map(
      (l) => `<meta property="og:locale:alternate" content="${l.ogLocale}" />`,
    ),
    // A preview image per language (public/og-<code>.png, 1200×630).
    `<meta property="og:image" content="${ORIGIN}/og-${locale.code}.png" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${escape(locale.words.ogAlt)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
  ];
  return lines.join('\n');
}

function languages(locale, page) {
  const links = LOCALES.map((l) =>
    l === locale
      ? `<a href="${pathOf(l, page)}" lang="${l.code}" aria-current="true">${l.name}</a>`
      : `<a href="${pathOf(l, page)}" hreflang="${l.code}" lang="${l.code}">${l.name}</a>`,
  );
  return `<nav class="languages" aria-label="${locale.words.language}">${links.join('')}</nav>`;
}

function footer(locale, page) {
  return FOOTER.map(
    (p) =>
      `<a href="${pathOf(locale, p)}"${p === page ? ' aria-current="page"' : ''}>${locale.words[p]}</a>`,
  ).join('');
}

function nav(locale, page) {
  const items = [
    { href: pathOf(locale, 'services'), label: locale.words.navServices, key: 'services' },
    { href: pathOf(locale, 'careers'), label: locale.words.navCareers, key: 'careers' },
    { href: pathOf(locale, 'contact'), label: locale.words.navContact, key: 'contact' },
    { href: pathOf(locale, 'security'), label: locale.words.navSecurity, key: 'security' },
  ];
  const links = items
    .map((i) => `<a href="${i.href}"${i.key === page ? ' aria-current="page"' : ''}>${i.label}</a>`)
    .join('');
  return `<nav class="site-nav" aria-label="${locale.words.navLabel}">${links}</nav>`;
}

const fill = (template, values) =>
  template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`layout: no value for {{${key}}}`);
    return values[key];
  });

const outputs = new Map();
const sitemap = [];

for (const page of PAGES) {
  const sources = {};
  for (const locale of LOCALES) {
    const where = `src/pages/${locale.code}/${page}.html`;
    let source;
    try {
      source = await readFile(where, 'utf8');
    } catch {
      throw new Error(`${where} is missing: every page needs every language`);
    }
    sources[locale.code] = parse(source, where);
  }

  for (const locale of LOCALES) {
    const { meta, content } = sources[locale.code];
    const html = fill(layout, {
      lang: locale.code,
      title: escape(meta.title),
      description: escape(meta.description),
      seo: seo(locale, page, meta),
      jsonld: jsonLd(locale, page, meta),
      home: pathOf(locale, 'index'),
      section: meta.section ? `<span class="brand-sub">${locale.words[meta.section]}</span>` : '',
      nav: nav(locale, page),
      languages: languages(locale, page),
      login: locale.login,
      signIn: locale.words.signIn,
      main: meta.main,
      content: localiseLinks(content, locale),
      legalNav: locale.words.legalNav,
      footer: footer(locale, page),
    });
    outputs.set(fileOf(locale, page), await format(html, { ...prettierConfig, parser: 'html' }));
  }

  const meta = sources[DEFAULT.code].meta;
  if (meta.noindex === 'true') continue;
  for (const locale of LOCALES) {
    const updated = sources[locale.code].meta.updated ?? meta.updated;
    sitemap.push(
      '  <url>\n' +
        `    <loc>${ORIGIN}${pathOf(locale, page)}</loc>\n` +
        (updated ? `    <lastmod>${updated}</lastmod>\n` : '') +
        LOCALES.map(
          (l) =>
            `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${pathOf(l, page)}" />\n`,
        ).join('') +
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${pathOf(DEFAULT, page)}" />\n` +
        '  </url>\n',
    );
  }
}

outputs.set(
  join('public', 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    sitemap.join('') +
    '</urlset>\n',
);

const stale = [];
for (const [file, text] of outputs) {
  if (check) {
    const current = await readFile(file, 'utf8').catch(() => null);
    if (current !== text) stale.push(file);
  } else {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, text);
  }
}
if (stale.length > 0) {
  console.error(`Out of date, run \`pnpm build:pages\`:\n  ${stale.join('\n  ')}`);
  process.exit(1);
}
console.log(
  `${check ? 'Checked' : 'Built'} ${outputs.size - 1} pages in ${LOCALES.length} languages and the sitemap.`,
);
