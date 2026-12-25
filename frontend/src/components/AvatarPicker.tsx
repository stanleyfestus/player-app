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
import AvatarCropper from './AvatarCropper';
import { translateError, useT } from '../i18n';

// "Choose photo" button + preview, used on the registration form and in
// My Profile -> Edit. After a photo is picked, the cropper window lets the
// player move and zoom it so the face sits in the frame. The chosen part is
// then shrunk in the browser to a small square (see lib/avatar.ts) and handed
// to `onChange` as a data URL, so nothing large is ever uploaded. `value` is
// '' when there is no photo.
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
  const [picked, setPicked] = useState<File | null>(null); // open in the cropper
  const { t } = useT();

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be picked again later
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError(translateError(new Error('Please choose an image file'), t));
      return;
    }
    setPicked(file);
  };

  return (
    <FormControl isInvalid={!!error}>
      <FormLabel>{t('avatar.label')}</FormLabel>
      <HStack spacing={4}>
        <Avatar size="xl" name={name} src={value || undefined} />
        <VStack align="flex-start" spacing={2}>
          <Button as="label" htmlFor="avatar-upload" variant="outline" cursor="pointer">
            {value ? t('avatar.change') : t('avatar.choose')}
          </Button>
          <Input
            id="avatar-upload"
            type="file"
            accept="image/*"
            display="none"
            aria-label={t('avatar.aria')}
            onChange={onPick}
          />
          {value && (
            <Button size="sm" variant="ghost" onClick={() => onChange('')}>
              {t('avatar.remove')}
            </Button>
          )}
        </VStack>
      </HStack>
      <FormHelperText>{t('avatar.help')}</FormHelperText>
      <FormErrorMessage>{error}</FormErrorMessage>
      <AvatarCropper
        file={picked}
        onCancel={() => setPicked(null)}
        onDone={(dataUrl) => {
          onChange(dataUrl);
          setPicked(null);
        }}
        onError={(err) => {
          setError(translateError(err, t));
          setPicked(null);
        }}
      />
    </FormControl>
  );
}
