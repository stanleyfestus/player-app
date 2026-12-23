import { Button, ButtonGroup } from '@chakra-ui/react';
import { useLangStore, useT, type Lang } from '../i18n';

const OPTIONS: Array<{ lang: Lang; label: string; name: string }> = [
  { lang: 'nl', label: 'NL', name: 'Nederlands' },
  { lang: 'en', label: 'EN', name: 'English' },
];

// The NL | EN switch in the nav bar. The current language is filled in; the
// other one is an outline. Each button is named in its own language for
// screen readers, so it can be found even by someone who cannot read the
// page's current language.
export default function LanguageSwitch() {
  const lang = useLangStore((s) => s.lang);
  const setLang = useLangStore((s) => s.setLang);
  const { t } = useT();

  return (
    // translate="no" stops the browser's automatic page translation from
    // changing the labels: on a Dutch page, Chrome turns "EN" (Dutch for
    // "and") into "AND".
    <ButtonGroup isAttached size="xs" role="group" aria-label={t('nav.language')} translate="no">
      {OPTIONS.map((o) => {
        const active = o.lang === lang;
        return (
          <Button
            key={o.lang}
            onClick={() => setLang(o.lang)}
            aria-pressed={active}
            aria-label={o.name}
            fontFamily="mono"
            variant={active ? 'solid' : 'outline'}
            color={active ? undefined : 'fg.main'}
            borderColor="fg.muted"
            _hover={active ? undefined : { bg: 'bg.alt' }}
          >
            {o.label}
          </Button>
        );
      })}
    </ButtonGroup>
  );
}
