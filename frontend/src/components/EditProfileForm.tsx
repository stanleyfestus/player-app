import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Checkbox,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Heading,
  HStack,
  Input,
  Radio,
  RadioGroup,
  Select,
  SimpleGrid,
  Textarea,
  VStack,
} from '@chakra-ui/react';
import { api } from '../api';
import { POSITIONS } from '../lib/player';
import AvatarPicker from './AvatarPicker';
import { positionLabel, translateError, useT, type TFunction } from '../i18n';
import type { Player, PreferredFoot, UpdatePlayerInput } from '../types';

type PrevClub = { name: string; from: string; to: string };
type VideoRow = { title: string; url: string };

// Everything is held as strings while typing (that's what inputs give us);
// buildPayload() below turns it into the shape the API expects.
type FormState = {
  fullName: string;
  nationality: string;
  mainPosition: string;
  secondPosition: string;
  preferredFoot: PreferredFoot;
  clubName: string;
  clubLeague: string;
  clubCountry: string;
  clubSince: string;
  videos: VideoRow[];
  avatarUrl: string;
  phone: string;
  height: string;
  weight: string;
  bio: string;
  previousClubs: PrevClub[];
  appearances: string;
  goals: string;
  assists: string;
  instagram: string;
  transfermarkt: string;
  website: string;
  isAvailableForTransfer: boolean;
};

type Errors = Record<string, string>;

