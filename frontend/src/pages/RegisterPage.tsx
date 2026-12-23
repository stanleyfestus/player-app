import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Checkbox,
  FormControl,
  FormErrorMessage,
  FormHelperText,
  FormLabel,
  Heading,
  HStack,
  Input,
  Link as ChakraLink,
  Progress,
  Radio,
  RadioGroup,
  Select,
  Text,
  VStack,
} from '@chakra-ui/react';
import { api } from '../api';
import AvatarPicker from '../components/AvatarPicker';
import PasswordInput from '../components/PasswordInput';
import { isAdult, MINIMUM_AGE, POSITIONS } from '../lib/player';
import { positionLabel, translateError, useT, type TFunction } from '../i18n';
import type { PreferredFoot } from '../types';

const TOTAL_STEPS = 3;
// Keys of the three step names (translated where they are shown).
const STEP_TITLE_KEYS = ['reg.step1', 'reg.step2', 'reg.step3'] as const;

type FormState = {
  fullName: string;
  email: string;
  password: string;
  dateOfBirth: string;
  nationality: string;
  mainPosition: string;
  secondPosition: string;
  preferredFoot: PreferredFoot | '';
  clubName: string;
  withoutClub: boolean;
  videoUrl: string; // optional
  avatarUrl: string; // optional; a small data URL made by AvatarPicker
  confirmAdult: boolean;
  // Only a tick-box on this form: "I have read the privacy policy". It is
  // checked here and is not sent to the server.
  acceptPrivacy: boolean;
};

type Errors = Partial<Record<keyof FormState, string>>;

const EMPTY: FormState = {
  fullName: '',
  email: '',
  password: '',
  dateOfBirth: '',
  nationality: '',
  mainPosition: '',
  secondPosition: '',
  preferredFoot: '',
  clubName: '',
  withoutClub: false,
  videoUrl: '',
  avatarUrl: '',
  confirmAdult: false,
  acceptPrivacy: false,
};

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

// Returns the errors for ONE step. The same function powers both layouts:
// on a phone it runs when you press Next, on a big screen it runs for all
// three steps at once when you press Submit.
function validateStep(step: number, f: FormState, t: TFunction): Errors {
  const e: Errors = {};
  if (step === 1) {
    if (!f.fullName.trim()) e.fullName = t('reg.errName');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = t('reg.errEmail');
    if (f.password.length < 8) e.password = t('reg.errPassword');
  }
  if (step === 2) {
    if (!f.dateOfBirth) e.dateOfBirth = t('reg.errDob');
    else if (!isAdult(f.dateOfBirth))
      e.dateOfBirth = t('reg.errAge', { age: MINIMUM_AGE });
    if (!f.nationality.trim()) e.nationality = t('reg.errNationality');
  }
  if (step === 3) {
    if (!f.mainPosition) e.mainPosition = t('reg.errPosition');
    if (!f.preferredFoot) e.preferredFoot = t('reg.errFoot');
    if (!f.withoutClub && !f.clubName.trim())
      e.clubName = t('reg.errClub');
    // The highlight link is optional; if one is typed it must be a real link.
    if (f.videoUrl.trim() && !isHttpUrl(f.videoUrl.trim()))
      e.videoUrl = t('reg.errLink');
    if (!f.confirmAdult)
      e.confirmAdult = t('reg.errConfirmAdult', { age: MINIMUM_AGE });
    if (!f.acceptPrivacy)
      e.acceptPrivacy = t('reg.errPrivacy');
  }
  return e;
}

