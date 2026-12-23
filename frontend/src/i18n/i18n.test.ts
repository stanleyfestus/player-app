import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { en } from './en';
import { nl } from './nl';
import {
  detectLanguage,
  labelFor,
  translate,
  translateError,
  useLangStore,
  type TFunction,
} from './index';

// Placeholders look like {age}. They have to be spelled identically in both
// languages, or one language would show a literal "{age}" to the visitor.
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(',');

describe('the dictionaries', () => {
  it('Dutch has exactly the same keys as English', () => {
    expect(Object.keys(nl).sort()).toEqual(Object.keys(en).sort());
  });

  it('uses the same {placeholders} in both languages', () => {
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      expect(placeholders(nl[key]), `placeholders of "${key}"`).toBe(placeholders(en[key]));
    }
  });

  it('has no empty texts', () => {
    for (const [key, text] of [...Object.entries(en), ...Object.entries(nl)]) {
      expect(text.trim(), key).not.toBe('');
    }
  });
});

describe('detectLanguage', () => {
  const setBrowserLanguages = (languages: string[]) =>
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('gives Dutch to a Dutch browser', () => {
    setBrowserLanguages(['nl-NL', 'en-US']);
    expect(detectLanguage()).toBe('nl');
  });

  it('gives English to an English browser, even if Dutch is its second choice', () => {
    setBrowserLanguages(['en-GB', 'nl']);
    expect(detectLanguage()).toBe('en');
  });

  it('skips languages we do not have and uses the next one', () => {
    setBrowserLanguages(['de-DE', 'nl-BE']);
    expect(detectLanguage()).toBe('nl');
  });

  it('falls back to English for any other language', () => {
    setBrowserLanguages(['fr-FR']);
    expect(detectLanguage()).toBe('en');
  });

  it('prefers the visitor\'s saved choice over the browser language', () => {
    setBrowserLanguages(['nl-NL']);
    localStorage.setItem('lang', 'en');
    expect(detectLanguage()).toBe('en');
  });
});

describe('the language store', () => {
  afterEach(() => {
    useLangStore.getState().setLang('en');
    localStorage.clear();
  });

  it('remembers the choice and sets the page language', () => {
    useLangStore.getState().setLang('nl');

    expect(useLangStore.getState().lang).toBe('nl');
    expect(localStorage.getItem('lang')).toBe('nl');
    expect(document.documentElement.lang).toBe('nl');
  });
});

describe('translate', () => {
  it('fills in placeholders', () => {
    expect(translate('en', 'reg.stepOf', { step: 2, total: 3, title: 'About you' })).toBe(
      'Step 2 of 3: About you',
    );
    expect(translate('nl', 'reg.stepOf', { step: 2, total: 3, title: 'Over jou' })).toBe(
      'Stap 2 van 3: Over jou',
    );
  });

  it('leaves an unknown placeholder visible instead of hiding it', () => {
    expect(translate('en', 'reg.dobHelp')).toBe('You must be {age} or older');
  });
});

describe('labelFor', () => {
  const t: TFunction = (key, vars) => translate('nl', key, vars);

  it('translates a known value and shows an unknown one as it is', () => {
    expect(labelFor(t, 'pos', 'Striker')).toBe('Spits');
    expect(labelFor(t, 'pos', 'Sweeper')).toBe('Sweeper');
    expect(labelFor(t, 'status', 'APPROVED')).toBe('GOEDGEKEURD');
  });
});

describe('translateError', () => {
  const t: TFunction = (key, vars) => translate('nl', key, vars);

  it('translates the messages a visitor can realistically get', () => {
    expect(translateError(new Error('Invalid credentials'), t)).toBe(
      'Onjuist e-mailadres of wachtwoord',
    );
    expect(translateError(new Error('Incorrect password'), t)).toBe('Onjuist wachtwoord');
    expect(translateError(new Error('ThrottlerException: Too Many Requests'), t)).toBe(
      'Te veel pogingen. Probeer het over een minuut opnieuw.',
    );
  });

  it('shows any other message as it came, and has a fallback for no message', () => {
    expect(translateError(new Error('email must be an email'), t)).toBe('email must be an email');
    expect(translateError('not an error object', t)).toBe('Er ging iets mis');
  });
});
