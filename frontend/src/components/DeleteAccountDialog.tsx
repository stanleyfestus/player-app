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
  Box,
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Heading,
  Text,
  useDisclosure,
  useToast,
} from '@chakra-ui/react';
import { api } from '../api';
import { useAuthStore } from '../store/authStore';
import PasswordInput from './PasswordInput';

// "Danger zone" on My Profile: lets a player permanently delete their own
// account. They must type their password again, so someone who finds a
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
        title: 'Your profile was deleted',
        description: 'Your account and its data have been removed.',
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
    <Box
      mt={8}
      p={{ base: 5, md: 6 }}
      border="1px solid"
      borderColor="red.400"
      borderRadius="xl"
    >
      <Heading as="h2" size="md" mb={2}>
        Delete my profile
      </Heading>
      <Text color="fg.muted" mb={4}>
        This permanently removes your profile and all your data. It cannot be
        undone.
      </Text>
      <Button colorScheme="red" variant="outline" onClick={onOpen}>
        Delete my profile
      </Button>

      <AlertDialog
        isOpen={isOpen}
        leastDestructiveRef={cancelRef}
        onClose={handleClose}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent as="form" onSubmit={handleSubmit} mx={4}>
            <AlertDialogHeader>Delete your profile?</AlertDialogHeader>
            <AlertDialogBody>
              <Text mb={4}>
                Your profile, videos and contact details will be deleted for
                good. Enter your password to confirm it is you.
              </Text>
              <FormControl isInvalid={mutation.isError}>
                <FormLabel>Password</FormLabel>
                <PasswordInput
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {mutation.isError && (
                  <FormErrorMessage>
                    {mutation.error instanceof Error
                      ? mutation.error.message
                      : 'Could not delete your profile.'}
                  </FormErrorMessage>
                )}
              </FormControl>
            </AlertDialogBody>
            <AlertDialogFooter gap={3}>
              <Button ref={cancelRef} variant="ghost" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                colorScheme="red"
                isDisabled={!password}
                isLoading={mutation.isPending}
              >
                Delete permanently
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
}
