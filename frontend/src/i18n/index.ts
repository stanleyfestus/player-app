import { createElement, Fragment, useMemo, type ReactNode } from 'react';
import { create } from 'zustand';
import { en, type TKey } from './en';
import { nl } from './nl';

// A tiny translation layer, written by hand so the project needs no extra
// npm package. It does four things:
//   1. picks the language (saved choice, else the browser's language),
//   2. remembers the choice when the visitor uses the NL/EN switch,
//   3. gives components a t('some.key') function,
//   4. turns known error messages from the server into the chosen language.

export type Lang = 'en' | 'nl';
export type { TKey };

const dictionaries: Record<Lang, Record<TKey, string>> = { en, nl };
const STORAGE_KEY = 'lang';

// 1. Saved choice first. Otherwise the first language in the browser's
// preference list that we have: a Dutch browser gets Dutch, anything else
// gets English.
export function detectLanguage(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'nl' || saved === 'en') return saved;
  } catch {
    // Storage can be blocked (private mode); just fall through.
  }
  const preferences =
    typeof navigator === 'undefined'
      ? []
      : navigator.languages?.length
        ? navigator.languages
        : [navigator.language];
  for (const code of preferences) {
    const lower = (code ?? '').toLowerCase();
    if (lower.startsWith('nl')) return 'nl';
    if (lower.startsWith('en')) return 'en';
  }
  return 'en';
}

// Screen readers and search engines use <html lang="..."> to know the
// language of the page, so it follows the switch.
function applyToDocument(lang: Lang) {
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

const initialLang = detectLanguage();
applyToDocument(initialLang);

// 2. The current language, shared by the whole app. Components that use it
// re-render the moment setLang() is called.
export const useLangStore = create<{ lang: Lang; setLang: (lang: Lang) => void }>((set) => ({
  lang: initialLang,
  setLang: (lang) => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Not being able to remember the choice is not worth an error.
    }
    applyToDocument(lang);
    set({ lang });
  },
}));

// 3. Translating. {placeholders} in the text are replaced from `vars`.
type Vars = Record<string, string | number>;

export function translate(lang: Lang, key: TKey, vars: Vars = {}): string {
  const template = dictionaries[lang][key] ?? en[key];
  return template.replace(/\{(\w+)\}/g, (whole, name) =>
    name in vars ? String(vars[name]) : whole,
  );
}

// Like translate(), but placeholders can be React elements, e.g. a link
// inside a sentence: tn('reg.privacy', { link: <Link>privacy policy</Link> }).
export function translateNode(
  lang: Lang,
  key: TKey,
  vars: Record<string, ReactNode>,
): ReactNode[] {
  const template = dictionaries[lang][key] ?? en[key];
  return template.split(/(\{\w+\})/).map((part, i) => {
    const name = part.match(/^\{(\w+)\}$/)?.[1];
    if (name && name in vars) return createElement(Fragment, { key: i }, vars[name]);
    return part;
  });
}

export type TFunction = (key: TKey, vars?: Vars) => string;

// What components use: const { t, tn, lang } = useT();
export function useT() {
  const lang = useLangStore((s) => s.lang);
  return useMemo(
    () => ({
      lang,
      t: ((key, vars) => translate(lang, key, vars)) as TFunction,
      tn: (key: TKey, vars: Record<string, ReactNode>) => translateNode(lang, key, vars),
    }),
    [lang],
  );
}

// "Striker" -> "Spits". The stored value stays English; only what is shown
// changes. A position we have no label for is shown as it is.
export function labelFor(t: TFunction, prefix: string, value: string): string {
  const key = `${prefix}.${value}` as TKey;
  return key in en ? t(key) : value;
}

export function positionLabel(t: TFunction, position: string): string {
  return labelFor(t, 'pos', position);
}

export function formatDate(lang: Lang, iso: string): string {
  return new Date(iso).toLocaleDateString(lang === 'nl' ? 'nl-NL' : undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// 4. Messages the backend (and a few helpers) send are English text. The
// ones a visitor can realistically see are translated; anything else, such
// as a detailed validation message, is shown as it came.
const KNOWN_ERRORS: Array<[string, TKey]> = [
  ['Invalid credentials', 'error.invalidCredentials'],
  ['An account with this email already exists', 'error.emailExists'],
  ['Incorrect password', 'error.incorrectPassword'],
  ['You must be at least 18 years old to register', 'error.mustBeAdult'],
  ['Your session has expired. Please log in again.', 'error.sessionExpired'],
  ['Request failed', 'error.requestFailed'],
  ['Please choose an image file', 'avatar.errType'],
  ['Could not read that image', 'avatar.errRead'],
  ['Could not process that image', 'avatar.errProcess'],
  ['That image is too detailed, please try a different one', 'avatar.errDetailed'],
];

export function translateError(err: unknown, t: TFunction): string {
  const message = err instanceof Error ? err.message : '';
  if (!message) return t('error.generic');
  if (message.includes('Too Many Requests')) return t('error.tooMany');
  const known = KNOWN_ERRORS.find(([text]) => text === message);
  return known ? t(known[1]) : message;
}
