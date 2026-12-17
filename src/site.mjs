// The site's languages and the words around every page (header, footer, language switcher).
//
// Adding a language: add an entry here, copy src/pages/en/ to src/pages/<code>/ and translate it.
// `pnpm build` then writes its pages under /<code>/, links every page to its translations
// (hreflang) and adds them to the sitemap. `pnpm lint` fails while a page is missing.

export const ORIGIN = 'https://2earl.com';

/** The first language is the default: its pages live at the root and are the x-default. */
export const LOCALES = [
  {
    code: 'en',
    name: 'English',
    ogLocale: 'en_US',
    login: 'https://login.2earl.com',
    words: {
      signIn: 'Sign in',
      navLabel: 'Primary',
      navServices: 'Services',
      navCareers: 'Careers',
      navContact: 'Contact',
      navSecurity: 'Security',
      services: 'Services',
      careers: 'Careers',
      contact: 'Contact',
      legal: 'Legal',
      legalNav: 'Site & legal',
      language: 'Language',
      privacy: 'Privacy policy',
      terms: 'Terms of service',
      dpa: 'DPA',
      imprint: 'Imprint',
      security: 'Security',
      ogAlt: '2earl: AI solutions for everyone, built on trust.',
    },
  },
  {
    code: 'tr',
    name: 'Türkçe',
    ogLocale: 'tr_TR',
    login: 'https://login.2earl.com/?lang=tr',
    words: {
      signIn: 'Giriş yap',
      navLabel: 'Ana gezinme',
      navServices: 'Hizmetler',
      navCareers: 'Kariyer',
      navContact: 'İletişim',
      navSecurity: 'Güvenlik',
      services: 'Hizmetler',
      careers: 'Kariyer',
      contact: 'İletişim',
      legal: 'Hukuki',
      legalNav: 'Site ve hukuki',
      language: 'Dil',
      privacy: 'Gizlilik politikası',
      terms: 'Kullanım koşulları',
      dpa: 'Veri işleme',
      imprint: 'Künye',
      security: 'Güvenlik',
      ogAlt: '2earl: Güven üzerine kurulu, herkes için yapay zekâ çözümleri.',
    },
  },
];

/** Pages, by file name in src/pages/<locale>/; `index` is the start page. */
export const PAGES = [
  'index',
  'services',
  'careers',
  'contact',
  'mcp',
  'promptshare',
  'privacy',
  'terms',
  // Earlier terms, for accounts they still apply to; linked from /terms.
  'terms-2026-11-14',
  'imprint',
  'security',
  'dpa',
  '404',
];

/** Pages in the footer, in order. */
export const FOOTER = [
  'services',
  'careers',
  'contact',
  'privacy',
  'terms',
  'dpa',
  'imprint',
  'security',
];
