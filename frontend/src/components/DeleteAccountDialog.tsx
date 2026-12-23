import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Text,
  useDisclosure,
  useToast,
} from '@chakra-ui/react';
import { api } from '../api';
import { useAuthStore } from '../store/authStore';
import PasswordInput from './PasswordInput';
import { translateError, useT } from '../i18n';

// The "Delete my profile" button on My Profile (next to "Edit profile"):
// lets a player permanently delete their own account. They must type their password again, so someone who finds a
// logged-in phone (or steals a login token) can't erase the account.
export default function DeleteAccountDialog() {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [password, setPassword] = useState('');
  // AlertDialog needs to know which button gets focus first. Pointing it at
  // "Cancel" means a stray Enter key never triggers the destructive action.
  const cancelRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const logout = useAuthStore((s) => s.logout);
  const { t } = useT();

  const mutation = useMutation({
    mutationFn: () => api.deleteMyAccount(password),
    onSuccess: () => {
      onClose();
      // Leave the page BEFORE clearing the session. If the session were
      // cleared first, the protected My Profile route would notice and
      // bounce the visitor to the login page instead of the home page.
      navigate('/');
      logout();
      queryClient.clear();
      toast({
        title: t('del.toastTitle'),
        description: t('del.toastBody'),
        status: 'success',
        duration: 8000,
        isClosable: true,
      });
    },
  });

  const handleClose = () => {
    setPassword('');
    mutation.reset();
    onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (password) mutation.mutate();
  };

  return (
    <>
      {/* Deliberately just a button, the same size as "Edit profile". All the
          warning text is inside the dialog, where it matters. */}
      <Button colorScheme="red" variant="outline" onClick={onOpen}>
        {t('del.button')}
      </Button>

      <AlertDialog
        isOpen={isOpen}
        leastDestructiveRef={cancelRef}
        onClose={handleClose}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent as="form" onSubmit={handleSubmit} mx={4}>
            <AlertDialogHeader>{t('del.header')}</AlertDialogHeader>
            <AlertDialogBody>
              <Text mb={4}>
                {t('del.body')}
              </Text>
              <FormControl isInvalid={mutation.isError}>
                <FormLabel>{t('common.password')}</FormLabel>
                <PasswordInput
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {mutation.isError && (
                  <FormErrorMessage>
                    {mutation.error instanceof Error
                      ? translateError(mutation.error, t)
                      : t('del.error')}
                  </FormErrorMessage>
                )}
              </FormControl>
            </AlertDialogBody>
            <AlertDialogFooter gap={3}>
              <Button ref={cancelRef} variant="ghost" onClick={handleClose}>
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                colorScheme="red"
                isDisabled={!password}
                isLoading={mutation.isPending}
              >
                {t('del.confirm')}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </>
  );
}
