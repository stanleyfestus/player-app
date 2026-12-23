import type { ReactNode } from 'react';
import {
  Avatar,
  Badge,
  Box,
  Flex,
  Heading,
  Link,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react';
import type { Player } from '../types';
import { ageFrom } from '../lib/player';
import { formatDate, labelFor, positionLabel, useT } from '../i18n';

// Every key the view below knows how to lay out. Anything ELSE that shows up
// on a player object (a field the backend adds later) is not lost: it's
// listed generically under "Other information" at the bottom, so new data
// is visible to admins immediately, before anyone designs a proper spot
// for it.
const KNOWN_KEYS = new Set([
  'id',
  'email',
  'fullName',
  'status',
  'avatarUrl',
  'phone',
  'nationality',
  'dateOfBirth',
  'height',
  'weight',
  'positions',
  'preferredFoot',
  'currentClub',
  'previousClubs',
  'careerStats',
  'bio',
  'videos',
  'socialLinks',
  'isAvailableForTransfer',
  'createdAt',
  'updatedAt',
]);

const STATUS_COLOR: Record<string, string> = {
  PENDING: 'yellow',
  APPROVED: 'green',
  REJECTED: 'red',
};

// "someFieldName" -> "Some field name"
function humanize(key: string) {
  const spaced = key.replace(/([A-Z])/g, ' $1').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box>
      <Heading as="h4" size="xs" textTransform="uppercase" color="fg.muted" mb={2}>
        {title}
      </Heading>
      {children}
    </Box>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Box>
      <Text fontSize="xs" color="fg.muted">
        {label}
      </Text>
      <Text fontWeight="medium">{value}</Text>
    </Box>
  );
}

// Read-only full CV of a player. Used by the admin Directory (every
// player) and by a player's own My Profile page. Optional fields only
// render when the player has filled them in.
export default function PlayerProfileView({ player }: { player: Player }) {
  const { t, lang } = useT();
  const extras = Object.entries(player).filter(([key]) => !KNOWN_KEYS.has(key));
  const links = Object.entries(player.socialLinks ?? {}).filter(([, url]) => !!url);
  // Every player has stats; players who haven't entered any show zeros.
  const stats = player.careerStats ?? { appearances: 0, goals: 0, assists: 0 };

  return (
    <VStack align="stretch" spacing={5}>
      <Flex gap={4} align="center">
        <Avatar size="xl" name={player.fullName} src={player.avatarUrl} />
        <Box>
        <Heading as="h3" size="md">
          {player.fullName}{' '}
          <Badge colorScheme={STATUS_COLOR[player.status] ?? 'gray'} verticalAlign="middle">
            {labelFor(t, 'status', player.status)}
          </Badge>
          {player.isAvailableForTransfer && (
            <Badge colorScheme="blue" ml={2} verticalAlign="middle">
              {t('pv.available')}
            </Badge>
          )}
        </Heading>
        <Text color="fg.muted">
          {player.positions.map((p) => positionLabel(t, p)).join(', ')} ·{' '}
          {t('pv.yrs', { age: ageFrom(player.dateOfBirth) })} ·{' '}
          {player.nationality}
        </Text>
        </Box>
      </Flex>

      <Section title={t('pv.details')}>
        <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3}>
          <Field label={t('pv.dob')} value={formatDate(lang, player.dateOfBirth)} />
          <Field
            label={t('pv.foot')}
            value={labelFor(t, 'foot', player.preferredFoot).toLowerCase()}
          />
          <Field label={t('pv.height')} value={player.height ? `${player.height} cm` : '—'} />
          <Field label={t('pv.weight')} value={player.weight ? `${player.weight} kg` : '—'} />
        </SimpleGrid>
      </Section>

      <Section title={t('pv.club')}>
        <Text>
          <strong>
            {player.currentClub.name === 'Without a club'
              ? t('club.none')
              : player.currentClub.name}
          </strong>
          {[player.currentClub.league, player.currentClub.country]
            .filter(Boolean)
            .join(', ') && (
            <> — {[player.currentClub.league, player.currentClub.country].filter(Boolean).join(', ')}</>
          )}
          {player.currentClub.since && (
            <> {t('pv.since', { since: player.currentClub.since })}</>
          )}
        </Text>
        {player.previousClubs && player.previousClubs.length > 0 && (
          <VStack align="stretch" spacing={0} mt={2}>
            {player.previousClubs.map((c, i) => (
              <Text key={i} fontSize="sm" color="fg.muted">
                {c.name} ({c.from} – {c.to})
              </Text>
            ))}
          </VStack>
        )}
      </Section>

      <Section title={t('pv.stats')}>
        <SimpleGrid columns={3} spacing={3}>
          <Field label={t('pv.appearances')} value={stats.appearances} />
          <Field label={t('pv.goals')} value={stats.goals} />
          <Field label={t('pv.assists')} value={stats.assists} />
        </SimpleGrid>
      </Section>

      {player.bio && (
        <Section title={t('pv.about')}>
          <Text>{player.bio}</Text>
        </Section>
      )}

      {/* Videos are optional, so the section only appears when there are some. */}
      {player.videos.length > 0 && (
        <Section title={t('pv.videos')}>
          <VStack align="stretch" spacing={1}>
            {player.videos.map((v, i) => (
              <Link key={v.url} href={v.url} isExternal color="accent">
                {v.title || t('pv.videoN', { n: i + 1 })}
              </Link>
            ))}
          </VStack>
        </Section>
      )}

      {links.length > 0 && (
        <Section title={t('pv.links')}>
          <VStack align="stretch" spacing={1}>
            {links.map(([name, url]) => (
              <Link key={name} href={url} isExternal color="accent">
                {humanize(name)}
              </Link>
            ))}
          </VStack>
        </Section>
      )}

      <Section title={t('pv.contact')}>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
          <Field label={t('common.email')} value={player.email} />
          <Field label={t('pv.phone')} value={player.phone || '—'} />
        </SimpleGrid>
      </Section>

      {extras.length > 0 && (
        <Section title={t('pv.other')}>
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
            {extras.map(([key, value]) => (
              <Field key={key} label={humanize(key)} value={formatValue(value)} />
            ))}
          </SimpleGrid>
        </Section>
      )}

      <Text fontSize="xs" color="fg.muted">
        {t('pv.registered', { date: formatDate(lang, player.createdAt) })}
      </Text>
    </VStack>
  );
}
