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
import type { PreferredFoot } from '../types';

const TOTAL_STEPS = 3;
const STEP_TITLES = ['Account', 'About you', 'Football'];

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
function validateStep(step: number, f: FormState): Errors {
  const e: Errors = {};
  if (step === 1) {
    if (!f.fullName.trim()) e.fullName = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email address';
    if (f.password.length < 8) e.password = 'Use at least 8 characters';
  }
  if (step === 2) {
    if (!f.dateOfBirth) e.dateOfBirth = 'Enter your date of birth';
    else if (!isAdult(f.dateOfBirth))
      e.dateOfBirth = `You must be at least ${MINIMUM_AGE} years old to register`;
    if (!f.nationality.trim()) e.nationality = 'Enter your nationality';
  }
  if (step === 3) {
    if (!f.mainPosition) e.mainPosition = 'Choose your main position';
    if (!f.preferredFoot) e.preferredFoot = 'Choose your preferred foot';
    if (!f.withoutClub && !f.clubName.trim())
      e.clubName = 'Enter your club, or tick "I don\'t have a club"';
    // The highlight link is optional; if one is typed it must be a real link.
    if (f.videoUrl.trim() && !isHttpUrl(f.videoUrl.trim()))
      e.videoUrl = 'Enter a link starting with https://';
    if (!f.confirmAdult)
      e.confirmAdult = `Please confirm that you are ${MINIMUM_AGE} or older`;
    if (!f.acceptPrivacy)
      e.acceptPrivacy = 'Please confirm that you have read the privacy policy';
  }
  return e;
}

export default function RegisterPage() {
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
    const stepErrors = validateStep(step, form);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length === 0) setStep(step + 1);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');

    const all: Errors = {
      ...validateStep(1, form),
      ...validateStep(2, form),
      ...validateStep(3, form),
    };
    setErrors(all);
    if (Object.keys(all).length > 0) {
      // On a phone, jump back to the first step that has a problem.
      for (let s = 1; s <= TOTAL_STEPS; s++) {
        if (Object.keys(validateStep(s, form)).length > 0) {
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
      setServerError(err instanceof Error ? err.message : 'Something went wrong');
    }
  };

  if (status === 'done') {
    return (
      <Box textAlign="center" py={8}>
        <Heading size="md" mb={3}>
          Thanks, you're registered!
        </Heading>
        <Text>
          Your profile was submitted and is pending review. You can{' '}
          <ChakraLink as={RouterLink} to="/login" color="accent" fontWeight="bold">
            log in
          </ChakraLink>{' '}
          any time to check its status.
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
        Player Registration
      </Heading>

      <Box mb={6}>
        <Text fontSize="sm" color="fg.muted" mb={1}>
          Step {step} of {TOTAL_STEPS}: {STEP_TITLES[step - 1]}
        </Text>
        <Progress value={(step / TOTAL_STEPS) * 100} size="sm" borderRadius="full" />
      </Box>

      <Box>
        {/* STEP 1 — Account */}
        <VStack align="stretch" spacing={4} {...section(1)}>
          <FormControl isInvalid={!!errors.fullName}>
            <FormLabel>Full name</FormLabel>
            <Input value={form.fullName} onChange={onText('fullName')} autoComplete="name" />
            <FormErrorMessage>{errors.fullName}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.email}>
            <FormLabel>Email</FormLabel>
            <Input
              type="email"
              value={form.email}
              onChange={onText('email')}
              autoComplete="email"
            />
            <FormErrorMessage>{errors.email}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.password}>
            <FormLabel>Password</FormLabel>
            <PasswordInput
              value={form.password}
              onChange={onText('password')}
              autoComplete="new-password"
            />
            <FormHelperText>At least 8 characters</FormHelperText>
            <FormErrorMessage>{errors.password}</FormErrorMessage>
          </FormControl>
        </VStack>

        {/* STEP 2 — About you */}
        <VStack align="stretch" spacing={4} {...section(2)}>
          <FormControl isInvalid={!!errors.dateOfBirth}>
            <FormLabel>Date of birth</FormLabel>
            <Input
              type="date"
              value={form.dateOfBirth}
              max={new Date().toISOString().slice(0, 10)}
              onChange={onText('dateOfBirth')}
              autoComplete="bday"
            />
            <FormHelperText>You must be {MINIMUM_AGE} or older</FormHelperText>
            <FormErrorMessage>{errors.dateOfBirth}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.nationality}>
            <FormLabel>Nationality</FormLabel>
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
            <FormLabel>Main position</FormLabel>
            <Select
              placeholder="Choose…"
              value={form.mainPosition}
              onChange={onText('mainPosition')}
            >
              {POSITIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
            <FormErrorMessage>{errors.mainPosition}</FormErrorMessage>
          </FormControl>
          <FormControl>
            <FormLabel>Second position (optional)</FormLabel>
            <Select
              placeholder="None"
              value={form.secondPosition}
              onChange={onText('secondPosition')}
            >
              {POSITIONS.filter((p) => p !== form.mainPosition).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </FormControl>
          <FormControl as="fieldset" isInvalid={!!errors.preferredFoot}>
            <FormLabel as="legend">Preferred foot</FormLabel>
            <RadioGroup
              value={form.preferredFoot}
              onChange={(v) => set('preferredFoot', v as PreferredFoot)}
            >
              <HStack spacing={5}>
                <Radio value="LEFT">Left</Radio>
                <Radio value="RIGHT">Right</Radio>
                <Radio value="BOTH">Both</Radio>
              </HStack>
            </RadioGroup>
            <FormErrorMessage>{errors.preferredFoot}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.clubName}>
            <FormLabel>Current club</FormLabel>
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
              I don't have a club
            </Checkbox>
            <FormErrorMessage>{errors.clubName}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.videoUrl}>
            <FormLabel>Highlight video link (optional)</FormLabel>
            <Input
              type="url"
              placeholder="https://"
              value={form.videoUrl}
              onChange={onText('videoUrl')}
            />
            <FormHelperText>YouTube, Instagram or similar</FormHelperText>
            <FormErrorMessage>{errors.videoUrl}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.confirmAdult}>
            <Checkbox
              isChecked={form.confirmAdult}
              onChange={(e) => set('confirmAdult', e.target.checked)}
            >
              I confirm that I am {MINIMUM_AGE} years old or older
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
              I have read the{' '}
              <ChakraLink
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                color="accent"
                textDecoration="underline"
              >
                privacy policy
              </ChakraLink>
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
            Back
          </Button>
        )}
        {step < TOTAL_STEPS && <Button onClick={goNext}>Next</Button>}
      </HStack>

      {step === TOTAL_STEPS && (
        <Button
          type="submit"
          size="lg"
          mt={6}
          isLoading={status === 'submitting'}
          loadingText="Submitting…"
        >
          Submit profile
        </Button>
      )}
    </Box>
  );
}
