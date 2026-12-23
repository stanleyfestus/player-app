import { useState, type FormEvent } from 'react';
import {
  Alert,
  AlertIcon,
  Box,
  Button,
  FormControl,
  FormLabel,
  Heading,
  Input,
  Text,
  VStack,
} from '@chakra-ui/react';
import PasswordInput from './PasswordInput';
import { useAuthStore } from '../store/authStore';

// The one login form used by both the player and the admin login pages. The
// page only says what happens on submit (call its own API, then redirect);
// the fields, the Show/Hide password button and the error text live here.
export default function LoginForm({
  title,
  submit,
}: {
  title: string;
  submit: (email: string, password: string) => Promise<void>;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  // Set when the server rejected an old login; tells the user why they are
  // looking at the login page again.
  const sessionExpired = useAuthStore((s) => s.sessionExpired);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await submit(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  return (
    <Box
      as="form"
      onSubmit={handleSubmit}
      maxW="420px"
      mx="auto"
      bg="bg.surface"
      border="1px solid"
      borderColor="line"
      borderRadius="xl"
      boxShadow="md"
      p={{ base: 5, md: 8 }}
    >
      <Heading as="h1" size="lg" mb={5}>
        {title}
      </Heading>
      <VStack spacing={4} align="stretch">
        {sessionExpired && (
          <Alert status="info" borderRadius="md">
            <AlertIcon />
            Your session has expired. Please log in again.
          </Alert>
        )}
        <FormControl isRequired>
          <FormLabel>Email</FormLabel>
          <Input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormControl>
        <FormControl isRequired>
          <FormLabel>Password</FormLabel>
          <PasswordInput
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormControl>
        {error && (
          <Text role="alert" color="red.500" _dark={{ color: 'red.300' }}>
            {error}
          </Text>
        )}
        <Button type="submit">Log in</Button>
      </VStack>
    </Box>
  );
}
