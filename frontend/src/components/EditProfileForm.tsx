import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  AlertIcon,
  Avatar,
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
import { resizeImageToDataUrl } from '../lib/avatar';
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

function validate(f: FormState): Errors {
  const e: Errors = {};
  if (!f.fullName.trim()) e.fullName = 'Enter your full name';
  if (!f.nationality.trim()) e.nationality = 'Enter your nationality';
  if (!f.mainPosition) e.mainPosition = 'Choose your main position';
  if (!f.clubName.trim()) e.clubName = 'Enter your club (or "Without a club")';

  const filledVideos = f.videos.filter((v) => v.url.trim());
  if (filledVideos.length === 0) e.videos = 'Keep at least one highlight video';
  else if (filledVideos.some((v) => !isHttpUrl(v.url.trim())))
    e.videos = 'Video links must start with https://';

  if (f.height.trim() && !inRange(f.height, 100, 250)) e.height = 'Between 100 and 250 cm';
  if (f.weight.trim() && !inRange(f.weight, 30, 200)) e.weight = 'Between 30 and 200 kg';

  for (const key of ['appearances', 'goals', 'assists'] as const) {
    if (f[key].trim() && !inRange(f[key], 0, 2000)) e.stats = 'Stats must be whole numbers from 0 to 2000';
  }
  for (const key of ['instagram', 'transfermarkt', 'website'] as const) {
    if (f[key].trim() && !isHttpUrl(f[key].trim())) e[key] = 'Enter a link starting with https://';
  }
  if (f.previousClubs.some((c) => !c.name.trim() || !c.from.trim() || !c.to.trim()))
    e.previousClubs = 'Each previous club needs a name, a start and an end';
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

  const onPickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be picked again later
    if (!file) return;
    try {
      set('avatarUrl', await resizeImageToDataUrl(file));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        avatarUrl: err instanceof Error ? err.message : 'Could not use that image',
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(form);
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
            Basics
          </Heading>
          {input('Full name', 'fullName')}
          {input('Nationality', 'nationality')}
          <FormControl isInvalid={!!errors.avatarUrl}>
            <FormLabel>Profile photo (optional)</FormLabel>
            <HStack spacing={4}>
              <Avatar size="xl" name={form.fullName} src={form.avatarUrl || undefined} />
              <VStack align="flex-start" spacing={2}>
                <Button as="label" htmlFor="avatar-upload" variant="outline" cursor="pointer">
                  {form.avatarUrl ? 'Change photo' : 'Choose photo'}
                </Button>
                <Input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  display="none"
                  aria-label="Upload photo"
                  onChange={onPickPhoto}
                />
                {form.avatarUrl && (
                  <Button size="sm" variant="ghost" onClick={() => set('avatarUrl', '')}>
                    Remove photo
                  </Button>
                )}
              </VStack>
            </HStack>
            <FormErrorMessage>{errors.avatarUrl}</FormErrorMessage>
          </FormControl>
          {input('Phone (optional)', 'phone', { type: 'tel' })}
        </VStack>

        <VStack align="stretch" spacing={4}>
          <Heading as="h3" size="sm">
            Playing profile
          </Heading>
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
            <FormControl isInvalid={!!errors.mainPosition}>
              <FormLabel>Main position</FormLabel>
              <Select placeholder="Choose…" value={form.mainPosition} onChange={text('mainPosition')}>
                {POSITIONS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
              <FormErrorMessage>{errors.mainPosition}</FormErrorMessage>
            </FormControl>
            <FormControl>
              <FormLabel>Second position (optional)</FormLabel>
              <Select placeholder="None" value={form.secondPosition} onChange={text('secondPosition')}>
                {POSITIONS.filter((p) => p !== form.mainPosition).map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
            </FormControl>
          </SimpleGrid>
          <FormControl as="fieldset">
            <FormLabel as="legend">Preferred foot</FormLabel>
            <RadioGroup value={form.preferredFoot} onChange={(v) => set('preferredFoot', v as PreferredFoot)}>
              <HStack spacing={5}>
                <Radio value="LEFT">Left</Radio>
                <Radio value="RIGHT">Right</Radio>
                <Radio value="BOTH">Both</Radio>
              </HStack>
            </RadioGroup>
          </FormControl>
          <SimpleGrid columns={2} spacing={4}>
            {input('Height (cm)', 'height', { type: 'number', inputMode: 'numeric' })}
            {input('Weight (kg)', 'weight', { type: 'number', inputMode: 'numeric' })}
          </SimpleGrid>
          <Checkbox
            isChecked={form.isAvailableForTransfer}
            onChange={(e) => set('isAvailableForTransfer', e.target.checked)}
          >
            I'm available for transfer
          </Checkbox>
        </VStack>

        <VStack align="stretch" spacing={4}>
          <Heading as="h3" size="sm">
            Current club
          </Heading>
          {input('Club', 'clubName')}
          <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
            {input('League (optional)', 'clubLeague')}
            {input('Country (optional)', 'clubCountry')}
            {input('Since (optional)', 'clubSince', { placeholder: 'e.g. 2023' })}
          </SimpleGrid>
        </VStack>

        <FormControl isInvalid={!!errors.previousClubs}>
          <Heading as="h3" size="sm" mb={3}>
            Previous clubs
          </Heading>
          <VStack align="stretch" spacing={3}>
            {form.previousClubs.map((c, i) => (
              <SimpleGrid key={i} columns={{ base: 1, md: 4 }} spacing={2}>
                <Input
                  aria-label={`Previous club ${i + 1} name`}
                  placeholder="Club"
                  value={c.name}
                  onChange={(e) =>
                    set('previousClubs', form.previousClubs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))
                  }
                />
                <Input
                  aria-label={`Previous club ${i + 1} from`}
                  placeholder="From (e.g. 2019)"
                  value={c.from}
                  onChange={(e) =>
                    set('previousClubs', form.previousClubs.map((x, j) => (j === i ? { ...x, from: e.target.value } : x)))
                  }
                />
                <Input
                  aria-label={`Previous club ${i + 1} to`}
                  placeholder="To (e.g. 2022)"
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
                  Remove
                </Button>
              </SimpleGrid>
            ))}
            <Button
              variant="outline"
              alignSelf="flex-start"
              onClick={() => set('previousClubs', [...form.previousClubs, { name: '', from: '', to: '' }])}
            >
              Add a previous club
            </Button>
          </VStack>
          <FormErrorMessage>{errors.previousClubs}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.stats}>
          <Heading as="h3" size="sm" mb={3}>
            Career stats
          </Heading>
          <SimpleGrid columns={3} spacing={4}>
            {input('Appearances', 'appearances', { type: 'number', inputMode: 'numeric' })}
            {input('Goals', 'goals', { type: 'number', inputMode: 'numeric' })}
            {input('Assists', 'assists', { type: 'number', inputMode: 'numeric' })}
          </SimpleGrid>
          <FormErrorMessage>{errors.stats}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.videos}>
          <Heading as="h3" size="sm" mb={3}>
            Highlight videos
          </Heading>
          <VStack align="stretch" spacing={3}>
            {form.videos.map((v, i) => (
              <SimpleGrid key={i} columns={{ base: 1, md: 3 }} spacing={2}>
                <Input
                  aria-label={`Video ${i + 1} link`}
                  placeholder="https://"
                  value={v.url}
                  onChange={(e) =>
                    set('videos', form.videos.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))
                  }
                />
                <Input
                  aria-label={`Video ${i + 1} title`}
                  placeholder="Title (optional)"
                  value={v.title}
                  onChange={(e) =>
                    set('videos', form.videos.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))
                  }
                />
                {form.videos.length > 1 && (
                  <Button
                    variant="outline"
                    colorScheme="red"
                    onClick={() => set('videos', form.videos.filter((_, j) => j !== i))}
                  >
                    Remove
                  </Button>
                )}
              </SimpleGrid>
            ))}
            {form.videos.length < 5 && (
              <Button
                variant="outline"
                alignSelf="flex-start"
                onClick={() => set('videos', [...form.videos, { title: '', url: '' }])}
              >
                Add a video
              </Button>
            )}
          </VStack>
          <FormErrorMessage>{errors.videos}</FormErrorMessage>
        </FormControl>

        <VStack align="stretch" spacing={4}>
          <Heading as="h3" size="sm">
            About you
          </Heading>
          <FormControl>
            <FormLabel>Bio (optional)</FormLabel>
            <Textarea rows={4} maxLength={1000} value={form.bio} onChange={text('bio')} />
          </FormControl>
          {input('Instagram (optional)', 'instagram', { placeholder: 'https://' })}
          {input('Transfermarkt (optional)', 'transfermarkt', { placeholder: 'https://' })}
          {input('Website (optional)', 'website', { placeholder: 'https://' })}
        </VStack>

        {save.isError && (
          <Alert status="error" borderRadius="md">
            <AlertIcon />
            {save.error instanceof Error ? save.error.message : 'Could not save your changes'}
          </Alert>
        )}

        <HStack spacing={3}>
          <Button type="submit" size="lg" isLoading={save.isPending} loadingText="Saving…">
            Save changes
          </Button>
          <Button variant="outline" size="lg" onClick={onCancel}>
            Cancel
          </Button>
        </HStack>
      </VStack>
    </Box>
  );
}