function fromPlayer(p: Player): FormState {
  return {
    fullName: p.fullName,
    nationality: p.nationality,
    mainPosition: p.positions[0] ?? '',
    secondPosition: p.positions[1] ?? '',
    preferredFoot: p.preferredFoot,
    clubName: p.currentClub.name,
    clubLeague: p.currentClub.league ?? '',
    clubCountry: p.currentClub.country ?? '',
    clubSince: p.currentClub.since ?? '',
    videos: p.videos.map((v) => ({ title: v.title ?? '', url: v.url })),
    avatarUrl: p.avatarUrl ?? '',
    phone: p.phone ?? '',
    height: p.height?.toString() ?? '',
    weight: p.weight?.toString() ?? '',
    bio: p.bio ?? '',
    previousClubs: p.previousClubs ?? [],
    appearances: p.careerStats?.appearances.toString() ?? '0',
    goals: p.careerStats?.goals.toString() ?? '0',
    assists: p.careerStats?.assists.toString() ?? '0',
    instagram: p.socialLinks?.instagram ?? '',
    transfermarkt: p.socialLinks?.transfermarkt ?? '',
    website: p.socialLinks?.website ?? '',
    isAvailableForTransfer: p.isAvailableForTransfer ?? false,
  };
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function inRange(value: string, min: number, max: number) {
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max;
}

function validate(f: FormState, t: TFunction): Errors {
  const e: Errors = {};
  if (!f.fullName.trim()) e.fullName = t('reg.errName');
  if (!f.nationality.trim()) e.nationality = t('reg.errNationality');
  if (!f.mainPosition) e.mainPosition = t('reg.errPosition');
  if (!f.clubName.trim()) e.clubName = t('edit.errClub');

  // Highlight videos are optional; only the ones filled in are checked.
  if (f.videos.filter((v) => v.url.trim()).some((v) => !isHttpUrl(v.url.trim())))
    e.videos = t('edit.errVideos');

  if (f.height.trim() && !inRange(f.height, 100, 250)) e.height = t('edit.errHeight');
  if (f.weight.trim() && !inRange(f.weight, 30, 200)) e.weight = t('edit.errWeight');

  for (const key of ['appearances', 'goals', 'assists'] as const) {
    if (f[key].trim() && !inRange(f[key], 0, 2000)) e.stats = t('edit.errStats');
  }
  for (const key of ['instagram', 'transfermarkt', 'website'] as const) {
    if (f[key].trim() && !isHttpUrl(f[key].trim())) e[key] = t('reg.errLink');
  }
  if (f.previousClubs.some((c) => !c.name.trim() || !c.from.trim() || !c.to.trim()))
    e.previousClubs = t('edit.errPrev');
  return e;
}

// Empty text becomes null, which tells the API "clear this field".
const orNull = (s: string) => (s.trim() ? s.trim() : null);
const numOrNull = (s: string) => (s.trim() ? Number(s) : null);

function buildPayload(f: FormState): UpdatePlayerInput {
  const links = {
    ...(f.instagram.trim() && { instagram: f.instagram.trim() }),
    ...(f.transfermarkt.trim() && { transfermarkt: f.transfermarkt.trim() }),
    ...(f.website.trim() && { website: f.website.trim() }),
  };
  return {
    fullName: f.fullName.trim(),
    nationality: f.nationality.trim(),
    positions: [f.mainPosition, f.secondPosition].filter(Boolean),
    preferredFoot: f.preferredFoot,
    currentClub: {
      name: f.clubName.trim(),
      ...(f.clubLeague.trim() && { league: f.clubLeague.trim() }),
      ...(f.clubCountry.trim() && { country: f.clubCountry.trim() }),
      ...(f.clubSince.trim() && { since: f.clubSince.trim() }),
    },
    videos: f.videos
      .filter((v) => v.url.trim())
      .map((v) => ({ url: v.url.trim(), ...(v.title.trim() && { title: v.title.trim() }) })),
    avatarUrl: orNull(f.avatarUrl),
    phone: orNull(f.phone),
    height: numOrNull(f.height),
    weight: numOrNull(f.weight),
    bio: orNull(f.bio),
    previousClubs: f.previousClubs.map((c) => ({
      name: c.name.trim(),
      from: c.from.trim(),
      to: c.to.trim(),
    })),
    // Stats always exist; an empty box simply counts as 0.
    careerStats: {
      appearances: Number(f.appearances || 0),
      goals: Number(f.goals || 0),
      assists: Number(f.assists || 0),
    },
    socialLinks: Object.keys(links).length ? links : null,
    isAvailableForTransfer: f.isAvailableForTransfer,
  };
}

export default function EditProfileForm({
  player,
  onCancel,
  onSaved,
}: {
  player: Player;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const { t } = useT();
  const [form, setForm] = useState<FormState>(() => fromPlayer(player));
  const [errors, setErrors] = useState<Errors>({});

  const save = useMutation({
    mutationFn: (data: UpdatePlayerInput) => api.updateMyProfile(data),
    onSuccess: () => {
      // Tell the cache "my-profile is stale" so the view refetches it.
      queryClient.invalidateQueries({ queryKey: ['my-profile'] });
      onSaved();
    },
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => {
      const { [key]: _removed, ...rest } = e;
      return rest;
    });
  };

  const text =
    (key: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      set(key, e.target.value as never);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(form, t);
    setErrors(found);
    if (Object.keys(found).length === 0) save.mutate(buildPayload(form));
  };

  const input = (label: string, key: keyof FormState, props: Record<string, unknown> = {}) => (
    <FormControl isInvalid={!!errors[key]}>
      <FormLabel>{label}</FormLabel>
      <Input value={form[key] as string} onChange={text(key)} {...props} />
      <FormErrorMessage>{errors[key]}</FormErrorMessage>
    </FormControl>
  );

  return (
    <Box as="form" onSubmit={handleSubmit} noValidate>
      <VStack align="stretch" spacing={8}>
        <VStack align="stretch" spacing={4}>
          <Heading as="h3" size="sm">
            {t('edit.basics')}
          </Heading>
          {input(t('reg.fullName'), 'fullName')}
          {input(t('reg.nationality'), 'nationality')}
          <AvatarPicker
            name={form.fullName}
            value={form.avatarUrl}
            onChange={(v) => set('avatarUrl', v)}
          />
          {input(t('edit.phone'), 'phone', { type: 'tel' })}
        </VStack>

        <VStack align="stretch" spacing={4}>
          <Heading as="h3" size="sm">
            {t('edit.playing')}
          </Heading>
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
            <FormControl isInvalid={!!errors.mainPosition}>
              <FormLabel>{t('reg.mainPosition')}</FormLabel>
              <Select
                placeholder={t('reg.choose')}
                value={form.mainPosition}
                onChange={text('mainPosition')}
              >
                {POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {positionLabel(t, p)}
                  </option>
                ))}
              </Select>
              <FormErrorMessage>{errors.mainPosition}</FormErrorMessage>
            </FormControl>
            <FormControl>
              <FormLabel>{t('reg.secondPosition')}</FormLabel>
              <Select
                placeholder={t('reg.none')}
                value={form.secondPosition}
                onChange={text('secondPosition')}
              >
                {POSITIONS.filter((p) => p !== form.mainPosition).map((p) => (
                  <option key={p} value={p}>
                    {positionLabel(t, p)}
                  </option>
                ))}
              </Select>
            </FormControl>
          </SimpleGrid>
          <FormControl as="fieldset">
            <FormLabel as="legend">{t('reg.foot')}</FormLabel>
            <RadioGroup value={form.preferredFoot} onChange={(v) => set('preferredFoot', v as PreferredFoot)}>
              <HStack spacing={5}>
                <Radio value="LEFT">{t('foot.LEFT')}</Radio>
                <Radio value="RIGHT">{t('foot.RIGHT')}</Radio>
                <Radio value="BOTH">{t('foot.BOTH')}</Radio>
              </HStack>
            </RadioGroup>
          </FormControl>
          <SimpleGrid columns={2} spacing={4}>
            {input(t('edit.height'), 'height', { type: 'number', inputMode: 'numeric' })}
            {input(t('edit.weight'), 'weight', { type: 'number', inputMode: 'numeric' })}
          </SimpleGrid>
          <Checkbox
            isChecked={form.isAvailableForTransfer}
            onChange={(e) => set('isAvailableForTransfer', e.target.checked)}
          >
            {t('edit.available')}
          </Checkbox>
        </VStack>

        <VStack align="stretch" spacing={4}>
          <Heading as="h3" size="sm">
            {t('edit.currentClub')}
          </Heading>
          {input(t('edit.club'), 'clubName')}
          <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
            {input(t('edit.league'), 'clubLeague')}
            {input(t('edit.country'), 'clubCountry')}
            {input(t('edit.since'), 'clubSince', { placeholder: t('edit.sincePlaceholder') })}
          </SimpleGrid>
        </VStack>

        <FormControl isInvalid={!!errors.previousClubs}>
          <Heading as="h3" size="sm" mb={3}>
            {t('edit.prevClubs')}
          </Heading>
          <VStack align="stretch" spacing={3}>
            {form.previousClubs.map((c, i) => (
              <SimpleGrid key={i} columns={{ base: 1, md: 4 }} spacing={2}>
                <Input
                  aria-label={t('edit.prevNameAria', { n: i + 1 })}
                  placeholder={t('edit.prevName')}
                  value={c.name}
                  onChange={(e) =>
                    set('previousClubs', form.previousClubs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))
                  }
                />
                <Input
                  aria-label={t('edit.prevFromAria', { n: i + 1 })}
                  placeholder={t('edit.prevFrom')}
                  value={c.from}
                  onChange={(e) =>
                    set('previousClubs', form.previousClubs.map((x, j) => (j === i ? { ...x, from: e.target.value } : x)))
                  }
                />
                <Input
                  aria-label={t('edit.prevToAria', { n: i + 1 })}
                  placeholder={t('edit.prevTo')}
                  value={c.to}
                  onChange={(e) =>
                    set('previousClubs', form.previousClubs.map((x, j) => (j === i ? { ...x, to: e.target.value } : x)))
                  }
                />
                <Button
                  variant="outline"
                  colorScheme="red"
                  onClick={() => set('previousClubs', form.previousClubs.filter((_, j) => j !== i))}
                >
                  {t('common.remove')}
                </Button>
              </SimpleGrid>
            ))}
            <Button
              variant="outline"
              alignSelf="flex-start"
              onClick={() => set('previousClubs', [...form.previousClubs, { name: '', from: '', to: '' }])}
            >
              {t('edit.addPrev')}
            </Button>
          </VStack>
          <FormErrorMessage>{errors.previousClubs}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.stats}>
          <Heading as="h3" size="sm" mb={3}>
            {t('pv.stats')}
          </Heading>
          <SimpleGrid columns={3} spacing={4}>
            {input(t('pv.appearances'), 'appearances', { type: 'number', inputMode: 'numeric' })}
            {input(t('pv.goals'), 'goals', { type: 'number', inputMode: 'numeric' })}
            {input(t('pv.assists'), 'assists', { type: 'number', inputMode: 'numeric' })}
          </SimpleGrid>
          <FormErrorMessage>{errors.stats}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.videos}>
          <Heading as="h3" size="sm" mb={3}>
            {t('edit.videos')}
          </Heading>
          <VStack align="stretch" spacing={3}>
            {form.videos.map((v, i) => (
              <SimpleGrid key={i} columns={{ base: 1, md: 3 }} spacing={2}>
                <Input
                  aria-label={t('edit.videoLink', { n: i + 1 })}
                  placeholder="https://"
                  value={v.url}
                  onChange={(e) =>
                    set('videos', form.videos.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))
                  }
                />
                <Input
                  aria-label={t('edit.videoTitle', { n: i + 1 })}
                  placeholder={t('edit.titleOptional')}
                  value={v.title}
                  onChange={(e) =>
                    set('videos', form.videos.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))
                  }
                />
                <Button
                  variant="outline"
                  colorScheme="red"
                  onClick={() => set('videos', form.videos.filter((_, j) => j !== i))}
                >
                  {t('common.remove')}
                </Button>
              </SimpleGrid>
            ))}
            {form.videos.length < 5 && (
              <Button
                variant="outline"
                alignSelf="flex-start"
                onClick={() => set('videos', [...form.videos, { title: '', url: '' }])}
              >
                {t('edit.addVideo')}
              </Button>
            )}
          </VStack>
          <FormErrorMessage>{errors.videos}</FormErrorMessage>
        </FormControl>

        <VStack align="stretch" spacing={4}>
          <Heading as="h3" size="sm">
            {t('edit.aboutYou')}
          </Heading>
          <FormControl>
            <FormLabel>{t('edit.bio')}</FormLabel>
            <Textarea rows={4} maxLength={1000} value={form.bio} onChange={text('bio')} />
          </FormControl>
          {input(t('edit.instagram'), 'instagram', { placeholder: 'https://' })}
          {input(t('edit.transfermarkt'), 'transfermarkt', { placeholder: 'https://' })}
          {input(t('edit.website'), 'website', { placeholder: 'https://' })}
        </VStack>

        {save.isError && (
          <Alert status="error" borderRadius="md">
            <AlertIcon />
            {save.error instanceof Error ? translateError(save.error, t) : t('edit.saveError')}
          </Alert>
        )}

        <HStack spacing={3}>
          <Button type="submit" size="lg" isLoading={save.isPending} loadingText={t('edit.saving')}>
            {t('edit.save')}
          </Button>
          <Button variant="outline" size="lg" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </HStack>
      </VStack>
    </Box>
  );
}
