import type { ReactNode } from 'react';
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Box,
  Heading,
  Link,
  ListItem,
  Text,
  UnorderedList,
  VStack,
} from '@chakra-ui/react';
import {
  AGENCY_LEGAL_DETAILS,
  AGENCY_NAME,
  CONTACT_EMAIL,
  PRIVACY_IS_DRAFT,
  PRIVACY_LAST_UPDATED,
} from '../config/site';
import { useT, type Lang, type TKey } from '../i18n';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box as="section">
      <Heading as="h2" size="md" mb={3} color="accent">
        {title}
      </Heading>
      <VStack align="stretch" spacing={3}>
        {children}
      </VStack>
    </Box>
  );
}

// "2026-12-22" -> "22 December 2026" / "22 december 2026".
function longDate(lang: Lang, iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString(lang === 'nl' ? 'nl-NL' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// The privacy policy. The text below is written from what this app really
// does (its database fields, its hosting, what it stores in the browser).
// If the app changes, for example a new field or a new service, update the
// matching section here too, in BOTH languages (i18n/en.ts and i18n/nl.ts).
export default function PrivacyPage() {
  const { t, tn, lang } = useT();

  // Paragraphs and list items are looked up by key ("privacy.s3.li2" ...).
  const p = (key: TKey) => <Text>{t(key)}</Text>;
  const items = (...keys: TKey[]) => (
    <UnorderedList spacing={1} pl={2}>
      {keys.map((key) => (
        <ListItem key={key}>{t(key)}</ListItem>
      ))}
    </UnorderedList>
  );
  const emailLink = (
    <Link href={`mailto:${CONTACT_EMAIL}`} color="accent">
      {CONTACT_EMAIL}
    </Link>
  );

  return (
    <Box>
      <Heading as="h1" size="xl" mb={2}>
        {t('privacy.title')}
      </Heading>
      <Text color="fg.muted" mb={6}>
        {t('privacy.updated', { date: longDate(lang, PRIVACY_LAST_UPDATED) })}
      </Text>

      {PRIVACY_IS_DRAFT && (
        <Alert status="warning" borderRadius="md" mb={6}>
          <AlertIcon />
          <AlertDescription>{t('privacy.draft')}</AlertDescription>
        </Alert>
      )}

      <VStack align="stretch" spacing={8}>
        <Section title={t('privacy.s1.title')}>
          <Text>{t('privacy.s1.p1', { agency: AGENCY_NAME })}</Text>
          {AGENCY_LEGAL_DETAILS && <Text>{AGENCY_LEGAL_DETAILS}</Text>}
          <Text>{tn('privacy.s1.p2', { email: emailLink })}</Text>
        </Section>

        <Section title={t('privacy.s2.title')}>
          {p('privacy.s2.intro')}
          {items('privacy.s2.li1', 'privacy.s2.li2', 'privacy.s2.li3', 'privacy.s2.li4')}
          {p('privacy.s2.p1')}
          {p('privacy.s2.p2')}
        </Section>

        <Section title={t('privacy.s3.title')}>
          {items('privacy.s3.li1', 'privacy.s3.li2', 'privacy.s3.li3')}
          {p('privacy.s3.p1')}
        </Section>

        <Section title={t('privacy.s4.title')}>
          {items('privacy.s4.li1', 'privacy.s4.li2', 'privacy.s4.li3')}
        </Section>

        <Section title={t('privacy.s5.title')}>{p('privacy.s5.p1')}</Section>

        <Section title={t('privacy.s6.title')}>{p('privacy.s6.p1')}</Section>

        <Section title={t('privacy.s7.title')}>
          {p('privacy.s7.p1')}
          {p('privacy.s7.p2')}
        </Section>

        <Section title={t('privacy.s8.title')}>
          {p('privacy.s8.intro')}
          {items(
            'privacy.s8.li1',
            'privacy.s8.li2',
            'privacy.s8.li3',
            'privacy.s8.li4',
            'privacy.s8.li5',
            'privacy.s8.li6',
          )}
          <Text>{tn('privacy.s8.p1', { email: emailLink })}</Text>
        </Section>

        <Section title={t('privacy.s9.title')}>{p('privacy.s9.p1')}</Section>

        <Section title={t('privacy.s10.title')}>{p('privacy.s10.p1')}</Section>

        <Section title={t('privacy.s11.title')}>{p('privacy.s11.p1')}</Section>
      </VStack>
    </Box>
  );
}
