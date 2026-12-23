import { useState, type ChangeEvent } from 'react';
import {
  Avatar,
  Button,
  FormControl,
  FormErrorMessage,
  FormHelperText,
  FormLabel,
  HStack,
  Input,
  VStack,
} from '@chakra-ui/react';
import { resizeImageToDataUrl } from '../lib/avatar';

// "Choose photo" button + preview, used on the registration form and in
// My Profile -> Edit. The picked image is shrunk in the browser to a small
// square (see lib/avatar.ts) before it is handed to `onChange` as a data URL,
// so nothing large is ever uploaded. `value` is '' when there is no photo.
export default function AvatarPicker({
  name,
  value,
  onChange,
}: {
  name: string; // shown as initials while there is no photo
  value: string;
  onChange: (dataUrl: string) => void;
}) {
  const [error, setError] = useState('');

  const onPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be picked again later
    if (!file) return;
    setError('');
    try {
      onChange(await resizeImageToDataUrl(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not use that image');
    }
  };

  return (
    <FormControl isInvalid={!!error}>
      <FormLabel>Profile photo (optional)</FormLabel>
      <HStack spacing={4}>
        <Avatar size="xl" name={name} src={value || undefined} />
        <VStack align="flex-start" spacing={2}>
          <Button as="label" htmlFor="avatar-upload" variant="outline" cursor="pointer">
            {value ? 'Change photo' : 'Choose photo'}
          </Button>
          <Input
            id="avatar-upload"
            type="file"
            accept="image/*"
            display="none"
            aria-label="Upload photo"
            onChange={onPick}
          />
          {value && (
            <Button size="sm" variant="ghost" onClick={() => onChange('')}>
              Remove photo
            </Button>
          )}
        </VStack>
      </HStack>
      <FormHelperText>Any photo works. It is shrunk to a small square on your device.</FormHelperText>
      <FormErrorMessage>{error}</FormErrorMessage>
    </FormControl>
  );
}