export default function RegisterPage() {
  const { t, tn } = useT();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState(1); // only matters on small screens
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done'>('idle');
  const [serverError, setServerError] = useState('');

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    // Clear that field's error as soon as the player edits it.
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const onText =
    (key: keyof FormState) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      set(key, e.target.value as never);

  const goNext = () => {
    const stepErrors = validateStep(step, form, t);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length === 0) setStep(step + 1);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');

    const all: Errors = {
      ...validateStep(1, form, t),
      ...validateStep(2, form, t),
      ...validateStep(3, form, t),
    };
    setErrors(all);
    if (Object.keys(all).length > 0) {
      // On a phone, jump back to the first step that has a problem.
      for (let s = 1; s <= TOTAL_STEPS; s++) {
        if (Object.keys(validateStep(s, form, t)).length > 0) {
          setStep(s);
          break;
        }
      }
      return;
    }

    setStatus('submitting');
    try {
      await api.registerPlayer({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        dateOfBirth: form.dateOfBirth,
        nationality: form.nationality.trim(),
        positions: [form.mainPosition, form.secondPosition].filter(Boolean),
        preferredFoot: form.preferredFoot as PreferredFoot,
        currentClub: {
          name: form.withoutClub ? 'Without a club' : form.clubName.trim(),
        },
        // Both are optional, so they are only sent when filled in.
        ...(form.videoUrl.trim() && { videos: [{ url: form.videoUrl.trim() }] }),
        ...(form.avatarUrl && { avatarUrl: form.avatarUrl }),
        confirmAdult: form.confirmAdult,
      });
      setStatus('done');
    } catch (err) {
      setStatus('idle');
      setServerError(translateError(err, t));
    }
  };

  if (status === 'done') {
    return (
      <Box textAlign="center" py={8}>
        <Heading size="md" mb={3}>
          {t('reg.thanks')}
        </Heading>
        <Text>
          {tn('reg.pending', {
            link: (
              <ChakraLink as={RouterLink} to="/login" color="accent" fontWeight="bold">
                {t('reg.loginLink')}
              </ChakraLink>
            ),
          })}
        </Text>
      </Box>
    );
  }

  // Same wizard at every screen size: only the current step is shown. The
  // card is narrow and centered, so it reads well on a phone and on a
  // wide desktop screen alike.
  const section = (n: number) => ({
    display: step === n ? 'flex' : 'none',
  });

  return (
    <Box
      as="form"
      onSubmit={handleSubmit}
      noValidate
      maxW="520px"
      mx="auto"
      bg="bg.surface"
      border="1px solid"
      borderColor="line"
      borderRadius="xl"
      boxShadow="md"
      p={{ base: 5, md: 8 }}
    >
      <Heading as="h1" size="lg" mb={4}>
        {t('reg.title')}
      </Heading>

      <Box mb={6}>
        <Text fontSize="sm" color="fg.muted" mb={1}>
          {t('reg.stepOf', {
            step,
            total: TOTAL_STEPS,
            title: t(STEP_TITLE_KEYS[step - 1]),
          })}
        </Text>
        <Progress value={(step / TOTAL_STEPS) * 100} size="sm" borderRadius="full" />
      </Box>

      <Box>
        {/* STEP 1 — Account */}
        <VStack align="stretch" spacing={4} {...section(1)}>
          <FormControl isInvalid={!!errors.fullName}>
            <FormLabel>{t('reg.fullName')}</FormLabel>
            <Input value={form.fullName} onChange={onText('fullName')} autoComplete="name" />
            <FormErrorMessage>{errors.fullName}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.email}>
            <FormLabel>{t('common.email')}</FormLabel>
            <Input
              type="email"
              value={form.email}
              onChange={onText('email')}
              autoComplete="email"
            />
            <FormErrorMessage>{errors.email}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.password}>
            <FormLabel>{t('common.password')}</FormLabel>
            <PasswordInput
              value={form.password}
              onChange={onText('password')}
              autoComplete="new-password"
            />
            <FormHelperText>{t('reg.passwordHelp')}</FormHelperText>
            <FormErrorMessage>{errors.password}</FormErrorMessage>
          </FormControl>
        </VStack>

        {/* STEP 2 — About you */}
        <VStack align="stretch" spacing={4} {...section(2)}>
          <FormControl isInvalid={!!errors.dateOfBirth}>
            <FormLabel>{t('reg.dob')}</FormLabel>
            <Input
              type="date"
              value={form.dateOfBirth}
              max={new Date().toISOString().slice(0, 10)}
              onChange={onText('dateOfBirth')}
              autoComplete="bday"
            />
            <FormHelperText>{t('reg.dobHelp', { age: MINIMUM_AGE })}</FormHelperText>
            <FormErrorMessage>{errors.dateOfBirth}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.nationality}>
            <FormLabel>{t('reg.nationality')}</FormLabel>
            <Input value={form.nationality} onChange={onText('nationality')} />
            <FormErrorMessage>{errors.nationality}</FormErrorMessage>
          </FormControl>
          <AvatarPicker
            name={form.fullName}
            value={form.avatarUrl}
            onChange={(v) => set('avatarUrl', v)}
          />
        </VStack>

        {/* STEP 3 — Football */}
        <VStack align="stretch" spacing={4} {...section(3)}>
          <FormControl isInvalid={!!errors.mainPosition}>
            <FormLabel>{t('reg.mainPosition')}</FormLabel>
            <Select
              placeholder={t('reg.choose')}
              value={form.mainPosition}
              onChange={onText('mainPosition')}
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
              onChange={onText('secondPosition')}
            >
              {POSITIONS.filter((p) => p !== form.mainPosition).map((p) => (
                <option key={p} value={p}>
                  {positionLabel(t, p)}
                </option>
              ))}
            </Select>
          </FormControl>
          <FormControl as="fieldset" isInvalid={!!errors.preferredFoot}>
            <FormLabel as="legend">{t('reg.foot')}</FormLabel>
            <RadioGroup
              value={form.preferredFoot}
              onChange={(v) => set('preferredFoot', v as PreferredFoot)}
            >
              <HStack spacing={5}>
                <Radio value="LEFT">{t('foot.LEFT')}</Radio>
                <Radio value="RIGHT">{t('foot.RIGHT')}</Radio>
                <Radio value="BOTH">{t('foot.BOTH')}</Radio>
              </HStack>
            </RadioGroup>
            <FormErrorMessage>{errors.preferredFoot}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.clubName}>
            <FormLabel>{t('reg.club')}</FormLabel>
            <Input
              value={form.clubName}
              onChange={onText('clubName')}
              isDisabled={form.withoutClub}
            />
            <Checkbox
              mt={2}
              isChecked={form.withoutClub}
              onChange={(e) => set('withoutClub', e.target.checked)}
            >
              {t('reg.noClub')}
            </Checkbox>
            <FormErrorMessage>{errors.clubName}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.videoUrl}>
            <FormLabel>{t('reg.video')}</FormLabel>
            <Input
              type="url"
              placeholder="https://"
              value={form.videoUrl}
              onChange={onText('videoUrl')}
            />
            <FormHelperText>{t('reg.videoHelp')}</FormHelperText>
            <FormErrorMessage>{errors.videoUrl}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.confirmAdult}>
            <Checkbox
              isChecked={form.confirmAdult}
              onChange={(e) => set('confirmAdult', e.target.checked)}
            >
              {t('reg.confirmAdult', { age: MINIMUM_AGE })}
            </Checkbox>
            <FormErrorMessage>{errors.confirmAdult}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.acceptPrivacy}>
            <Checkbox
              isChecked={form.acceptPrivacy}
              onChange={(e) => set('acceptPrivacy', e.target.checked)}
            >
              {/* The policy opens in a NEW tab, so the player doesn't lose
                  what they have already typed in this form. */}
              {tn('reg.privacy', {
                link: (
                  <ChakraLink
                    href="/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    color="accent"
                    textDecoration="underline"
                  >
                    {t('reg.privacyLink')}
                  </ChakraLink>
                ),
              })}
            </Checkbox>
            <FormErrorMessage>{errors.acceptPrivacy}</FormErrorMessage>
          </FormControl>
        </VStack>
      </Box>

      {serverError && (
        <Alert status="error" borderRadius="md" mt={5}>
          <AlertIcon />
          {serverError}
        </Alert>
      )}

      {/* Back / Next on steps 1-2; Submit replaces Next on the last step. */}
      <HStack mt={6} spacing={3}>
        {step > 1 && (
          <Button variant="outline" onClick={() => setStep(step - 1)}>
            {t('common.back')}
          </Button>
        )}
        {step < TOTAL_STEPS && <Button onClick={goNext}>{t('common.next')}</Button>}
      </HStack>

      {step === TOTAL_STEPS && (
        <Button
          type="submit"
          size="lg"
          mt={6}
          isLoading={status === 'submitting'}
          loadingText={t('reg.submitting')}
        >
          {t('reg.submit')}
        </Button>
      )}
    </Box>
  );
}
